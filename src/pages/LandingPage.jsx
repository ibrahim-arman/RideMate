import React, { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

const BENTO_TILES = [
  {
    id: 'campus-routes',
    span: 'span-2',
    kicker: 'CAMPUS-FIRST',
    title: 'Built around university corridors',
    body: 'Designed for recurring class schedules, campus gates, and surrounding student neighborhoods rather than generic city-wide taxis.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 18C7 18 8 6 12 6C16 6 17 18 20 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="4" cy="18" r="2.2" fill="currentColor" />
        <circle cx="20" cy="18" r="2.2" fill="currentColor" />
        <circle cx="12" cy="6" r="2.2" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    id: 'two-sided',
    span: 'span-1',
    kicker: 'OFFERS & REQUESTS',
    title: 'Two clear sides',
    body: 'Drivers post open seats; riders post needed trips. Both boards stay transparent and easy to scan.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M7 7H19M19 7L15.5 3.5M19 7L15.5 10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17 17H5M5 17L8.5 13.5M5 17L8.5 20.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'trust',
    span: 'span-1',
    kicker: 'SAFETY BY DESIGN',
    title: 'Scoped access & privacy',
    body: 'Row-level security, private verification documents, and clear reporting tools are planned directly into the backend schema.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3L19 6V11.5C19 16 15.9 19.8 12 21C8.1 19.8 5 16 5 11.5V6L12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9.5 12L11.2 13.7L15 9.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'coordination',
    span: 'span-2',
    kicker: 'COORDINATION',
    title: 'Structured trip plans before you ride',
    body: 'Departure windows, pickup points, and seat requests live in one place so students can confirm plans clearly before meeting up.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.5" y="4.5" width="17" height="15" rx="3" stroke="currentColor" strokeWidth="1.8" />
        <path d="M7.5 10H16.5M7.5 14H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
];

const PLANNED_STEPS = [
  {
    num: '01',
    title: 'Sign up',
    detail: 'Create your student account with email authentication.',
  },
  {
    num: '02',
    title: 'Verify',
    detail: 'Confirm your campus affiliation and profile details.',
  },
  {
    num: '03',
    title: 'Match',
    detail: 'Browse ride offers or requests aligned with your route.',
  },
  {
    num: '04',
    title: 'Ride',
    detail: 'Coordinate pickup details and share the commute.',
  },
];

const ROADMAP_ITEMS = [
  {
    phase: 'Phase 1',
    title: 'Auth & UI foundation',
    status: 'Ready',
    tone: 'ready',
  },
  {
    phase: 'Phase 2',
    title: 'Student profiles & ride board',
    status: 'In progress',
    tone: 'active',
  },
  {
    phase: 'Phase 3',
    title: 'Requests & seat matching',
    status: 'Planned',
    tone: 'planned',
  },
  {
    phase: 'Phase 4',
    title: 'Messaging & trust controls',
    status: 'Planned',
    tone: 'planned',
  },
];

export default function LandingPage() {
  const { user, configured } = useAuth();
  const navigate = useNavigate();
  const pageRef = useRef(null);
  const flowRef = useRef(null);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return undefined;

    const revealEls = Array.from(root.querySelectorAll('[data-reveal]'));
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
      if (flowRef.current) flowRef.current.classList.add('is-drawn');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            if (entry.target === flowRef.current) {
              entry.target.classList.add('is-drawn');
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -24px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
    if (flowRef.current) observer.observe(flowRef.current);

    return () => observer.disconnect();
  }, []);

  function handleTilePointerMove(event) {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    event.currentTarget.style.setProperty('--glow-x', `${x}px`);
    event.currentTarget.style.setProperty('--glow-y', `${y}px`);
  }

  return (
    <main ref={pageRef} className="landing-page">
      {/* 1. Asymmetric Hero */}
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-eyebrow-row">
            <span className="hero-pill">
              <span className="hero-pill-dot" aria-hidden="true" />
              <span>CAMPUS CARPOOLING</span>
            </span>
            <span className="hero-phase-tag">Marketplace in development</span>
          </div>

          <h1 id="hero-title" className="hero-headline">
            Shared campus rides,{' '}
            <span className="hero-headline-gradient">built for students.</span>
          </h1>

          <p className="hero-subtitle">
            RideMate is an upcoming student ride-sharing board designed around university schedules, trusted campus communities, and clear trip coordination.
          </p>

          <div className="hero-actions">
            <Button size="lg" onClick={() => navigate(user ? '/app' : '/signup')}>
              {user ? 'Go to my account' : 'Create an account'}
            </Button>
            <div className="hero-board-links">
              <Link className="hero-ghost-link" to="/offers">
                Ride offers <span aria-hidden="true">→</span>
              </Link>
              <Link className="hero-ghost-link" to="/requests">
                Ride requests <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {!configured && (
            <div className="hero-config-banner" role="status">
              <span className="config-banner-dot" aria-hidden="true" />
              <span>
                Backend not connected yet — add your Supabase URL and anon key to <code>.env.local</code> to enable sign in.
              </span>
            </div>
          )}

          <p className="hero-footnote">
            <span className="footnote-dot" aria-hidden="true" />
            <span>Authentication foundation ready · Listings launch in Phase 2</span>
          </p>
        </div>

        <div className="hero-visual" aria-label="Illustrative campus route concept">
          <div className="route-stage">
            <div className="route-stage-grid" aria-hidden="true" />
            <div className="route-stage-glow" aria-hidden="true" />

            <div className="route-stage-header">
              <div className="route-stage-title">
                <span className="stage-dot" aria-hidden="true" />
                <span>Route concept</span>
              </div>
              <span className="illustrative-badge">Illustrative only</span>
            </div>

            <div className="route-canvas" aria-hidden="true">
              <svg
                className="route-svg"
                viewBox="0 0 460 280"
                preserveAspectRatio="none"
                fill="none"
              >
                <defs>
                  <linearGradient id="heroRouteGrad" x1="48" y1="220" x2="412" y2="62" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="52%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#2dd4bf" />
                  </linearGradient>
                </defs>
                <path
                  d="M48 214 C 128 212, 152 104, 230 142 C 306 178, 336 72, 412 66"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
                <path
                  d="M48 214 C 128 212, 152 104, 230 142 C 306 178, 336 72, 412 66"
                  stroke="url(#heroRouteGrad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>

              <div className="route-node node-origin">
                <span className="node-halo" />
                <span className="node-center" />
                <div className="node-chip chip-origin">
                  <span className="chip-kicker">START</span>
                  <span className="chip-name">Neighborhood</span>
                </div>
              </div>

              <div className="route-hub">
                <div className="hub-ring" />
                <div className="hub-core">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 17C7.5 17 9 7 13.5 7C17 7 16.5 15 20 15"
                      stroke="white"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="4.5" cy="17" r="2" fill="white" />
                    <circle cx="20" cy="15" r="2" fill="#67e8f9" />
                  </svg>
                </div>
              </div>

              <div className="route-node node-dest">
                <span className="node-halo" />
                <span className="node-center" />
                <div className="node-chip chip-dest">
                  <span className="chip-kicker">DESTINATION</span>
                  <span className="chip-name">Main Campus</span>
                </div>
              </div>
            </div>

            <div className="route-stage-footer">
              <span>Preview artwork · Not a live listing</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Bento Feature Grid */}
      <section className="bento-section" aria-labelledby="bento-title">
        <div className="section-heading" data-reveal>
          <span className="section-eyebrow">ARCHITECTURE &amp; DESIGN</span>
          <h2 id="bento-title">Designed for everyday student commutes</h2>
          <p>
            Every surface is shaped around clarity and trust as the marketplace comes online.
          </p>
        </div>

        <div className="bento-grid">
          {BENTO_TILES.map((tile, index) => (
            <article
              key={tile.id}
              className={`bento-tile ${tile.span}`}
              data-reveal
              style={{ '--reveal-delay': `${index * 70}ms` }}
              onPointerMove={handleTilePointerMove}
            >
              <div className="bento-pointer-glow" aria-hidden="true" />
              <div className="bento-tile-top">
                <span className="bento-icon">{tile.icon}</span>
                <span className="bento-kicker">{tile.kicker}</span>
              </div>
              <h3>{tile.title}</h3>
              <p>{tile.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Scroll-Drawn Planned Flow Stepper */}
      <section
        ref={flowRef}
        className="flow-section"
        aria-labelledby="flow-title"
      >
        <div className="section-heading" data-reveal>
          <div className="flow-eyebrow-wrap">
            <span className="section-eyebrow">PLANNED FLOW</span>
            <span className="planned-pill">Planned · Not yet live</span>
          </div>
          <h2 id="flow-title">How rides will work once launched</h2>
          <p>
            A straightforward four-step journey from account creation to shared campus travel.
          </p>
        </div>

        <div className="flow-track-wrap">
          <div className="flow-line-base" aria-hidden="true" />
          <div className="flow-line-progress" aria-hidden="true" />

          <ol className="flow-steps">
            {PLANNED_STEPS.map((step, index) => (
              <li
                key={step.num}
                className="flow-step"
                style={{ '--step-delay': `${index * 110}ms` }}
              >
                <div className="flow-step-marker">
                  <span>{step.num}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Honest Roadmap Strip */}
      <section className="roadmap-section" aria-labelledby="roadmap-title" data-reveal>
        <div className="roadmap-strip">
          <div className="roadmap-strip-head">
            <span className="section-eyebrow">BUILD STATUS</span>
            <h2 id="roadmap-title">Where RideMate stands right now</h2>
            <p>
              The marketplace is still being built. No sample rides or placeholder users are shown on this site.
            </p>
          </div>

          <div className="roadmap-items">
            {ROADMAP_ITEMS.map((item) => (
              <div key={item.phase} className={`roadmap-item tone-${item.tone}`}>
                <div className="roadmap-item-top">
                  <span className="roadmap-phase">{item.phase}</span>
                  <span className="roadmap-status-badge">
                    <span className="roadmap-dot" aria-hidden="true" />
                    {item.status}
                  </span>
                </div>
                <p className="roadmap-item-title">{item.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Large Gradient CTA Panel */}
      <section className="cta-section" data-reveal aria-labelledby="cta-title">
        <div className="cta-panel">
          <div className="cta-panel-glow" aria-hidden="true" />
          <div className="cta-panel-copy">
            <span className="section-eyebrow">EARLY ACCESS</span>
            <h2 id="cta-title">Ready to explore the RideMate board?</h2>
            <p>
              Create your account ahead of launch or inspect the public ride offers and requests boards right now.
            </p>
          </div>
          <div className="cta-panel-actions">
            <Button size="lg" onClick={() => navigate(user ? '/app' : '/signup')}>
              {user ? 'Open my account' : 'Get started'}
            </Button>
            <Link className="cta-secondary-btn" to="/offers">
              View ride board <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
