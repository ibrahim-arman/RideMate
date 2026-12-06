import React from 'react';
import './Card.css';

/**
 * @param {{ 
 *  children: React.ReactNode, 
 *  className?: string,
 *  padding?: 'none' | 'sm' | 'md' | 'lg'
 * }} props
 */
export function Card({ children, className = '', padding = 'md' }) {
  return (
    <div className={`card card-p-${padding} ${className}`}>
      {children}
    </div>
  );
}
