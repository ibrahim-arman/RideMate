import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchMyMatches, fetchMyProfile, fetchRideListings } from '../lib/rides';
import {
  createVerificationSignedUrl,
  fetchConversationMessages,
  fetchMySafetyReports,
  fetchVerificationRequests,
  sendConversationMessage,
  submitSafetyReport,
  submitVerificationRequest,
  subscribeToConversationMessages,
} from '../lib/trust';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormField, Input, Select, Textarea } from '../components/ui/FormField';
import { Skeleton } from '../components/ui/Skeleton';
import './TrustCenter.css';

export default function TrustCenter() {
  const { user, configured } = useAuth();
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [verificationRequests, setVerificationRequests] = useState([]);
  const [matches, setMatches] = useState([]);
  const [publicOffers, setPublicOffers] = useState([]);
  const [reports, setReports] = useState([]);
  const [loadError, setLoadError] = useState('');

  // Messaging state
  const [selectedMatchId, setSelectedMatchId] = useState('');
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef(null);

  // Verification form state
  const [campusEmail, setCampusEmail] = useState(user?.email || '');
  const [selectedFile, setSelectedFile] = useState(null);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  const [openingDocId, setOpeningDocId] = useState(null);

  // Safety report form state
  const [reportTargetKey, setReportTargetKey] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadTrustData = useCallback(async () => {
    if (!user?.id || !configured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const [profileRes, verRes, matchesRes, offersRes, reportsRes] = await Promise.all([
        fetchMyProfile(user.id),
        fetchVerificationRequests(user.id),
        fetchMyMatches(user.id),
        fetchRideListings('offers'),
        fetchMySafetyReports(user.id),
      ]);

      const firstErr = profileRes.error || verRes.error || matchesRes.error || offersRes.error || reportsRes.error;
      if (firstErr) setLoadError(firstErr);

      setProfile(profileRes.profile);
      setCampusEmail(profileRes.profile?.university_email || user?.email || '');
      setVerificationRequests(verRes.items);
      setMatches(matchesRes.items);
      setPublicOffers(offersRes.items);
      setReports(reportsRes.items);
    } catch (err) {
      setLoadError(err?.message || 'Unable to load Trust Center data.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.email, configured]);

  useEffect(() => {
    loadTrustData();
  }, [loadTrustData]);

  const chatMatches = useMemo(
    () => matches.filter((m) => (m.status === 'accepted' || m.status === 'completed') && m.conversation?.id),
    [matches]
  );

  // Pre-select match or report target from URL query parameters.
  useEffect(() => {
    const matchParam = searchParams.get('match');
    if (matchParam && chatMatches.some((m) => m.id === matchParam)) {
      setSelectedMatchId(matchParam);
    } else if (!selectedMatchId && chatMatches.length > 0) {
      setSelectedMatchId(chatMatches[0].id);
    }

    const reportOfferParam = searchParams.get('reportOffer');
    if (reportOfferParam) {
      setReportTargetKey(`offer:${reportOfferParam}`);
    }
  }, [searchParams, chatMatches, selectedMatchId]);

  const activeMatch = useMemo(
    () => chatMatches.find((m) => m.id === selectedMatchId) || null,
    [chatMatches, selectedMatchId]
  );

  const activeConversationId = activeMatch?.conversation?.id || null;

  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return undefined;
    }

    let cancelled = false;
    setMessagesLoading(true);
    fetchConversationMessages(activeConversationId).then(({ items, error }) => {
      if (cancelled) return;
      if (error) addToast(error, 'error');
      setMessages(items);
      setMessagesLoading(false);
    });

    const unsubscribe = subscribeToConversationMessages(activeConversationId, (incoming) => {
      setMessages((prev) => (prev.some((msg) => msg.id === incoming.id) ? prev : [...prev, incoming]));
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeConversationId, addToast]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const reportTargets = useMemo(() => {
    const options = [];
    const seen = new Set();

    for (const m of matches) {
      if (!m.counterpart_id || m.counterpart_id === user?.id) continue;
      const key = `match:${m.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({
        key,
        label: `Match: ${m.counterpart_profile?.full_name || 'Student'} (${m.offer?.origin || 'Origin'} → ${m.offer?.destination || 'Campus'})`,
        reportedStudentId: m.counterpart_id,
        offerId: m.offer_id || null,
        matchId: m.id,
        conversationId: m.conversation?.id || null,
      });
    }

    for (const offer of publicOffers) {
      if (!offer.driver_id || offer.driver_id === user?.id) continue;
      const key = `offer:${offer.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({
        key,
        label: `Ride Offer: ${offer.author_profile?.full_name || 'Driver'} (${offer.origin} → ${offer.destination})`,
        reportedStudentId: offer.driver_id,
        offerId: offer.id,
        matchId: null,
        conversationId: null,
      });
    }

    return options;
  }, [matches, publicOffers, user?.id]);

  async function handleSendMessage(event) {
    event.preventDefault();
    if (!activeConversationId || !user?.id || activeMatch?.status !== 'accepted') return;
    const text = messageDraft.trim();
    if (!text) return;

    setSendingMessage(true);
    try {
      const inserted = await sendConversationMessage({
        conversationId: activeConversationId,
        senderId: user.id,
        body: text,
      });
      setMessages((prev) => (prev.some((m) => m.id === inserted.id) ? prev : [...prev, inserted]));
      setMessageDraft('');
    } catch (err) {
      addToast(err?.message || 'Unable to send message.', 'error');
    } finally {
      setSendingMessage(false);
    }
  }

  async function handleVerificationSubmit(event) {
    event.preventDefault();
    if (!user?.id) return;

    setSubmittingVerification(true);
    try {
      await submitVerificationRequest({
        userId: user.id,
        campusEmail,
        file: selectedFile,
      });
      setSelectedFile(null);
      const fileInput = document.getElementById('verification-doc-input');
      if (fileInput) fileInput.value = '';
      addToast('Verification document uploaded and submitted for review.', 'success');
      await loadTrustData();
    } catch (err) {
      addToast(err?.message || 'Could not submit verification document.', 'error');
    } finally {
      setSubmittingVerification(false);
    }
  }

  async function handleOpenVerificationDoc(req) {
    if (!req.document_path) return;
    setOpeningDocId(req.id);
    try {
      const signedUrl = await createVerificationSignedUrl(req.document_path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      addToast(err?.message || 'Unable to open document preview.', 'error');
    } finally {
      setOpeningDocId(null);
    }
  }

  async function handleSafetyReportSubmit(event) {
    event.preventDefault();
    if (!user?.id) return;

    const target = reportTargets.find((t) => t.key === reportTargetKey);
    if (!target) {
      addToast('Select a ride or matched user to link this report to.', 'error');
      return;
    }

    setSubmittingReport(true);
    try {
      await submitSafetyReport({
        reporterId: user.id,
        reportedStudentId: target.reportedStudentId,
        offerId: target.offerId,
        matchId: target.matchId,
        conversationId: target.conversationId,
        reason: reportReason,
        details: reportDetails,
      });
      setReportReason('');
      setReportDetails('');
      addToast('Safety report submitted privately to the trust team.', 'success');
      await loadTrustData();
    } catch (err) {
      addToast(err?.message || 'Unable to submit safety report.', 'error');
    } finally {
      setSubmittingReport(false);
    }
  }

  const verificationStatus = profile?.verification_status || verificationRequests[0]?.status || 'unverified';

  return (
    <main className="trust-page">
      <header className="trust-header">
        <div>
          <p className="trust-eyebrow">RIDEMATE · TRUST &amp; COMMUNICATION</p>
          <h1>Trust Center</h1>
          <p className="trust-subtitle">
            Private student ID verification, per-match ride messaging, and confidential safety reporting.
          </p>
        </div>

        <div className="trust-header-actions">
          <StatusBadge status={verificationStatus} />
          <Link className="trust-back-link" to="/app">
            Back to my account →
          </Link>
        </div>
      </header>

      {!configured && (
        <Card className="trust-notice-card">
          <strong>Backend not connected</strong>
          <p>
            Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code> and apply all migrations in <code>supabase/migrations/</code> to use messaging, verification uploads, and safety reports.
          </p>
        </Card>
      )}

      {loadError && (
        <Card className="trust-error-card">
          <strong>Unable to load some trust records</strong>
          <p>{loadError}</p>
        </Card>
      )}

      <div className="trust-grid">
        {/* 1. Per-Match Messaging */}
        <Card className="trust-panel trust-chat-panel">
          <div className="trust-panel-head">
            <div>
              <h2>Matched ride messaging</h2>
              <p className="trust-panel-sub">
                Unlocked automatically when a seat request is accepted. Protected by participant-only RLS.
              </p>
            </div>
          </div>

          {loading ? (
            <Skeleton width="100%" height="220px" />
          ) : chatMatches.length === 0 ? (
            <div className="trust-empty-box">
              <p>You don&apos;t have any accepted ride matches yet.</p>
              <Link to="/offers">Browse ride offers or manage seat requests →</Link>
            </div>
          ) : (
            <div className="chat-shell">
              <aside className="chat-thread-list" aria-label="Matched conversations">
                {chatMatches.map((match) => {
                  const isActive = match.id === activeMatch?.id;
                  return (
                    <button
                      key={match.id}
                      type="button"
                      className={`chat-thread-btn ${isActive ? 'is-active' : ''}`}
                      onClick={() => setSelectedMatchId(match.id)}
                    >
                      <div className="chat-thread-top">
                        <strong>{match.counterpart_profile?.full_name || 'Student'}</strong>
                        <StatusBadge status={match.status} />
                      </div>
                      <span className="chat-thread-route">
                        {match.offer?.origin || 'Origin'} → {match.offer?.destination || 'Campus'}
                      </span>
                      <span className="chat-thread-date">
                        {match.offer?.departure_time
                          ? new Date(match.offer.departure_time).toLocaleDateString()
                          : 'Scheduled'}
                      </span>
                    </button>
                  );
                })}
              </aside>

              <div className="chat-window">
                {activeMatch && (
                  <>
                    <div className="chat-window-header">
                      <div>
                        <div className="chat-peer-row">
                          <strong>{activeMatch.counterpart_profile?.full_name || 'Student'}</strong>
                          {activeMatch.counterpart_profile?.verification_status === 'verified' && (
                            <Badge variant="info">Verified</Badge>
                          )}
                        </div>
                        <p className="chat-peer-route">
                          {activeMatch.offer?.origin} → {activeMatch.offer?.destination} · {activeMatch.seats_requested}{' '}
                          {activeMatch.seats_requested === 1 ? 'seat' : 'seats'}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setReportTargetKey(`match:${activeMatch.id}`);
                          document.getElementById('safety-report-section')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        Report issue
                      </Button>
                    </div>

                    <div className="chat-messages" aria-live="polite">
                      {messagesLoading ? (
                        <Skeleton width="100%" height="120px" />
                      ) : messages.length === 0 ? (
                        <p className="chat-no-messages">
                          No messages yet. Coordinate your campus pickup point and departure time here.
                        </p>
                      ) : (
                        messages.map((msg) => {
                          const isMine = msg.sender_id === user?.id;
                          return (
                            <div key={msg.id} className={`chat-bubble ${isMine ? 'is-mine' : 'is-theirs'}`}>
                              <div className="chat-bubble-meta">
                                <span>{isMine ? 'You' : activeMatch.counterpart_profile?.full_name || 'Participant'}</span>
                                <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                              <p>{msg.body}</p>
                            </div>
                          );
                        })
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {activeMatch.status === 'accepted' ? (
                      <form className="chat-composer" onSubmit={handleSendMessage}>
                        <Input
                          value={messageDraft}
                          onChange={(e) => setMessageDraft(e.target.value)}
                          placeholder="Write a message about pickup point or timing…"
                          maxLength={4000}
                          aria-label="Message text"
                        />
                        <Button type="submit" loading={sendingMessage} disabled={!messageDraft.trim()}>
                          Send
                        </Button>
                      </form>
                    ) : (
                      <p className="chat-locked-note">
                        This match is {activeMatch.status}. Messaging is read-only.
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* 2. Student Verification Upload & Status */}
        <Card className="trust-panel">
          <div className="trust-panel-head">
            <div>
              <h2>Student ID verification</h2>
              <p className="trust-panel-sub">
                Documents are stored in a private Supabase Storage bucket (<code>verification-documents</code>) readable only by you and trusted reviewers.
              </p>
            </div>
            <StatusBadge status={verificationStatus} />
          </div>

          <form className="trust-form" onSubmit={handleVerificationSubmit} noValidate>
            <FormField label="University email" required>
              <Input
                type="email"
                value={campusEmail}
                onChange={(e) => setCampusEmail(e.target.value)}
                placeholder="you@university.edu"
                required
              />
            </FormField>

            <FormField
              label="Student ID document"
              required
              hint="Accepted: JPG, PNG, WEBP, or PDF up to 5 MB."
            >
              <input
                id="verification-doc-input"
                className="trust-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                required
              />
            </FormField>

            <div className="trust-form-actions">
              <Button
                type="submit"
                loading={submittingVerification}
                disabled={!configured}
              >
                Upload &amp; request verification
              </Button>
            </div>
          </form>

          {verificationRequests.length > 0 && (
            <div className="trust-history">
              <h3>Your verification submissions</h3>
              <ul className="trust-history-list">
                {verificationRequests.map((req) => (
                  <li key={req.id} className="trust-history-item">
                    <div>
                      <strong>{req.campus_email}</strong>
                      <p className="trust-history-meta">
                        Submitted {new Date(req.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="trust-history-right">
                      <StatusBadge status={req.status} />
                      {req.document_path && (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={openingDocId === req.id}
                          onClick={() => handleOpenVerificationDoc(req)}
                        >
                          View doc
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        {/* 3. Safety Reporting */}
        <Card className="trust-panel" id="safety-report-section">
          <div className="trust-panel-head">
            <div>
              <h2>Safety report</h2>
              <p className="trust-panel-sub">
                Report unsafe behavior, no-shows, or suspicious listings. Visible only to you and trust admins.
              </p>
            </div>
          </div>

          <form className="trust-form" onSubmit={handleSafetyReportSubmit} noValidate>
            <FormField label="Related ride or matched student" required>
              <Select
                value={reportTargetKey}
                onChange={(e) => setReportTargetKey(e.target.value)}
                required
              >
                <option value="">Select a ride or match…</option>
                {reportTargets.map((target) => (
                  <option key={target.key} value={target.key}>
                    {target.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Reason" required hint="3–120 characters (e.g., No-show, Unsafe driving, Harassment).">
              <Input
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Brief summary of the issue"
                minLength={3}
                maxLength={120}
                required
              />
            </FormField>

            <FormField label="Details" hint="Include time, location, or context to help the review team (optional).">
              <Textarea
                rows={3}
                maxLength={4000}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe what happened…"
              />
            </FormField>

            <div className="trust-form-actions">
              <Button
                type="submit"
                variant="danger"
                loading={submittingReport}
                disabled={!configured || reportTargets.length === 0}
              >
                Submit safety report
              </Button>
            </div>
          </form>

          {reports.length > 0 && (
            <div className="trust-history">
              <h3>Your submitted reports</h3>
              <ul className="trust-history-list">
                {reports.map((rep) => (
                  <li key={rep.id} className="trust-history-item">
                    <div>
                      <strong>{rep.reason}</strong>
                      <p className="trust-history-meta">
                        Filed {new Date(rep.created_at).toLocaleString()}
                      </p>
                    </div>
                    <StatusBadge status={rep.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
