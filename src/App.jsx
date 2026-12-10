import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import StyleGuide from './pages/StyleGuide';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <div className="container" style={{ padding: '48px 16px' }}>
              <h1>RideMate</h1>
              <p style={{ marginTop: '8px', color: 'var(--text-muted)' }}>
                Your campus. Your route. Your ride.
              </p>
              <div style={{ marginTop: '24px' }}>
                <Link to="/styleguide" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                  View UI Style Guide &rarr;
                </Link>
              </div>
            </div>
          }
        />
        <Route path="/styleguide" element={<StyleGuide />} />
      </Routes>
    </BrowserRouter>
  );
}
