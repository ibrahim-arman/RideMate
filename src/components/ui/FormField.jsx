import React from 'react';
import './FormField.css';

/**
 * @param {{
 *  label: string,
 *  error?: string,
 *  hint?: string,
 *  children: React.ReactNode,
 *  required?: boolean,
 *  className?: string
 * }} props
 */
export function FormField({ label, error, hint, children, required, className = '' }) {
  return (
    <div className={`form-field ${error ? 'has-error' : ''} ${className}`}>
      <label className="form-label">
        {label}
        {required && <span className="required">*</span>}
      </label>
      <div className="form-control-wrapper">
        {children}
      </div>
      {error && <p className="form-error" aria-live="polite">{error}</p>}
      {hint && !error && <p className="form-hint">{hint}</p>}
    </div>
  );
}

/**
 * @param {React.InputHTMLAttributes<HTMLInputElement>} props
 */
export function Input(props) {
  return <input className="input" {...props} />;
}

/**
 * @param {React.TextareaHTMLAttributes<HTMLTextAreaElement>} props
 */
export function Textarea(props) {
  return <textarea className="input textarea" {...props} />;
}

/**
 * @param {React.SelectHTMLAttributes<HTMLSelectElement> & { children: React.ReactNode }} props
 */
export function Select({ children, ...props }) {
  return (
    <div className="select-wrapper">
      <select className="input select" {...props}>
        {children}
      </select>
    </div>
  );
}
