import React from "react";

/**
 * Official Buildogram blueprint "B" square mark (matches https://www.buildogram.in).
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

/**
 * Official Buildogram Store horizontal logo lockup (user-provided master artwork).
 */
export function BuildogramLogo({
  className = "h-7 sm:h-8 w-auto",
}: {
  className?: string;
}) {
  return (
    <img
      src="/brand/buildogram-store-logo.png"
      alt="BUILDOGRAM STORE"
      width={1294}
      height={264}
      className={`object-contain shrink-0 select-none ${className}`}
    />
  );
}
