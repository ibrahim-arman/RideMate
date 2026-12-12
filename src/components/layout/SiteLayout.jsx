import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import './SiteLayout.css';

export function SiteLayout({ children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [signOutError, setSignOutError] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });

  const navRef = useRef(null);
  const drawerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const wasDrawerOpen = useRef(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useLayoutEffect(() => {
    const updateIndicator = () => {
      if (!navRef.current) return;
      const activeEl = navRef.current.querySelector('a.active');
      if (activeEl) {
        setIndicator({
          left: activeEl.offsetLeft,
          width: activeEl.offsetWidth,
          visible: true,
        });
      } else {
        setIndicator((prev) => ({ ...prev, visible: false }));
      }
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [location.pathname, user]);

  useEffect(() => {
    if (!drawerOpen) {
      if (wasDrawerOpen.current && menuButtonRef.current) {
        menuButtonRef.current.focus();
      }
      wasDrawerOpen.current = false;
      return undefined;
    }

    wasDrawerOpen.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      if (!drawerRef.current) return;
      const firstFocusable = drawerRef.current.querySelector(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (firstFocusable) firstFocusable.focus();
    }, 40);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === first || !drawerRef.current.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !drawerRef.current.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  async function handleSignOut() {
    setSignOutError('');
    try {
      await signOut();
      setDrawerOpen(false);
      navigate('/', { replace: true });
    } catch (error) {
      setSignOutError(error.message || 'Could not sign out. Please try again.');
    }
  }

  return (
    <div className="site-shell">
      {/* Layered Aurora + Faded Grid + Grain */}
      <div className="site-atmosphere" aria-hidden="true">
        <div className="aurora-layer aurora-one" />
        <div className="aurora-layer aurora-two" />
        <div className="aurora-layer aurora-three" />
        <div className="atmosphere-grid" />
        <div className="atmosphere-grain" />
      </div>

      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className={`site-header-wrap ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="site-header-bar">
          <Link className="site-brand" to="/" aria-label="RideMate home">
            <span className="site-brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 17C7.5 17 9 7 13.5 7C17 7 16.5 15 20 15"
                  stroke="white"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="4.5" cy="17" r="2" fill="white" />
                <circle cx="20" cy="15" r="2" fill="#67e8f9" />
              </svg>
            </span>
            <span className="site-brand-text">RideMate</span>
          </Link>

          <nav ref={navRef} className="site-nav" aria-label="Main navigation">
            <span
              className={`site-nav-indicator ${indicator.visible ? 'is-visible' : ''}`}
              style={{
                transform: `translateX(${indicator.left}px)`,
                width: `${indicator.width}px`,
              }}
              aria-hidden="true"
            />
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/offers">Offers</NavLink>
            <NavLink to="/requests">Requests</NavLink>
            {user && <NavLink to="/app">My account</NavLink>}
            {user && <NavLink to="/trust">Trust</NavLink>}
          </nav>

          <div className="site-actions">
            {user ? (
              <>
                <span className="signed-in-email" title={user.email}>
                  {user.email}
                </span>
                <Button variant="secondary" size="sm" onClick={handleSignOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link className="header-login" to="/login">
                  Log in
                </Link>
                <Button size="sm" onClick={() => navigate('/signup')}>
                  Get started
                </Button>
              </>
            )}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            className={`menu-toggle ${drawerOpen ? 'is-open' : ''}`}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setDrawerOpen((prev) => !prev)}
          >
            <span className="hamburger-box" aria-hidden="true">
              <span className="hamburger-line line-top" />
              <span className="hamburger-line line-mid" />
              <span className="hamburger-line line-bot" />
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <div
        className={`mobile-drawer-backdrop ${drawerOpen ? 'is-open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      />
      <aside
        id="mobile-nav-drawer"
        ref={drawerRef}
        className={`mobile-drawer ${drawerOpen ? 'is-open' : ''}`}
        aria-label="Mobile navigation"
        aria-hidden={!drawerOpen}
      >
        <div className="mobile-drawer-header">
          <Link
            className="site-brand"
            to="/"
            onClick={() => setDrawerOpen(false)}
            aria-label="RideMate home"
          >
            <span className="site-brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 17C7.5 17 9 7 13.5 7C17 7 16.5 15 20 15"
                  stroke="white"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="4.5" cy="17" r="2" fill="white" />
                <circle cx="20" cy="15" r="2" fill="#67e8f9" />
              </svg>
            </span>
            <span className="site-brand-text">RideMate</span>
          </Link>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            <span className="hamburger-box is-close" aria-hidden="true">
              <span className="hamburger-line line-top" />
              <span className="hamburger-line line-bot" />
            </span>
          </button>
        </div>

        <nav className="mobile-drawer-nav" aria-label="Mobile main navigation">
          <NavLink to="/" end onClick={() => setDrawerOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/offers" onClick={() => setDrawerOpen(false)}>
            Offers
          </NavLink>
          <NavLink to="/requests" onClick={() => setDrawerOpen(false)}>
            Requests
          </NavLink>
          {user && (
            <>
              <NavLink to="/app" onClick={() => setDrawerOpen(false)}>
                My account
              </NavLink>
              <NavLink to="/trust" onClick={() => setDrawerOpen(false)}>
                Trust center
              </NavLink>
            </>
          )}
        </nav>

        <div className="mobile-drawer-actions">
          {user ? (
            <>
              <div className="drawer-user-pill">
                <span className="drawer-user-label">Signed in as</span>
                <span className="drawer-user-email">{user.email}</span>
              </div>
              <Button variant="secondary" size="md" className="drawer-full-btn" onClick={handleSignOut}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="secondary"
                size="md"
                className="drawer-full-btn"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/login');
                }}
              >
                Log in
              </Button>
              <Button
                variant="primary"
                size="md"
                className="drawer-full-btn"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/signup');
                }}
              >
                Get started
              </Button>
            </>
          )}
        </div>
      </aside>

      <div id="main-content" className="site-content" tabIndex="-1">
        {signOutError && (
          <p className="site-auth-error" role="alert">
            {signOutError}
          </p>
        )}
        <div key={location.pathname} className="page-transition">
          {children}
        </div>
      </div>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <Link className="footer-brand" to="/">
                <span className="site-brand-mark footer-mark" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 17C7.5 17 9 7 13.5 7C17 7 16.5 15 20 15"
                      stroke="white"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="4.5" cy="17" r="2" fill="white" />
                    <circle cx="20" cy="15" r="2" fill="#67e8f9" />
                  </svg>
                </span>
                <span className="site-brand-text">RideMate</span>
              </Link>
              <p className="footer-tagline">
                A student ride-sharing board being built around university schedules and trusted campus routes.
              </p>
            </div>

            <div className="footer-col">
              <h3>Explore</h3>
              <ul>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/offers">Ride offers</Link></li>
                <li><Link to="/requests">Ride requests</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>Account</h3>
              <ul>
                {user ? (
                  <>
                    <li><Link to="/app">My account</Link></li>
                    <li><Link to="/trust">Trust center</Link></li>
                  </>
                ) : (
                  <>
                    <li><Link to="/signup">Create account</Link></li>
                    <li><Link to="/login">Log in</Link></li>
                  </>
                )}
              </ul>
            </div>

            <div className="footer-col">
              <h3>Platform status</h3>
              <div className="footer-status-card">
                <span className="footer-status-dot" aria-hidden="true" />
                <span>Marketplace in development · No sample rides shown</span>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span className="footer-copy">© {new Date().getFullYear()} RideMate. Built for campus communities.</span>
            <span className="footer-meta">Phase 1 foundation · Public board preview</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
