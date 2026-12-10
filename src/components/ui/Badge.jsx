import React from 'react';
import './Badge.css';

/**
 * @param {{ children: React.ReactNode, variant?: 'neutral' | 'info' | 'success' | 'warning' | 'error', className?: string }} props
 */
export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span className={`badge badge-${variant} ${className}`}>
      {children}
    </span>
  );
}

const statusMap = {
  open: { label: 'Open', variant: 'success' },
  full: { label: 'Full', variant: 'neutral' },
  cancelled: { label: 'Cancelled', variant: 'error' },
  completed: { label: 'Completed', variant: 'neutral' },
  pending: { label: 'Pending', variant: 'warning' },
  accepted: { label: 'Accepted', variant: 'success' },
  declined: { label: 'Declined', variant: 'error' },
};

/**
 * @param {{ status: keyof statusMap, className?: string }} props
 */
export function StatusBadge({ status, className = '' }) {
  const config = statusMap[status] || { label: status, variant: 'neutral' };
  return <Badge variant={config.variant} className={className}>{config.label}</Badge>;
}
