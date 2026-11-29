import React from 'react';

/**
 * Hand-drawn Madhubani & Indian highway signboard lotus border strip.
 * Uses repeating scalloped arches and double-line ink kachni geometry.
 */
export function MadhubaniTopRibbon({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 1200 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-6 sm:h-7"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="madhubani-scallop" width="60" height="32" patternUnits="userSpaceOnUse">
            {/* Base double ink line */}
            <line x1="0" y1="2.5" x2="60" y2="2.5" stroke="#1E1612" strokeWidth="1.5" />
            <line x1="0" y1="6" x2="60" y2="6" stroke="#B3261E" strokeWidth="1.2" />
            {/* Alternating marigold & peacock scalloped arches */}
            <path
              d="M0 6 C10 24, 20 24, 30 6 C40 24, 50 24, 60 6"
              stroke="#1E1612"
              strokeWidth="1.4"
              fill="#F2E5CA"
            />
            <path
              d="M6 7 C12 19, 18 19, 24 7"
              stroke="#C97A12"
              strokeWidth="1.4"
              fill="#D48817"
              fillOpacity="0.28"
            />
            <path
              d="M36 7 C42 19, 48 19, 54 7"
              stroke="#17594A"
              strokeWidth="1.4"
              fill="#17594A"
              fillOpacity="0.22"
            />
            {/* Hand-drawn lotus petal tips */}
            <path d="M15 20 L12 27 L15 30 L18 27 Z" fill="#B3261E" stroke="#1E1612" strokeWidth="1" />
            <path d="M45 20 L42 27 L45 30 L48 27 Z" fill="#1D3E6E" stroke="#1E1612" strokeWidth="1" />
            <path d="M30 10 L27.5 16 L30 20 L32.5 16 Z" fill="#C97A12" stroke="#1E1612" strokeWidth="0.9" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="1200" height="32" fill="url(#madhubani-scallop)" />
      </svg>
    </div>
  );
}

/**
 * Compact Madhubani geometric kachni & lotus-diamond strip for floating glass bars.
 */
export function MadhubaniMiniRibbon({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 1200 10"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-2.5 block"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="madhubani-mini-kachni" width="40" height="10" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="40" height="10" fill="#F2E5CA" fillOpacity="0.85" />
            <line x1="0" y1="1" x2="40" y2="1" stroke="#1E1612" strokeWidth="1" />
            <line x1="0" y1="9" x2="40" y2="9" stroke="#1E1612" strokeWidth="1" />
            <path d="M10 1.5 L16 5 L10 8.5 L4 5 Z" fill="#B3261E" stroke="#1E1612" strokeWidth="0.7" />
            <path d="M30 1.5 L36 5 L30 8.5 L24 5 Z" fill="#17594A" stroke="#1E1612" strokeWidth="0.7" />
            <path d="M20 2 L22.5 5 L20 8 L17.5 5 Z" fill="#C97A12" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="1200" height="10" fill="url(#madhubani-mini-kachni)" />
      </svg>
    </div>
  );
}

/**
 * Corner Mithila floral fan ornament placed in the corners of menu cards.
 */
