import React, { useState } from 'react';
import './Avatar.css';

/**
 * @param {{
 *   src?: string | null,
 *   name?: string,
 *   size?: 'sm' | 'md' | 'lg' | 'xl',
 *   className?: string
 * }} props
 */
export function Avatar({ src, name = 'User', size = 'md', className = '' }) {
  const [imageError, setImageError] = useState(false);

  const getInitials = (str) => {
    if (!str) return 'U';
    const parts = str.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const showFallback = !src || imageError;

  return (
    <div
      className={`avatar avatar-${size} ${className}`}
      title={name}
      aria-label={name}
    >
      {!showFallback ? (
        <img
          src={src}
          alt={name}
          className="avatar-img"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="avatar-initials" aria-hidden="true">
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}
