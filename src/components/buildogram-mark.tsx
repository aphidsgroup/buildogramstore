import React from "react";

/**
 * Crisp inline vector reproduction of Buildogram's authentic blueprint grid "B" monogram.
 * Zero network cost, pixel-sharp on every retina screen.
 */
export function BuildogramMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="12" fill="#0F172A" />
      <g stroke="#475569" strokeWidth="1.2">
        <line x1="16" y1="8" x2="16" y2="56" />
        <line x1="27" y1="8" x2="27" y2="56" />
        <line x1="38" y1="8" x2="38" y2="56" />
        <line x1="49" y1="8" x2="49" y2="56" />
        <line x1="10" y1="14" x2="54" y2="14" />
        <line x1="10" y1="23" x2="54" y2="23" />
        <line x1="10" y1="32" x2="54" y2="32" />
        <line x1="10" y1="41" x2="54" y2="41" />
        <line x1="10" y1="50" x2="54" y2="50" />
      </g>
      <rect x="17" y="15" width="9" height="7" fill="#F8FAFC" />
      <rect x="28" y="15" width="9" height="7" fill="#F8FAFC" />
      <polygon points="39,15 44,15 48,22 39,22" fill="#FC6E20" />
      <rect x="17" y="24" width="9" height="7" fill="#F8FAFC" />
      <rect x="39" y="24" width="9" height="7" fill="#F8FAFC" />
      <rect x="17" y="33" width="9" height="7" fill="#FC6E20" />
      <rect x="28" y="33" width="9" height="7" fill="#FC6E20" />
      <rect x="39" y="33" width="9" height="7" fill="#F8FAFC" />
      <rect x="17" y="42" width="9" height="7" fill="#F8FAFC" />
      <rect x="39" y="42" width="9" height="7" fill="#F8FAFC" />
      <rect x="17" y="50" width="9" height="4" fill="#FC6E20" />
      <rect x="28" y="50" width="9" height="4" fill="#F8FAFC" />
      <polygon points="39,50 48,50 44,54 39,54" fill="#F8FAFC" />
    </svg>
  );
}
