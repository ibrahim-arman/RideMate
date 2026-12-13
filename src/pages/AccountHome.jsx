import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  cancelRideListing,
  fetchMyMatches,
  fetchMyProfile,
  fetchMyRideOffers,
  fetchMyRideRequests,
  fetchMyRideRequestOffers,
  saveMyProfile,
  updateRideRequestOfferStatus,
  updateMatchStatus,
} from '../lib/rides';
import { StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormField, Input, Select, Textarea } from '../components/ui/FormField';
import { Skeleton } from '../components/ui/Skeleton';
import './AccountHome.css';

export default function AccountHome() {
  const { user, configured } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const fallbackName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student';

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [myOffers, setMyOffers] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [matches, setMatches] = useState([]);
  const [dataError, setDataError] = useState('');

  const [form, setForm] = useState({
    fullName: fallbackName,
    universityEmail: user?.email || '',
    department: '',
    role: 'both',
    bio: '',
    gender: '',
    nicNumber: '',
  });
  const [requestOffers, setRequestOffers] = useState([]);
  const [sentRequestOffers, setSentRequestOffers] = useState([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [busyItemId, setBusyItemId] = useState(null);

  const loadAccountData = useCallback(async () => {
    if (!user?.id || !configured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setDataError('');
    try {
      const [profileRes, offersRes, requestsRes, matchesRes] = await Promise.all([
        fetchMyProfile(user.id),
        fetchMyRideOffers(user.id),
        fetchMyRideRequests(user.id),
        fetchMyMatches(user.id),
      ]);
      const requestOffersRes = await fetchMyRideRequestOffers(user.id, requestsRes.items.map((item) => item.id));

      const firstError = profileRes.error || offersRes.error || requestsRes.error || matchesRes.error || requestOffersRes.error;
      if (firstError) setDataError(firstError);

      setProfile(profileRes.profile);
      setForm({
        fullName: profileRes.profile?.full_name || fallbackName,
        universityEmail: profileRes.profile?.university_email || user?.email || '',
        department: profileRes.profile?.department || '',
        role: profileRes.profile?.role || 'both',
        bio: profileRes.profile?.bio || '',
        gender: profileRes.profile?.gender || '',
        nicNumber: profileRes.profile?.nic_number || '',
      });
      setMyOffers(offersRes.items);
      setMyRequests(requestsRes.items);
      setMatches(matchesRes.items);
      setRequestOffers(requestOffersRes.received);
      setSentRequestOffers(requestOffersRes.sent);
    } catch (err) {
      setDataError(err?.message || 'Unable to load account details.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.email, configured, fallbackName]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const incomingMatches = useMemo(
    () => matches.filter((m) => m.direction === 'incoming'),
    [matches]
  );

  const outgoingMatches = useMemo(
    () => matches.filter((m) => m.direction === 'outgoing'),
    [matches]
  );

  async function handleSaveProfile(event) {
    event.preventDefault();
    if (!user?.id) return;
    if (form.fullName.trim().length < 2) {
      addToast('Enter your full name (at least 2 characters).', 'error');
      return;
    }
    if (form.nicNumber.trim() && !/^\d{5}-?\d{7}-?\d$/.test(form.nicNumber.trim())) {
      addToast('Enter a valid 13-digit NIC number, with dashes optional.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await saveMyProfile({
        id: user.id,
        fullName: form.fullName,
        universityEmail: form.universityEmail,
        department: form.department,
        role: form.role,
        bio: form.bio,
        gender: form.gender,
        nicNumber: form.nicNumber,
      });
      setProfile(updated);
      addToast('Student profile saved.', 'success');
    } catch (err) {
      addToast(err?.message || 'Could not save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleMatchAction(matchId, nextStatus, successMsg) {
    setBusyItemId(matchId);
    try {
      await updateMatchStatus(matchId, nextStatus);
      addToast(successMsg, 'success');
      await loadAccountData();
    } catch (err) {
      addToast(err?.message || 'Could not update seat request.', 'error');
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleRequestOfferAction(offerId, status) {
    setBusyItemId(offerId);
    try {
      await updateRideRequestOfferStatus(offerId, status);
      addToast(status === 'cancelled' ? 'Driver offer cancelled.' : `Driver offer ${status}.`, 'success');
      await loadAccountData();
    } catch (err) {
      addToast(err?.message || 'Could not update driver offer.', 'error');
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleCancelListing(type, listingId) {
    setBusyItemId(listingId);
    try {
      await cancelRideListing(type, listingId);
      addToast(type === 'offers' ? 'Ride offer cancelled.' : 'Ride request cancelled.', 'info');
      await loadAccountData();
    } catch (err) {
      addToast(err?.message || 'Could not cancel listing.', 'error');
    } finally {
      setBusyItemId(null);
    }
  }

  const verificationStatus = profile?.verification_status || 'unverified';

  return (
    <main className="account-page">
      <header className="account-header">
        <div>
          <p className="account-eyebrow">YOUR RIDEMATE ACCOUNT</p>
          <h1>Welcome, {profile?.full_name || fallbackName}</h1>
          <p className="account-intro">
            Manage your student profile, posted rides, and incoming or outgoing seat matches.
          </p>
        </div>

        <div className="account-quick-links">
          <Button variant="secondary" size="sm" onClick={() => navigate('/offers')}>
            Browse offers
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/requests')}>
            Browse requests
          </Button>
          <Button size="sm" onClick={() => navigate('/trust')}>
            Trust &amp; messaging
          </Button>
        </div>
      </header>

      <Card className="account-card">
        <span className="account-status-dot" aria-hidden="true" />
        <div className="account-session-meta">
          <strong>Authenticated session active</strong>
          <p>{user?.email}</p>
        </div>
        <div className="account-verification-pill">
          <span className="verification-label">Verification:</span>
          <StatusBadge status={verificationStatus} />
          {verificationStatus !== 'verified' && (
            <Link className="account-verify-link" to="/trust">
              {verificationStatus === 'pending' ? 'View status →' : 'Verify student ID →'}
            </Link>
          )}
        </div>
      </Card>

      {!configured && (
        <Card className="account-notice-card">
          <strong>Backend not connected</strong>
          <p>
            Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code> and apply the Supabase migrations to enable profile persistence and ride matching.
          </p>
        </Card>
      )}

      {dataError && (
        <Card className="account-error-card">
          <strong>Unable to load some account records</strong>
          <p>{dataError}</p>
        </Card>
      )}

      <div className="account-grid">
        <Card className="account-section-card">
          <div className="section-heading">
            <h2>Student profile</h2>
            <span className="section-sub">Shared display name &amp; department (your email stays private)</span>
          </div>

          {loading ? (
            <div className="account-skeleton-stack">
              <Skeleton width="100%" height="38px" />
              <Skeleton width="100%" height="38px" />
              <Skeleton width="100%" height="84px" />
            </div>
          ) : (
            <form className="account-profile-form" onSubmit={handleSaveProfile} noValidate>
              <div className="account-form-row">
                <FormField label="Full name" required>
                  <Input
                    value={form.fullName}
                    onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    required
                    maxLength={80}
                  />
                </FormField>

                <FormField label="University email">
                  <Input
                    type="email"
                    value={form.universityEmail}
                    onChange={(e) => setForm((prev) => ({ ...prev, universityEmail: e.target.value }))}
                    placeholder="name@university.edu"
                  />
                </FormField>
              </div>

              <div className="account-form-row">
                <FormField label="Department / Major">
                  <Input
                    value={form.department}
                    onChange={(e) => setForm((prev) => ({ ...prev, department: e.target.value }))}
                    placeholder="e.g. Computer Science"
                    maxLength={80}
                  />
                </FormField>

                <FormField label="Preferred role">
                  <Select
                    value={form.role}
                    onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                  >
                    <option value="both">Rider &amp; Driver</option>
                    <option value="rider">Rider</option>
                    <option value="driver">Driver</option>
                  </Select>
                </FormField>
              </div>

              <div className="account-form-row">
                <FormField label="Gender">
                  <Select
                    value={form.gender}
                    onChange={(e) => setForm((prev) => ({ ...prev, gender: e.target.value }))}
                  >
                    <option value="">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </Select>
                </FormField>

                <FormField label="NIC number" hint="13 digits; dashes are optional.">
                  <Input
                    value={form.nicNumber}
                    onChange={(e) => setForm((prev) => ({ ...prev, nicNumber: e.target.value }))}
                    placeholder="12345-1234567-1"
                    inputMode="numeric"
                    maxLength={15}
                    pattern="[0-9]{5}-?[0-9]{7}-?[0-9]"
                  />
                </FormField>
              </div>

              <FormField label="Short bio" hint="Commute schedule, campus gate preference, or pickup notes (max 500 chars).">
                <Textarea
                  rows={3}
                  maxLength={500}
                  value={form.bio}
                  onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                  placeholder="e.g. Commuting Mon–Thu from Gulshan for 9am lectures."
                />
              </FormField>

              <div className="account-form-actions">
                <Button type="submit" loading={savingProfile} disabled={!configured}>
                  Save profile
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card className="account-section-card">
          <div className="section-heading">
            <h2>Incoming seat requests</h2>
            <span className="section-sub">Riders requesting seats on your posted offers</span>
          </div>

          {loading ? (
            <Skeleton width="100%" height="96px" />
          ) : incomingMatches.length === 0 ? (
            <p className="account-empty">No incoming seat requests yet.</p>
          ) : (
            <ul className="account-list">
              {incomingMatches.map((match) => (
                <li key={match.id} className="account-list-item">
                  <div className="item-main">
                    <div className="item-top-row">
                      <strong>{match.counterpart_profile?.full_name || 'Student'}</strong>
                      <StatusBadge status={match.status} />
                    </div>
                    <p className="item-route">
                      {match.offer?.origin || 'Origin'} → {match.offer?.destination || 'Campus'}
                    </p>
                    <p className="item-meta">
                      {match.seats_requested} {match.seats_requested === 1 ? 'seat' : 'seats'} ·{' '}
                      {match.offer?.departure_time
                        ? new Date(match.offer.departure_time).toLocaleString()
                        : 'Scheduled'}
                    </p>
                  </div>

                  <div className="item-actions">
                    {match.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          loading={busyItemId === match.id}
                          onClick={() => handleMatchAction(match.id, 'accepted', 'Seat request accepted.')}
                        >
                          Accept
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={busyItemId === match.id}
                          onClick={() => handleMatchAction(match.id, 'declined', 'Seat request declined.')}
                        >
                          Decline
                        </Button>
                      </>
                    )}
                    {match.status === 'accepted' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => navigate(`/trust?match=${match.id}`)}
                        >
                          Message
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={busyItemId === match.id}
                          onClick={() => handleMatchAction(match.id, 'completed', 'Ride marked completed.')}
                        >
                          Complete
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={busyItemId === match.id}
                          onClick={() => handleMatchAction(match.id, 'cancelled', 'Match cancelled and seats restored.')}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="account-section-card">
          <div className="section-heading">
            <h2>Outgoing seat requests</h2>
            <span className="section-sub">Seats you requested on campus offers</span>
          </div>

          {loading ? (
            <Skeleton width="100%" height="96px" />
          ) : outgoingMatches.length === 0 ? (
            <p className="account-empty">
              You haven&apos;t requested any seats yet. <Link to="/offers">Browse ride offers →</Link>
            </p>
          ) : (
            <ul className="account-list">
              {outgoingMatches.map((match) => (
                <li key={match.id} className="account-list-item">
                  <div className="item-main">
                    <div className="item-top-row">
                      <strong>Driver: {match.counterpart_profile?.full_name || 'Student'}</strong>
                      <StatusBadge status={match.status} />
                    </div>
                    <p className="item-route">
                      {match.offer?.origin || 'Origin'} → {match.offer?.destination || 'Campus'}
                    </p>
                    <p className="item-meta">
                      {match.seats_requested} {match.seats_requested === 1 ? 'seat' : 'seats'} ·{' '}
                      {match.offer?.departure_time
                        ? new Date(match.offer.departure_time).toLocaleString()
                        : 'Scheduled'}
                    </p>
                  </div>

                  <div className="item-actions">
                    {match.status === 'accepted' && (
                      <Button size="sm" onClick={() => navigate(`/trust?match=${match.id}`)}>
                        Message
                      </Button>
                    )}
                    {(match.status === 'pending' || match.status === 'accepted') && (
                      <Button
                        variant="danger"
                        size="sm"
                        loading={busyItemId === match.id}
                        onClick={() => handleMatchAction(match.id, 'cancelled', 'Seat request cancelled.')}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="account-section-card">
          <div className="section-heading">
            <h2>My posted offers</h2>
            <Link className="section-link" to="/offers">Post new →</Link>
          </div>

          {loading ? (
            <Skeleton width="100%" height="96px" />
          ) : myOffers.length === 0 ? (
            <p className="account-empty">No ride offers posted yet.</p>
          ) : (
            <ul className="account-list">
              {myOffers.map((offer) => (
                <li key={offer.id} className="account-list-item">
                  <div className="item-main">
                    <div className="item-top-row">
                      <strong>{offer.origin} → {offer.destination}</strong>
                      <StatusBadge status={offer.status} />
                    </div>
                    <p className="item-meta">
                      {new Date(offer.departure_time).toLocaleString()} · {offer.seats_available}/{offer.seats_total} seats open
                    </p>
                  </div>
                  {(offer.status === 'open' || offer.status === 'full') && (
                    <div className="item-actions">
                      <Button
                        variant="danger"
                        size="sm"
                        loading={busyItemId === offer.id}
                        onClick={() => handleCancelListing('offers', offer.id)}
                      >
                        Cancel offer
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="account-section-card">
          <div className="section-heading">
            <h2>My posted requests</h2>
            <Link className="section-link" to="/requests">Post new →</Link>
          </div>

          {loading ? (
            <Skeleton width="100%" height="96px" />
          ) : myRequests.length === 0 ? (
            <p className="account-empty">No ride requests posted yet.</p>
          ) : (
            <ul className="account-list">
              {myRequests.map((req) => (
                <li key={req.id} className="account-list-item">
                  <div className="item-main">
                    <div className="item-top-row">
                      <strong>{req.origin} → {req.destination}</strong>
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="item-meta">
                      {new Date(req.departure_time).toLocaleString()} · {req.seats_needed} {req.seats_needed === 1 ? 'seat' : 'seats'} needed
                    </p>
                    {requestOffers.filter((offer) => offer.request_id === req.id).length > 0 && (
                      <ul className="account-list">
                        {requestOffers.filter((offer) => offer.request_id === req.id).map((offer) => (
                          <li key={offer.id} className="account-list-item">
                            <div className="item-main">
                              <div className="item-top-row">
                                <strong>{offer.driver_profile?.full_name || 'Driver'}</strong>
                                <StatusBadge status={offer.status} />
                              </div>
                              {offer.message && <p className="item-meta">{offer.message}</p>}
                            </div>
                            {offer.status === 'pending' && (
                              <div className="item-actions">
                                <Button size="sm" loading={busyItemId === offer.id} onClick={() => handleRequestOfferAction(offer.id, 'accepted')}>Accept</Button>
                                <Button variant="secondary" size="sm" loading={busyItemId === offer.id} onClick={() => handleRequestOfferAction(offer.id, 'declined')}>Decline</Button>
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {req.status === 'open' && (
                    <div className="item-actions">
                      <Button
                        variant="danger"
                        size="sm"
                        loading={busyItemId === req.id}
                        onClick={() => handleCancelListing('requests', req.id)}
                      >
                        Cancel request
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="account-section-card">
          <div className="section-heading">
            <h2>Offers to drive</h2>
          </div>
          {loading ? (
            <Skeleton width="100%" height="96px" />
          ) : sentRequestOffers.length === 0 ? (
            <p className="account-empty">You haven&apos;t offered to drive on any requests yet.</p>
          ) : (
            <ul className="account-list">
              {sentRequestOffers.map((offer) => (
                <li key={offer.id} className="account-list-item">
                  <div className="item-main">
                    <div className="item-top-row">
                      <strong>{offer.request?.origin || 'Origin'} → {offer.request?.destination || 'Campus'}</strong>
                      <StatusBadge status={offer.status} />
                    </div>
                    <p className="item-meta">Rider: {offer.rider_profile?.full_name || 'Student'}</p>
                  </div>
                  {(offer.status === 'pending' || offer.status === 'accepted') && (
                    <div className="item-actions">
                      <Button variant="danger" size="sm" loading={busyItemId === offer.id} onClick={() => handleRequestOfferAction(offer.id, 'cancelled')}>Cancel</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}
