import React from "react";

interface GringottsLogoProps {
  className?: string;
}

/**
 * Emblema circular de Gringotts: bóveda dorada con monograma "G" y destello mágico.
 */
export function GringottsLogo({ className = "h-10 w-10" }: GringottsLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 drop-shadow-[0_6px_14px_rgba(245,158,11,0.38)] ${className}`}
      aria-label="Gringotts logo"
    >
      <defs>
        <linearGradient id="g-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="52%" stopColor="#31102f" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="g-gold" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {/* Vault shield / rounded squircle */}
      <rect width="64" height="64" rx="18" fill="url(#g-bg)" />
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        stroke="url(#g-gold)"
        strokeWidth="2.2"
        strokeOpacity="0.9"
      />

      {/* Inner vault dial ring */}
      <circle
        cx="32"
        cy="32"
        r="21"
        stroke="url(#g-gold)"
        strokeWidth="1.4"
        strokeDasharray="3 3"
        strokeOpacity="0.55"
      />

      {/* Stylized G monogram */}
      <path
        d="M42 24.5C39.6 21.7 36.1 20 32.1 20C24.9 20 19.5 25.4 19.5 32.1C19.5 38.8 24.9 44 32.1 44C38.6 44 43.7 39.8 44.3 33.4H33.2"
        stroke="url(#g-gold)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Tiny golden lightning spark */}
      <path
        d="M46 11 L43 16 L46.5 16 L43.5 21"
        stroke="#fef08a"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
