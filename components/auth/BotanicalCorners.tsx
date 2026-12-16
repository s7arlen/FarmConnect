import React from "react";
import { cn } from "@/lib/utils";

interface BotanicalCornersProps {
  leftClassName?: string;
  rightClassName?: string;
}

/**
 * Delicate emerald botanical corner line-art sprigs used on auth canvases.
 */
export function BotanicalCorners({
  leftClassName,
  rightClassName,
}: BotanicalCornersProps) {
  return (
    <>
      <svg
        viewBox="0 0 120 140"
        fill="none"
        className={cn(
          "pointer-events-none select-none absolute left-0 top-20 w-24 h-28 text-[#1B5E20]/80",
          leftClassName
        )}
        aria-hidden="true"
      >
        <path
          d="M-6 122C22 108 42 82 58 46"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M16 105C4 92 2 76 12 64C24 72 28 90 16 105Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M12 64C14 80 15 92 16 105"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M34 86C52 84 68 72 74 56C56 54 40 66 34 86Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M74 56C58 66 46 76 34 86"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M44 64C34 48 36 32 48 22C56 36 56 52 44 64Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M58 46C72 44 86 34 92 20C76 18 62 30 58 46Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M92 20C78 28 68 37 58 46"
          stroke="currentColor"
          strokeWidth="0.9"
        />
      </svg>

      <svg
        viewBox="0 0 140 150"
        fill="none"
        className={cn(
          "pointer-events-none select-none absolute right-0 top-4 w-28 h-32 text-[#1B5E20]/80",
          rightClassName
        )}
        aria-hidden="true"
      >
        <path
          d="M146 26C116 32 82 52 54 88"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M114 38C104 20 88 12 72 18C80 34 96 42 114 38Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M72 18C88 26 102 33 114 38"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M96 50C114 58 124 74 120 90C104 82 94 66 96 50Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M120 90C110 74 102 62 96 50"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M78 62C66 44 50 38 34 44C42 60 60 68 78 62Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M34 44C50 52 64 58 78 62"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M66 76C82 88 88 106 80 122C66 110 60 92 66 76Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M54 88C40 86 24 92 14 104C28 112 46 106 54 88Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
}
