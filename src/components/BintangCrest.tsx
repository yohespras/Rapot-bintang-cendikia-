import React from 'react';

export const BintangCrest: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Laurel wreath outer arc */}
    <path
      d="M14 44C9.5 38 8 30 10.5 22C12 17 15.5 13 19 10.5"
      stroke="#CA8A04"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M50 44C54.5 38 56 30 53.5 22C52 17 48.5 13 45 10.5"
      stroke="#CA8A04"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Shield */}
    <path
      d="M20 15H44V33C44 41.5 32 48.5 32 48.5C32 48.5 20 41.5 20 33V15Z"
      fill="#0F1E36"
      stroke="#1D4ED8"
      strokeWidth="2"
    />
    {/* Open book motif */}
    <path
      d="M24.5 24.5C27 23.5 29.8 24.2 32 25.8C34.2 24.2 37 23.5 39.5 24.5V36C37 35 34.2 35.6 32 37.2C29.8 35.6 27 35 24.5 36V24.5Z"
      fill="#FFFFFF"
      fillOpacity="0.95"
    />
    {/* Star */}
    <path
      d="M32 17.5L33.4 20.4L36.6 20.8L34.3 23L34.9 26.2L32 24.6L29.1 26.2L29.7 23L27.4 20.8L30.6 20.4L32 17.5Z"
      fill="#FACC15"
    />
    {/* Ribbon base */}
    <path
      d="M17 50H47L44.5 55H19.5L17 50Z"
      fill="#1D4ED8"
    />
  </svg>
);
