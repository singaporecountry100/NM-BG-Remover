import React from 'react';

interface NMLogoMarkProps {
  className?: string;
}

/**
 * Original geometric blue-and-purple layered prism monogram for NM BG Remover.
 * Left plane represents foreground isolation (Cobalt Blue #2563EB);
 * Right plane represents alpha extraction matrix (Electric Violet #7C3AED).
 */
export const NMLogoMark: React.FC<NMLogoMarkProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nm-primary-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="52%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="nm-accent-sheen" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#C084FC" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Outer precision squircle frame */}
      <rect x="1.5" y="1.5" width="37" height="37" rx="10" fill="url(#nm-primary-grad)" />
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="10"
        stroke="url(#nm-accent-sheen)"
        strokeWidth="1.5"
      />

      {/* Subtle internal alpha grid accent in top-right quadrant */}
      <rect x="25" y="7" width="3" height="3" rx="0.75" fill="#E0E7FF" fillOpacity="0.28" />
      <rect x="30" y="7" width="3" height="3" rx="0.75" fill="#E0E7FF" fillOpacity="0.14" />
      <rect x="25" y="12" width="3" height="3" rx="0.75" fill="#E0E7FF" fillOpacity="0.14" />
      <rect x="30" y="12" width="3" height="3" rx="0.75" fill="#E0E7FF" fillOpacity="0.28" />

      {/* Geometric 'N' + 'M' Monogram Path */}
      <path
        d="M8.5 28.5V11.5H12.1L18.2 21.6V11.5H21.6V28.5H18.1L11.9 18.2V28.5H8.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M23.8 28.5V15.5L27.6 22.2L31.5 15.5V28.5H28.4V21.7L27.6 23.1L26.8 21.7V28.5H23.8Z"
        fill="#E0E7FF"
      />
    </svg>
  );
};
