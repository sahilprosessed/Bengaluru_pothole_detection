import React from 'react'

/**
 * SVG mark: road + pothole + location pin (Bangalore road health).
 * size: sm (36) | md (44) | lg (64) | xl (80)
 */
export default function BrandLogo({ size = 'md', className = '', animated = true }) {
  const px = { sm: 36, md: 44, lg: 64, xl: 80 }[size] || 44

  return (
    <div
      className={`brand-logo-wrap ${animated ? 'brand-logo-animated' : ''} ${className}`}
      style={{ width: px, height: px }}
      aria-hidden
    >
      <svg
        viewBox="0 0 64 64"
        width={px}
        height={px}
        className="brand-logo-svg"
        role="img"
        aria-label="Bangalore Pothole Detection"
      >
        <defs>
          <linearGradient id="brandBg" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="45%" stopColor="#0891b2" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="brandShine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="brandGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#brandBg)" className="brand-logo-face" />
        <rect x="2" y="2" width="60" height="28" rx="16" fill="url(#brandShine)" />

        {/* Road perspective */}
        <path
          d="M10 46 L32 30 L54 46"
          fill="none"
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M16 46 L32 34 L48 46"
          fill="none"
          stroke="#f8fafc"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M22 46 L32 38 L42 46"
          fill="none"
          stroke="#0f172a"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.4"
        />

        {/* Pothole */}
        <ellipse cx="32" cy="43" rx="11" ry="5" fill="#020617" opacity="0.7" />
        <ellipse cx="32" cy="43" rx="6" ry="2.8" fill="#0f172a" />
        <path
          d="M27 42.5 L32 45.5 L37 42.5 M29 44 L35 44"
          stroke="#f43f5e"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
          className="brand-pothole-crack"
        />

        {/* AI scan arc */}
        <path
          d="M20 22 A12 12 0 0 1 44 22"
          fill="none"
          stroke="#67e8f9"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
          className="brand-scan-arc"
        />

        {/* Location pin — Bangalore reporting */}
        <g filter="url(#brandGlow)">
          <circle cx="32" cy="16" r="7" fill="#fff" />
          <circle cx="32" cy="16" r="3.2" fill="#0891b2" />
          <path d="M32 23 L32 28" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* BLR monogram hint */}
        <text
          x="32"
          y="58"
          textAnchor="middle"
          fill="rgba(255,255,255,0.55)"
          fontSize="7"
          fontWeight="700"
          fontFamily="system-ui, sans-serif"
          letterSpacing="0.08em"
        >
          BLR
        </text>
      </svg>
    </div>
  )
}
