import React from "react";

interface EmeraldTopographicBackdropProps {
  /** Unique SVG gradient id prefix when multiple instances mount on the same page */
  idPrefix?: string;
}

/**
 * Reusable #1B5E20 topographic contour lines + delicate outline botanical sprigs
 * used inside redesigned emerald buyer & marketplace headers.
 */
export function EmeraldTopographicBackdrop({
  idPrefix = "fc-emerald",
}: EmeraldTopographicBackdropProps) {
  const gradId = `${idPrefix}-sun-glow`;

  return (
    <svg
      viewBox="0 0 440 180"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="pointer-events-none select-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="68%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1B5E20" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="180" fill="#1B5E20" />
      <rect width="440" height="180" fill={`url(#${gradId})`} />

      {/* Topographic Contours */}
      <g stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.15">
        <path d="M-24 44C32 22 76 62 132 38C184 16 230 52 288 30C342 10 398 38 460 22" />
        <path d="M-28 84C36 60 88 98 148 72C204 48 254 82 314 60C368 40 416 68 468 54" />
        <path d="M-18 126C48 102 104 138 164 114C220 92 272 124 332 104C386 86 428 112 472 98" />
        <path d="M-10 162C58 142 118 174 182 152C242 132 294 160 358 142" />
        <circle cx="52" cy="18" r="38" />
        <circle cx="52" cy="18" r="64" />
        <circle cx="292" cy="128" r="52" />
        <circle cx="292" cy="128" r="82" />
        <circle cx="292" cy="128" r="114" />
      </g>

      {/* Delicate Botanical Sprigs */}
      <g
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M432 118C406 96 376 84 342 74" />
        <path d="M398 96C408 82 404 68 392 64C382 74 386 88 398 96Z" />
        <path d="M372 86C360 72 356 58 366 48C378 54 382 70 372 86Z" />
        <path d="M352 78C340 66 336 54 344 46C354 52 358 64 352 78Z" />
        <path d="M18 148C32 126 52 112 74 102" />
        <path d="M36 128C26 118 28 106 38 102C46 108 46 120 36 128Z" />
      </g>
    </svg>
  );
}
