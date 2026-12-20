import React from 'react';

interface MarkerStrokeProps {
  variant?: 'single' | 'double' | 'splash';
  className?: string;
  color?: string;
}

export const MarkerStroke: React.FC<MarkerStrokeProps> = ({
  variant = 'single',
  className = '',
  color = '#0a0a0a',
}) => {
  if (variant === 'single') {
    // Header variant: Authentic hand-drawn felt marker scribble directly under "Pal"
    // Multiple natural back-and-forth loops & wiggles with organic pressure
    return (
      <svg
        viewBox="0 0 72 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-full overflow-visible ${className}`}
        preserveAspectRatio="none"
      >
        {/* Main energetic marker stroke with gentle curve and ink variation */}
        <path
          d="M 2 7.5 C 12 5.2, 22 4.8, 38 6.5 C 50 7.8, 62 6.8, 69.5 4.8"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Secondary back-scribble loop giving the authentic hand-drawn scribble feel */}
        <path
          d="M 5 9.8 C 16 8.5, 30 7.8, 48 9.2 C 58 10.1, 65 9.2, 68 8.0"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.8"
        />
        {/* Small ink flick / tail at start and end */}
        <path
          d="M 3 6.8 C 7 6.0, 15 5.5, 24 6.2"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.6"
        />
      </svg>
    );
  }

  // Splash / Big Wordmark variant: Authentic double-layer dry-erase / felt scribble
  return (
    <svg
      viewBox="0 0 320 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full overflow-visible ${className}`}
      preserveAspectRatio="none"
    >
      {/* Primary sweeping hand-drawn underline */}
      <path
        d="M 6 15 C 45 9, 120 7, 210 10.5 C 260 12.5, 298 10.5, 314 8"
        stroke={color}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Dynamic secondary expressive scribble underline */}
      <path
        d="M 18 22 C 60 18, 140 16, 230 19 C 275 20.8, 302 18.5, 310 15"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      {/* Quick return scribble loop on left */}
      <path
        d="M 12 18 C 28 15, 65 14, 115 15.5"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Small pen flick at right end */}
      <path
        d="M 300 7 C 308 6.5, 315 7.2, 317 9"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
};
