import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  xs: "w-7 h-7 rounded-lg",
  sm: "w-8 h-8 rounded-xl",
  md: "w-9 h-9 rounded-xl",
  lg: "w-10 h-10 rounded-xl",
  xl: "w-11 h-11 rounded-2xl",
  "2xl": "w-16 h-16 rounded-2xl",
} as const;

const SIZE_PX: Record<keyof typeof SIZE_CLASSES, number> = {
  xs: 28,
  sm: 32,
  md: 36,
  lg: 40,
  xl: 44,
  "2xl": 64,
};

export interface BrandLogoProps {
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  alt?: string;
}

/**
 * Official FarmConnect brand mark rendered from the PWA app icon.
 */
export function BrandLogo({
  size = "sm",
  className,
  alt = "",
}: BrandLogoProps) {
  const px = SIZE_PX[size];

  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden bg-[#13331E] ring-1 ring-white/20 shadow-sm flex-shrink-0",
        SIZE_CLASSES[size],
        className
      )}
    >
      <Image
        src="/icons/brand-logo.png"
        alt={alt}
        width={px}
        height={px}
        className="w-full h-full object-cover"
        priority
      />
    </span>
  );
}
