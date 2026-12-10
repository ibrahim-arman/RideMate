import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import './NotFoundPage.css';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <main className="not-found-page">
      <section className="not-found-card" aria-labelledby="not-found-title">
        <span className="not-found-code" aria-hidden="true">
          404
        </span>
        <p className="not-found-eyebrow">ROUTE NOT FOUND</p>
        <h1 id="not-found-title">This page is off the campus map</h1>
        <p className="not-found-copy">
          The URL you requested does not match an active RideMate route. Head back home or explore the style guide.
        </p>
        <div className="not-found-actions">
          <Button size="md" onClick={() => navigate('/')}>
            Back to home
          </Button>
          <Link className="not-found-link" to="/styleguide">
            Open styleguide <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
