import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface TopographicEmeraldHeaderProps {
  title: string;
  backHref: string;
  backLabel?: string;
  subtitleNode?: React.ReactNode;
  centered?: boolean;
  className?: string;
}

/**
 * Shared deep-emerald (#1B5E20) topographic contour & botanical header used across
 * My Cart and Express Checkout.
 */
export default function TopographicEmeraldHeader({
  title,
  backHref,
  backLabel = "Go back",
  subtitleNode,
  centered = false,
  className,
}: TopographicEmeraldHeaderProps) {
  return (
    <header
      className={cn(
        "relative w-full bg-[#1B5E20] text-white overflow-hidden px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-4 shadow-sm",
        className
      )}
    >
      {/* Topographic Contours, Faint Rising Sun & Outline Botanical Leaves */}
      <svg
        viewBox="0 0 440 120"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="pointer-events-none select-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="cart-sun-glow" cx="64%" cy="75%" r="55%">
            <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#1B5E20" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="440" height="120" fill="#1B5E20" />
        <rect width="440" height="120" fill="url(#cart-sun-glow)" />

        {/* Subtle Topographic Curves */}
        <g stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.1">
          <path d="M-20 35C32 18 74 52 126 32C176 14 218 42 268 24" />
          <path d="M-24 64C34 44 82 78 138 56C188 38 232 62 282 46" />
          <path d="M-16 94C44 74 96 102 152 82C204 64 252 84 304 70" />
          <circle cx="48" cy="14" r="34" />
          <circle cx="48" cy="14" r="56" />
          <circle cx="286" cy="108" r="46" />
          <circle cx="286" cy="108" r="70" />
          <circle cx="286" cy="108" r="96" />
        </g>

        {/* Botanical Outline Sprigs */}
        <g
          stroke="#FFFFFF"
          strokeOpacity="0.26"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M88 118C94 98 106 84 120 74" />
          <path d="M98 102C88 94 88 84 96 78C104 82 106 94 98 102Z" />
          <path d="M108 90C118 90 126 84 128 74C118 72 110 80 108 90Z" />
          <path d="M430 98C406 82 380 72 348 64" />
          <path d="M396 80C406 68 402 54 390 50C382 60 384 72 396 80Z" />
          <path d="M372 72C362 60 358 48 366 38C376 44 380 58 372 72Z" />
        </g>
      </svg>

      {/* Header Content */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        {centered ? (
          <>
            <Link
              href={backHref}
              aria-label={backLabel}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </Link>

            <h1 className="text-[19px] sm:text-xl font-bold tracking-tight text-white text-center truncate">
              {title}
            </h1>
          </>
        ) : (
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <Link
              href={backHref}
              aria-label={backLabel}
              className="mt-0.5 w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-[19px] sm:text-xl font-bold tracking-tight text-white leading-tight truncate">
                {title}
              </h1>
              {subtitleNode && <div className="mt-1.5">{subtitleNode}</div>}
            </div>
          </div>
        )}

        {/* Crisp White Circular Leaf-Pin Logo Badge */}
        <Link
          href="/?guest=1"
          aria-label="FarmConnect Home"
          className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center p-1 overflow-hidden flex-shrink-0 hover:scale-105 transition-transform"
        >
          <Image
            src="/icons/leaf-pin-white.png"
            alt="FarmConnect"
            width={36}
            height={36}
            priority
            className="w-full h-full object-contain"
          />
        </Link>
      </div>
    </header>
  );
}
