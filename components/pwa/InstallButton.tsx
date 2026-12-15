"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Share, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/useMounted";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface InstallButtonProps {
  variant?: "light" | "dark" | "compact";
  iconOnly?: boolean;
  label?: string;
  className?: string;
  onAction?: () => void;
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function isIosSafariBrowser(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);
  const isOtherIosBrowser = /crios|fxios|edgios|opios/i.test(ua);
  return isIos && !isOtherIosBrowser;
}

export default function InstallButton({
  variant = "light",
  iconOnly = false,
  label,
  className,
  onAction,
}: InstallButtonProps) {
  const mounted = useMounted();
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showHelpPopover, setShowHelpPopover] = useState(false);
  const [popoverLeftOffset, setPopoverLeftOffset] = useState<number | null>(
    null
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isStandaloneMode()) {
      setIsInstalled(true);
      return;
    }

    setIsIosSafari(isIosSafariBrowser());

    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
        setShowHelpPopover(false);
      }
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setShowHelpPopover(false);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowHelpPopover(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    mediaQuery.addEventListener?.("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery.removeEventListener?.("change", handleDisplayModeChange);
    };
  }, []);

  useEffect(() => {
    if (!showHelpPopover) return;

    const updatePosition = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const popoverWidth = Math.min(272, window.innerWidth - 24);
      const clampedScreenLeft = Math.max(
        12,
        Math.min(
          rect.right - popoverWidth,
          window.innerWidth - popoverWidth - 12
        )
      );
      setPopoverLeftOffset(clampedScreenLeft - rect.left);
    };

    updatePosition();

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowHelpPopover(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowHelpPopover(false);
      }
    };

    window.addEventListener("resize", updatePosition);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showHelpPopover]);

  if (!mounted || isInstalled) {
    return null;
  }

  async function handleClick() {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setDeferredPrompt(null);
        }
      } catch {
        // Ignore prompt dismissal or browser cancellation errors
      }
      onAction?.();
      return;
    }

    setShowHelpPopover((prev) => !prev);
  }

  const buttonText =
    label ?? (variant === "light" ? "Install App" : "Install");

  return (
    <div ref={containerRef} className="relative inline-flex flex-shrink-0">
      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        onClick={handleClick}
        aria-label="Install FarmConnect app"
        title="Install FarmConnect app"
        aria-expanded={!deferredPrompt ? showHelpPopover : undefined}
        aria-controls={!deferredPrompt ? popoverId : undefined}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 font-semibold transition-colors whitespace-nowrap flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[#16a34a]/50",
          iconOnly
            ? variant === "dark"
              ? "w-8 h-8 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white border border-white/20 shadow-sm"
              : "w-8 h-8 rounded-full bg-[#13331E] hover:bg-[#16a34a] text-white shadow-sm"
            : cn(
                variant === "light" &&
                  "h-9 px-3 rounded-lg bg-[#13331E] hover:bg-[#16a34a] text-white text-xs shadow-sm",
                variant === "dark" &&
                  "px-2 py-1 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] border border-white/15 shadow-sm",
                variant === "compact" &&
                  "px-2.5 py-1 rounded-full bg-[#13331E] hover:bg-[#16a34a] text-white text-[11px] shadow-sm"
              ),
          className
        )}
      >
        <Download
          className={cn("flex-shrink-0", iconOnly ? "w-4 h-4" : "w-3.5 h-3.5")}
          aria-hidden="true"
        />
        {!iconOnly && <span>{buttonText}</span>}
      </motion.button>

      <AnimatePresence>
        {!deferredPrompt && showHelpPopover && (
          <motion.div
            id={popoverId}
            role="dialog"
            aria-label="Install FarmConnect instructions"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: FARM_EASE }}
            className="absolute top-full mt-2 w-[272px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#13331E] text-white border border-[#16a34a]/50 shadow-2xl p-3.5 z-50"
            style={{
              left:
                popoverLeftOffset !== null ? `${popoverLeftOffset}px` : undefined,
              right: popoverLeftOffset === null ? 0 : undefined,
            }}
          >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#16a34a]/20 border border-[#16a34a]/40 flex items-center justify-center flex-shrink-0">
                {isIosSafari ? (
                  <Share
                    className="w-3.5 h-3.5 text-[#4ade80]"
                    aria-hidden="true"
                  />
                ) : (
                  <Smartphone
                    className="w-3.5 h-3.5 text-[#4ade80]"
                    aria-hidden="true"
                  />
                )}
              </div>
              <p className="text-xs font-bold text-white leading-tight">
                Install FarmConnect
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHelpPopover(false)}
              aria-label="Close install instructions"
              className="p-1 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {isIosSafari ? (
            <p className="mt-2 text-xs text-white/90 leading-relaxed">
              Tap <strong className="text-[#4ade80]">Share</strong> &rarr;{" "}
              <strong className="text-white">Add to Home Screen</strong>
            </p>
          ) : (
            <p className="mt-2 text-xs text-white/90 leading-relaxed">
              Use your browser&apos;s address bar{" "}
              <strong className="text-[#4ade80]">Install</strong> icon or open
              browser menu &rarr;{" "}
              <strong className="text-white">Install FarmConnect</strong>.
            </p>
          )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
