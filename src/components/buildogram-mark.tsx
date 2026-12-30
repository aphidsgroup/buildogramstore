import React from "react";

/**
 * Official Buildogram blueprint "B" mark sourced directly from https://www.buildogram.in.
 * Crisp on both light headers and dark footer / admin surfaces.
 */
export function BuildogramMark({ size = 32 }: { size?: number }) {
  return (
    <img
      src="/icons/icon-192.png"
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0 rounded-lg bg-white object-contain"
    />
  );
}
