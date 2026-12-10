import React from 'react';
import './Skeleton.css';

/**
 * @param {{
 *   width?: string,
 *   height?: string,
 *   borderRadius?: string,
 *   className?: string
 * }} props
 */
export function Skeleton({ width = '100%', height = '16px', borderRadius = 'var(--radius-sm)', className = '' }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height, borderRadius }}
      aria-hidden="true"
    />
  );
}
