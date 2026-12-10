import React, { useCallback, useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchRideListings } from '../lib/rides';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { StatusBadge } from '../components/ui/Badge';
import './RideBoardPage.css';

export default function RideBoardPage({ type = 'offers' }) {
  const isOffers = type === 'offers';
  const { user, configured } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchRideListings(type);
    setItems(result.items);
    setError(result.error);
    setLoading(false);
  }, [type]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const emptyHeadline = isOffers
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

        <nav className="board-tabs" aria-label="Ride board view">
          <NavLink to="/offers" className={({ isActive }) => `board-tab ${isActive ? 'is-active' : ''}`}>
            Ride Offers
          </NavLink>
          <NavLink to="/requests" className={({ isActive }) => `board-tab ${isActive ? 'is-active' : ''}`}>
            Ride Requests
          </NavLink>
        </nav>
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
            The RideMate marketplace is still under development. Listings will appear here once it launches.
          </p>
          <div className="state-actions">
            {!user ? (
              <>
                <Button size="md" onClick={() => navigate('/signup')}>
                  Sign up for early access
                </Button>
                <Button variant="secondary" size="md" onClick={() => navigate('/login')}>
                  Log in
                </Button>
              </>
            ) : (
              <Button variant="secondary" size="md" onClick={() => navigate('/app')}>
                Go to my account
              </Button>
            )}
          </div>
        </Card>
      )}

      {!loading && !error && items.length > 0 && (
        <section className="board-grid" aria-label={isOffers ? 'Available ride offers' : 'Available ride requests'}>
          {items.map((item) => (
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
              {item.notes && <p className="ride-listing-notes">{item.notes}</p>}
              <div className="ride-listing-footer">
                {typeof item.seats_available === 'number' && (
                  <span className="ride-listing-seats">{item.seats_available} seats</span>
                )}
                {typeof item.seats_needed === 'number' && (
                  <span className="ride-listing-seats">{item.seats_needed} seats needed</span>
                )}
              </div>
            </Card>
          ))}
        </section>
      )}
    </main>
  );
}
