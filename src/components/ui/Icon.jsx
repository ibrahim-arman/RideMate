import React from 'react';

const icons = {
  car: (
    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.2-1.4.7L2 10s-2 .7-2 3v3c0 .6.4 1 1 1h2m3 0c0 1.1.9 2 2 2s2-.9 2-2-.9-2-2-2-2 .9-2 2zm10 0c0 1.1.9 2 2 2s2-.9 2-2-.9-2-2-2-2 .9-2 2zM5 10l1.5-3h4.5l1.5 3H5z" />
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  user: (
    <>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  plus: (
    <path d="M5 12h14M12 5v14" />
  ),
  menu: (
    <path d="M4 6h16M4 12h16M4 18h16" />
  ),
  x: (
    <path d="M18 6 6 18M6 6l12 12" />
  ),
  arrowRight: (
    <path d="M5 12h14M12 5l7 7-7 7" />
  )
};

/**
 * @param {{ name: keyof icons, size?: number, color?: string, className?: string }} props
 */
export function Icon({ name, size = 24, color = 'currentColor', className = '' }) {
  const path = icons[name];
  if (!path) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {path}
    </svg>
  );
}
