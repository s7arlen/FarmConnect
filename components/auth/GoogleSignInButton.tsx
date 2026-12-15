"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/user";

interface GoogleSignInButtonProps {
  role?: UserRole;
  returnTo?: string;
  label?: string;
  className?: string;
}

export function GoogleSignInButton({
  role = "BUYER",
  returnTo,
  label,
  className = "",
}: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (role) params.set("role", role);
    if (returnTo) params.set("returnTo", returnTo);

    const targetUrl = `/api/auth/google${params.toString() ? `?${params.toString()}` : ""}`;
    window.location.href = targetUrl;
  };

  const displayText =
    label ||
    (role === "FARMER"
      ? "Continue as Farmer with Google"
      : role === "BULK_BUYER"
      ? "Continue as Bulk Buyer with Google"
      : "Continue with Google");

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-label={displayText}
      className={cn(
        "relative w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 text-sm font-medium hover:bg-stone-50 dark:hover:bg-stone-800 hover:border-stone-300 dark:hover:border-stone-700 transition-all duration-150 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed",
        className
      )}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-stone-500" />
      ) : (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
          />
        </svg>
      )}
      <span>{loading ? "Connecting to Google..." : displayText}</span>
    </button>
  );
}
