import React from 'react';
import './Button.css';

/**
 * @param {{ 
 *  variant?: 'primary' | 'secondary' | 'ghost' | 'danger', 
 *  size?: 'sm' | 'md' | 'lg',
 *  loading?: boolean,
 *  disabled?: boolean,
 *  type?: 'button' | 'submit' | 'reset',
 *  onClick?: () => void,
 *  children: React.ReactNode,
 *  className?: string
 * }} props
 */
export function Button({ 
  variant = 'primary', 
  size = 'md', 
  loading = false, 
  disabled = false, 
  type = 'button',
  onClick,
  children,
  className = ''
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size} ${loading ? 'btn-loading' : ''} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={onClick}
    >
      {loading ? (
        <><span className="spinner" aria-hidden="true"></span><span className="visually-hidden">{children}</span></>
      ) : children}
    </button>
  );
}
