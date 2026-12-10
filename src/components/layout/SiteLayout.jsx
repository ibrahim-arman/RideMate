import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import './SiteLayout.css';

export function SiteLayout({ children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [signOutError, setSignOutError] = useState('');

  async function handleSignOut() {
    setSignOutError('');
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch (error) {
      setSignOutError(error.message || 'Could not sign out. Please try again.');
    }
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="site-brand" to="/" aria-label="RideMate home"><span className="site-brand-mark" aria-hidden="true">R</span><span>RideMate</span></Link>
          <nav className="site-nav" aria-label="Main navigation">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/styleguide">Styleguide</NavLink>
            {user && <NavLink to="/app">My account</NavLink>}
          </nav>
          <div className="site-actions">
            {user ? <><span className="signed-in-email">{user.email}</span><Button variant="secondary" size="sm" onClick={handleSignOut}>Sign out</Button></> : <><Link className="header-login" to="/login">Log in</Link><Button size="sm" onClick={() => navigate('/signup')}>Create account</Button></>}
          </div>
        </div>
      </header>
      <div id="main-content" className="site-content" tabIndex="-1">{signOutError && <p className="site-auth-error" role="alert">{signOutError}</p>}{children}</div>
      <footer className="site-footer"><Link className="footer-brand" to="/">RideMate</Link><span>Campus rides, made simpler.</span><span>© {new Date().getFullYear()} RideMate</span></footer>
    </div>
  );
}