export function MadhubaniCorner({
  position,
}: {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}) {
  const rotation =
    position === 'top-left'
      ? 'rotate(0)'
      : position === 'top-right'
        ? 'rotate(90)'
        : position === 'bottom-right'
          ? 'rotate(180)'
          : 'rotate(270)';

  const posClass =
    position === 'top-left'
      ? 'top-2 left-2'
      : position === 'top-right'
        ? 'top-2 right-2'
        : position === 'bottom-right'
          ? 'bottom-2 right-2'
          : 'bottom-2 left-2';

  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none absolute ${posClass}`}
      style={{ transform: rotation }}
      aria-hidden="true"
    >
      <path d="M2 2 L16 2 C10 10, 10 10, 2 16 Z" fill="#B3261E" fillOpacity="0.16" stroke="#1E1612" strokeWidth="1.2" />
      <path d="M2 24 C8 22, 12 18, 16 14 C12 18, 18 12, 24 2" stroke="#17594A" strokeWidth="1.2" fill="none" />
      <path d="M6 6 L19 11 L11 19 Z" fill="#C97A12" fillOpacity="0.35" stroke="#1E1612" strokeWidth="1" />
      <path d="M16 4 L22 4 L18 9 Z" fill="#B3261E" />
      <path d="M4 16 L4 22 L9 18 Z" fill="#B3261E" />
    </svg>
  );
}

/**
 * Symmetric Madhubani lotus and paisley horizontal divider between sections.
 */
export function MadhubaniDivider({ label }: { label?: string }) {
  return (
    <div className="my-10 flex items-center justify-center gap-4 select-none" aria-hidden={!label}>
      <svg className="h-5 flex-1 max-w-[180px]" viewBox="0 0 180 20" fill="none" preserveAspectRatio="none">
        <line x1="0" y1="10" x2="155" y2="10" stroke="#1E1612" strokeWidth="1.2" />
        <line x1="12" y1="13.5" x2="150" y2="13.5" stroke="#B3261E" strokeWidth="0.9" strokeDasharray="6 4" />
        <path d="M155 10 L166 4 L176 10 L166 16 Z" fill="#C97A12" stroke="#1E1612" strokeWidth="1.1" />
      </svg>

      {/* Center Lotus Crest */}
      <div className="flex items-center gap-3 shrink-0">
        <svg width="34" height="26" viewBox="0 0 34 26" fill="none" aria-hidden="true">
          <path d="M17 2 C13 9, 13 15, 17 21 C21 15, 21 9, 17 2 Z" fill="#B3261E" stroke="#1E1612" strokeWidth="1.2" />
          <path d="M17 21 C10 18, 7 12, 5 7 C10 8, 13 12, 17 21 Z" fill="#D48817" stroke="#1E1612" strokeWidth="1.1" />
          <path d="M17 21 C24 18, 27 12, 29 7 C24 8, 21 12, 17 21 Z" fill="#D48817" stroke="#1E1612" strokeWidth="1.1" />
          <path d="M9 22 L25 22" stroke="#17594A" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        {label ? (
          <span className="font-display text-lg sm:text-xl tracking-wide text-[#1E1612] whitespace-nowrap">
            {label}
          </span>
        ) : null}
        <svg width="34" height="26" viewBox="0 0 34 26" fill="none" aria-hidden="true">
          <path d="M17 2 C13 9, 13 15, 17 21 C21 15, 21 9, 17 2 Z" fill="#B3261E" stroke="#1E1612" strokeWidth="1.2" />
          <path d="M17 21 C10 18, 7 12, 5 7 C10 8, 13 12, 17 21 Z" fill="#D48817" stroke="#1E1612" strokeWidth="1.1" />
          <path d="M17 21 C24 18, 27 12, 29 7 C24 8, 21 12, 17 21 Z" fill="#D48817" stroke="#1E1612" strokeWidth="1.1" />
          <path d="M9 22 L25 22" stroke="#17594A" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>

      <svg className="h-5 flex-1 max-w-[180px]" viewBox="0 0 180 20" fill="none" preserveAspectRatio="none">
        <path d="M4 10 L14 4 L25 10 L14 16 Z" fill="#C97A12" stroke="#1E1612" strokeWidth="1.1" />
        <line x1="25" y1="10" x2="180" y2="10" stroke="#1E1612" strokeWidth="1.2" />
        <line x1="30" y1="13.5" x2="168" y2="13.5" stroke="#B3261E" strokeWidth="0.9" strokeDasharray="6 4" />
      </svg>
    </div>
  );
}

/**
 * Hand-drawn Truck-Art / Mithila Floral Signboard Crest used in the hero and footer.
 */
export function FolkLotusEmblem({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Outer scalloped frame */}
      <path
        d="M32 4 L39 11 L49 9 L51 19 L60 24 L56 33 L60 42 L51 47 L49 57 L39 55 L32 62 L25 55 L15 57 L13 47 L4 42 L8 33 L4 24 L13 19 L15 9 L25 11 Z"
        fill="#FFFDF7"
        stroke="#1E1612"
        strokeWidth="1.8"
      />
      <path
        d="M32 10 L37 16 L45 14 L47 22 L54 26 L51 33 L54 40 L47 44 L45 52 L37 50 L32 56 L27 50 L19 52 L17 44 L10 40 L13 33 L10 26 L17 22 L19 14 L27 16 Z"
        fill="#F2E5CA"
        stroke="#B3261E"
        strokeWidth="1.3"
      />
      {/* Traditional Mangalkalash / Lotus center */}
      <path d="M32 17 C27 25, 27 32, 32 39 C37 32, 37 25, 32 17 Z" fill="#B3261E" stroke="#1E1612" strokeWidth="1.3" />
      <path d="M32 39 C24 35, 20 29, 18 23 C24 24, 28 29, 32 39 Z" fill="#D48817" stroke="#1E1612" strokeWidth="1.2" />
      <path d="M32 39 C40 35, 44 29, 46 23 C40 24, 36 29, 32 39 Z" fill="#D48817" stroke="#1E1612" strokeWidth="1.2" />
      <path d="M21 43 L43 43 L39 48 L25 48 Z" fill="#17594A" stroke="#1E1612" strokeWidth="1.2" />
    </svg>
  );
}
