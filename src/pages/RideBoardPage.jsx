import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createRideOffer,
  createRideRequest,
  fetchMyMatches,
  fetchMyRideRequestOffers,
  fetchRideListings,
  offerToDrive,
  requestRideSeat,
} from '../lib/rides';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormField, Input, Select, Textarea } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import './RideBoardPage.css';

function getDefaultDepartureLocal() {
  const nextHour = new Date(Date.now() + 60 * 60 * 1000);
  nextHour.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${nextHour.getFullYear()}-${pad(nextHour.getMonth() + 1)}-${pad(nextHour.getDate())}T${pad(nextHour.getHours())}:${pad(nextHour.getMinutes())}`;
}

export default function RideBoardPage({ type = 'offers' }) {
  const isOffers = type === 'offers';
  const { user, configured } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [myMatches, setMyMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({ origin: '', destination: '', date: '' });
  const [appliedFilters, setAppliedFilters] = useState({ origin: '', destination: '', date: '' });

  const [postOpen, setPostOpen] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState('');
  const [formState, setFormState] = useState({
    origin: '',
    destination: '',
    departureTime: getDefaultDepartureLocal(),
    seats: '2',
    notes: '',
    genderRestriction: 'any',
  });

  const [seatChoices, setSeatChoices] = useState({});
  const [requestingOfferId, setRequestingOfferId] = useState(null);
  const [requestOfferByRequestId, setRequestOfferByRequestId] = useState({});
  const [offeringToDriveId, setOfferingToDriveId] = useState(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchRideListings(type, appliedFilters);
    setItems(result.items);
    setError(result.error);

    if (user?.id && configured && isOffers) {
      const matchesRes = await fetchMyMatches(user.id);
      setMyMatches(matchesRes.items);
    } else {
      setMyMatches([]);
    }

    if (user?.id && configured && !isOffers) {
      const requestOffersRes = await fetchMyRideRequestOffers(user.id, result.items.map((item) => item.id));
      setRequestOfferByRequestId(Object.fromEntries(requestOffersRes.sent.map((offer) => [offer.request_id, offer])));
    } else {
      setRequestOfferByRequestId({});
    }

    setLoading(false);
  }, [type, appliedFilters, user?.id, configured, isOffers]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const activeMatchByOfferId = useMemo(() => {
    const map = {};
    for (const match of myMatches) {
      if (match.rider_id === user?.id && (match.status === 'pending' || match.status === 'accepted')) {
        map[match.offer_id] = match;
      }
    }
    return map;
  }, [myMatches, user?.id]);

  const hasActiveFilters = Boolean(
    appliedFilters.origin.trim() || appliedFilters.destination.trim() || appliedFilters.date.trim()
  );

  function handleFilterSubmit(event) {
    event.preventDefault();
    setAppliedFilters({
      origin: filters.origin.trim(),
      destination: filters.destination.trim(),
      date: filters.date.trim(),
    });
  }

  function handleClearFilters() {
    const empty = { origin: '', destination: '', date: '' };
    setFilters(empty);
    setAppliedFilters(empty);
  }

  function openPostModal() {
    if (!user) {
      navigate('/login');
      return;
    }
    setPostError('');
    setFormState({
      origin: '',
      destination: '',
      departureTime: getDefaultDepartureLocal(),
      seats: isOffers ? '2' : '1',
      notes: '',
      genderRestriction: 'any',
    });
    setPostOpen(true);
  }

  async function handleCreateListing(event) {
    event.preventDefault();
    if (!user) return;
    setPostError('');

    const origin = formState.origin.trim();
    const destination = formState.destination.trim();
    const seatsNum = Number(formState.seats);

    if (origin.length < 2 || destination.length < 2) {
      setPostError('Enter both origin and destination (at least 2 characters each).');
      return;
    }
    if (!formState.departureTime || Number.isNaN(new Date(formState.departureTime).getTime())) {
      setPostError('Select a valid departure date and time.');
      return;
    }
    if (!Number.isInteger(seatsNum) || seatsNum < 1 || seatsNum > (isOffers ? 8 : 6)) {
      setPostError(`Enter a valid seat count (1-${isOffers ? 8 : 6}).`);
      return;
    }

    setSubmittingPost(true);
    try {
      if (isOffers) {
        await createRideOffer({
          driverId: user.id,
          origin,
          destination,
          departureTime: formState.departureTime,
          seatsTotal: seatsNum,
          notes: formState.notes,
          genderRestriction: formState.genderRestriction,
        });
        addToast('Ride offer published.', 'success');
      } else {
        await createRideRequest({
          riderId: user.id,
          origin,
          destination,
          departureTime: formState.departureTime,
          seatsNeeded: seatsNum,
          notes: formState.notes,
          genderRestriction: formState.genderRestriction,
        });
        addToast('Ride request published.', 'success');
      }
      setPostOpen(false);
      await loadListings();
    } catch (err) {
      setPostError(err?.message || 'Unable to publish listing.');
    } finally {
      setSubmittingPost(false);
    }
  }

  async function handleRequestSeat(item) {
    if (!user) {
      navigate('/login');
      return;
    }
    const seatsRequested = Number(seatChoices[item.id] || 1);
    setRequestingOfferId(item.id);
    try {
      await requestRideSeat({
        offerId: item.id,
        riderId: user.id,
        driverId: item.driver_id,
        seatsRequested,
      });
      addToast('Seat request sent to driver.', 'success');
      await loadListings();
    } catch (err) {
      addToast(err?.message || 'Could not request seat.', 'error');
    } finally {
      setRequestingOfferId(null);
    }
  }

  async function handleOfferToDrive(item) {
    if (!user) {
      navigate('/login');
      return;
    }
    setOfferingToDriveId(item.id);
    try {
      const offer = await offerToDrive({ requestId: item.id, driverId: user.id });
      setRequestOfferByRequestId((prev) => ({ ...prev, [item.id]: offer }));
      addToast('Offer to drive sent to rider.', 'success');
    } catch (err) {
      addToast(err?.message || 'Could not send offer to drive.', 'error');
    } finally {
      setOfferingToDriveId(null);
    }
  }

  const emptyHeadline = hasActiveFilters
    ? `No matching ${isOffers ? 'ride offers' : 'ride requests'} found.`
    : isOffers
      ? 'There are currently no ride offers available.'
      : 'There are currently no ride requests available.';

  return (
    <main className="board-page">
      <header className="board-header">
        <div className="board-title-group">
          <span className="board-eyebrow">PUBLIC RIDE BOARD</span>
          <h1>{isOffers ? 'Campus ride offers' : 'Campus ride requests'}</h1>
          <p className="board-subtitle">
            {isOffers
              ? 'Open seats shared by verified student drivers heading toward campus.'
              : 'Trips requested by students looking for a shared ride along their corridor.'}
          </p>
        </div>

        <div className="board-header-controls">
          <nav className="board-tabs" aria-label="Ride board view">
            <NavLink to="/offers" className={({ isActive }) => `board-tab ${isActive ? 'is-active' : ''}`}>
              Ride Offers
            </NavLink>
            <NavLink to="/requests" className={({ isActive }) => `board-tab ${isActive ? 'is-active' : ''}`}>
              Ride Requests
            </NavLink>
          </nav>

          {configured && (
            <Button size="md" onClick={openPostModal}>
              {isOffers ? '+ Post ride offer' : '+ Post ride request'}
            </Button>
          )}
        </div>
      </header>

      {!configured && (
        <div className="board-notice" role="status">
          <span className="board-notice-dot" aria-hidden="true" />
          <div>
            <strong>Backend not connected</strong>
            <p>
              Supabase credentials are not configured in <code>.env.local</code>. Live listings will load once a backend project and ride tables are connected.
            </p>
          </div>
        </div>
      )}

      <form className="board-filter-bar" onSubmit={handleFilterSubmit} aria-label="Filter ride listings">
        <div className="board-filter-field">
          <label htmlFor="filter-origin">Origin</label>
          <Input
            id="filter-origin"
            placeholder="e.g. North Gate, Gulshan"
            value={filters.origin}
            onChange={(e) => setFilters((prev) => ({ ...prev, origin: e.target.value }))}
          />
        </div>
        <div className="board-filter-field">
          <label htmlFor="filter-destination">Destination</label>
          <Input
            id="filter-destination"
            placeholder="e.g. Main Campus"
            value={filters.destination}
            onChange={(e) => setFilters((prev) => ({ ...prev, destination: e.target.value }))}
          />
        </div>
        <div className="board-filter-field">
          <label htmlFor="filter-date">Date</label>
          <Input
            id="filter-date"
            type="date"
            value={filters.date}
            onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
          />
        </div>
        <div className="board-filter-actions">
          <Button type="submit" variant="secondary" size="md">
            Search
          </Button>
          {hasActiveFilters && (
            <Button type="button" variant="ghost" size="md" onClick={handleClearFilters}>
              Clear
            </Button>
          )}
        </div>
      </form>

      {loading && (
        <section className="board-skeleton-grid" aria-label="Loading ride listings" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <Card key={idx} className="board-skeleton-card">
              <div className="board-skeleton-top">
                <Skeleton width="38%" height="14px" />
                <Skeleton width="72px" height="22px" borderRadius="9999px" />
              </div>
              <Skeleton width="78%" height="20px" />
              <Skeleton width="55%" height="14px" />
              <div className="board-skeleton-footer">
                <Skeleton width="90px" height="14px" />
                <Skeleton width="84px" height="32px" borderRadius="10px" />
              </div>
            </Card>
          ))}
        </section>
      )}

      {!loading && error && (
        <Card className="board-state-card board-error-card">
          <div className="state-icon state-icon-error" aria-hidden="true">!</div>
          <h2>Unable to load {isOffers ? 'ride offers' : 'ride requests'}</h2>
          <p className="state-supporting">{error}</p>
          <div className="state-actions">
            <Button variant="secondary" size="md" onClick={loadListings}>
              Try again
            </Button>
          </div>
        </Card>
      )}

      {!loading && !error && items.length === 0 && (
        <Card className="board-state-card" padding="lg">
          <div className="empty-icon-ring" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 17C7.5 17 9 7 13.5 7C17 7 16.5 15 20 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="4.5" cy="17" r="2" fill="currentColor" />
              <circle cx="20" cy="15" r="2" fill="currentColor" />
            </svg>
          </div>
          <h2>{emptyHeadline}</h2>
          <p className="state-supporting">
            {hasActiveFilters
              ? 'Try widening your origin, destination, or date filters.'
              : configured
                ? `Be the first student to post a ${isOffers ? 'ride offer' : 'ride request'} on the board.`
                : 'Connect Supabase in .env.local and apply the migrations to enable live campus ride listings.'}
          </p>
          <div className="state-actions">
            {hasActiveFilters ? (
              <Button variant="secondary" size="md" onClick={handleClearFilters}>
                Reset filters
              </Button>
            ) : !user ? (
              <>
                <Button size="md" onClick={() => navigate('/signup')}>
                  Sign up to post rides
                </Button>
                <Button variant="secondary" size="md" onClick={() => navigate('/login')}>
                  Log in
                </Button>
              </>
            ) : (
              <>
                {configured && (
                  <Button size="md" onClick={openPostModal}>
                    {isOffers ? 'Post ride offer' : 'Post ride request'}
                  </Button>
                )}
                <Button variant="secondary" size="md" onClick={() => navigate('/app')}>
                  Go to my account
                </Button>
              </>
            )}
          </div>
        </Card>
      )}

      {!loading && !error && items.length > 0 && (
        <section className="board-grid" aria-label={isOffers ? 'Available ride offers' : 'Available ride requests'}>
          {items.map((item) => {
            const ownerId = isOffers ? item.driver_id : item.rider_id;
            const isOwnListing = Boolean(user?.id && ownerId === user.id);
            const existingMatch = activeMatchByOfferId[item.id];
            const author = item.author_profile;
            const maxRequestSeats = Math.max(1, Number(item.seats_available || 1));

            return (
              <Card key={item.id} className="ride-listing-card">
                <div className="ride-listing-top">
                  <span className="ride-listing-meta">
                    {item.departure_time ? new Date(item.departure_time).toLocaleString() : 'Scheduled trip'}
                  </span>
                  {item.status && <StatusBadge status={item.status} />}
                </div>

                <h2 className="ride-listing-route">
                  {item.origin || 'Origin'} → {item.destination || 'Campus'}
                </h2>

                <div className="ride-listing-author">
                  <span>{author?.full_name || 'Student'}</span>
                  {author?.department && <span className="ride-author-dept">· {author.department}</span>}
                  {author?.verification_status === 'verified' && (
                    <Badge variant="info">Verified</Badge>
                  )}
                  {author?.nic_verified === true && (
                    <Badge variant="success">NIC verified</Badge>
                  )}
                  {item.gender_restriction && item.gender_restriction !== 'any' && (
                    <Badge variant="info">{item.gender_restriction === 'female' ? 'Girls only' : 'Boys only'}</Badge>
                  )}
                </div>

                {item.notes && <p className="ride-listing-notes">{item.notes}</p>}

                <div className="ride-listing-footer">
                  <div className="ride-listing-footer-meta">
                    {typeof item.seats_available === 'number' && (
                      <span className="ride-listing-seats">
                        {item.seats_available} of {item.seats_total ?? item.seats_available} seats open
                      </span>
                    )}
                    {typeof item.seats_needed === 'number' && (
                      <span className="ride-listing-seats">{item.seats_needed} seats needed</span>
                    )}
                  </div>

                  {isOffers && (
                    <div className="ride-listing-actions">
                      {isOwnListing ? (
                        <Link className="ride-inline-link" to="/app">
                          Your offer · Manage →
                        </Link>
                      ) : existingMatch ? (
                        <div className="ride-match-pill">
                          <StatusBadge status={existingMatch.status} />
                          <Link className="ride-inline-link" to={existingMatch.status === 'accepted' ? `/trust?match=${existingMatch.id}` : '/app'}>
                            {existingMatch.status === 'accepted' ? 'Message →' : 'View →'}
                          </Link>
                        </div>
                      ) : user ? (
                        item.status === 'open' && item.seats_available > 0 ? (
                          <div className="seat-request-controls">
                            {maxRequestSeats > 1 && (
                              <select
                                className="seat-count-select"
                                aria-label="Seats to request"
                                value={seatChoices[item.id] || '1'}
                                onChange={(e) => setSeatChoices((prev) => ({ ...prev, [item.id]: e.target.value }))}
                              >
                                {Array.from({ length: maxRequestSeats }, (_, idx) => idx + 1).map((n) => (
                                  <option key={n} value={String(n)}>
                                    {n} {n === 1 ? 'seat' : 'seats'}
                                  </option>
                                ))}
                              </select>
                            )}
                            <Button
                              size="sm"
                              loading={requestingOfferId === item.id}
                              onClick={() => handleRequestSeat(item)}
                            >
                              Request seat
                            </Button>
                          </div>
                        ) : null
                      ) : (
                        <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
                          Log in to request
                        </Button>
                      )}

                      {user && !isOwnListing && (
                        <Link className="ride-report-link" to={`/trust?reportOffer=${item.id}`}>
                          Report
                        </Link>
                      )}
                    </div>
                  )}

                  {!isOffers && (
                    <div className="ride-listing-actions">
                      {isOwnListing ? (
                        <Link className="ride-inline-link" to="/app">
                          Your request · Manage →
                        </Link>
                      ) : user ? (
                        requestOfferByRequestId[item.id] ? (
                          <div className="ride-match-pill">
                            <StatusBadge status={requestOfferByRequestId[item.id].status} />
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            loading={offeringToDriveId === item.id}
                            onClick={() => handleOfferToDrive(item)}
                          >
                            Offer to drive
                          </Button>
                        )
                      ) : (
                        <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
                          Log in to offer
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </section>
      )}

      <Modal
        isOpen={postOpen}
        onClose={() => setPostOpen(false)}
        title={isOffers ? 'Post a ride offer' : 'Post a ride request'}
      >
        <form className="board-post-form" onSubmit={handleCreateListing} noValidate>
          <FormField label="Origin" required>
            <Input
              placeholder="e.g. Clifton Block 4"
              value={formState.origin}
              onChange={(e) => setFormState((prev) => ({ ...prev, origin: e.target.value }))}
              required
              maxLength={120}
            />
          </FormField>

          <FormField label="Destination" required>
            <Input
              placeholder="e.g. University Main Gate"
              value={formState.destination}
              onChange={(e) => setFormState((prev) => ({ ...prev, destination: e.target.value }))}
              required
              maxLength={120}
            />
          </FormField>

          <div className="board-post-row">
            <FormField label="Departure date & time" required>
              <Input
                type="datetime-local"
                value={formState.departureTime}
                onChange={(e) => setFormState((prev) => ({ ...prev, departureTime: e.target.value }))}
                required
              />
            </FormField>

            <FormField label={isOffers ? 'Seats available' : 'Seats needed'} required>
              <Select
                value={formState.seats}
                onChange={(e) => setFormState((prev) => ({ ...prev, seats: e.target.value }))}
              >
                {Array.from({ length: isOffers ? 8 : 6 }, (_, idx) => idx + 1).map((n) => (
                  <option key={n} value={String(n)}>
                    {n} {n === 1 ? 'seat' : 'seats'}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField label="Who can ride?">
            <Select
              value={formState.genderRestriction}
              onChange={(e) => setFormState((prev) => ({ ...prev, genderRestriction: e.target.value }))}
            >
              <option value="any">Anyone</option>
              <option value="male">Boys only</option>
              <option value="female">Girls only</option>
            </Select>
          </FormField>

          <FormField label="Notes" hint="Pickup landmarks, return timing, or luggage space (optional).">
            <Textarea
              rows={3}
              maxLength={1000}
              placeholder="e.g. Leaving right after morning lab; happy to split fuel."
              value={formState.notes}
              onChange={(e) => setFormState((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </FormField>

          {postError && (
            <p className="board-post-error" role="alert">
              {postError}
            </p>
          )}

          <div className="board-post-actions">
            <Button type="button" variant="secondary" onClick={() => setPostOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submittingPost}>
              {isOffers ? 'Publish offer' : 'Publish request'}
            </Button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
