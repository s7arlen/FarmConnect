"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import InstallButton from "@/components/pwa/InstallButton";

interface MobileHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  fallbackBackHref?: string;
  onMenuClick?: () => void;
  rightAction?: React.ReactNode;
  className?: string;
}

export default function MobileHeader({
  title,
  subtitle,
  showBack = false,
  fallbackBackHref,
  onMenuClick,
  rightAction,
  className,
}: MobileHeaderProps) {
  const router = useRouter();

  function handleBack() {
    if (fallbackBackHref && typeof window !== "undefined" && window.history.length <= 1) {
      router.push(fallbackBackHref);
    } else if (fallbackBackHref) {
      router.back();
    } else {
      router.back();
    }
  }

  return (
    <header
      className={cn(
        "lg:hidden sticky top-0 z-40 flex items-center justify-between px-3 sm:px-4 min-h-[3.5rem] bg-white/95 backdrop-blur-md border-b border-brand-border transition-all gap-2",
        className
      )}
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 py-2">
        {showBack ? (
          <button
            type="button"
            onClick={handleBack}
            className="p-2 -ml-1.5 rounded-full hover:bg-brand-light text-brand-dark transition-colors flex-shrink-0"
            aria-label="Go back"
          >
            <ChevronLeft className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
          </button>
        ) : onMenuClick ? (
          <button
            type="button"
            onClick={onMenuClick}
            className="p-2 -ml-1.5 rounded-lg hover:bg-brand-light text-brand-text transition-colors flex-shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        ) : null}

        <div className="min-w-0 flex-1">
          <p className="text-sm sm:text-base font-bold text-brand-dark tracking-tight truncate leading-tight">
            {title}
          </p>
          {subtitle && (
            <p className="text-[10px] sm:text-[11px] font-medium text-brand-muted truncate leading-tight">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
        <InstallButton variant="compact" iconOnly />
        {rightAction}
      </div>
    </header>
  );
}
