"use client";

import React, { useState, useRef, useEffect } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { useLanguageStore } from "@/store/languageStore";
import { type Language } from "@/lib/i18n/translations";
import { useMounted } from "@/lib/useMounted";
import { cn } from "@/lib/utils";

interface LanguageOption {
  code: Language;
  shortCode: string;
  label: string;
  nativeLabel: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: "en", shortCode: "EN", label: "English", nativeLabel: "English" },
  { code: "kn", shortCode: "KN", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
  { code: "hi", shortCode: "HI", label: "Hindi", nativeLabel: "हिंदी" },
];

interface LanguageSwitcherProps {
  variant?: "pill" | "navbar" | "dropdown" | "emerald";
  compact?: boolean;
  className?: string;
  scrolled?: boolean;
  isHeroPage?: boolean;
}

export default function LanguageSwitcher({
  variant = "pill",
  compact = false,
  className,
  scrolled = true,
  isHeroPage = false,
}: LanguageSwitcherProps) {
  const mounted = useMounted();
  const { language, setLanguage } = useLanguageStore();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const activeLanguage = mounted ? language : "en";
  const currentLang = LANGUAGES.find((l) => l.code === activeLanguage) || LANGUAGES[0];
  const isLightText = isHeroPage && !scrolled;

  return (
    <div className={cn("relative inline-block text-left", className)} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "inline-flex items-center rounded-full text-xs font-semibold transition-all duration-200 border flex-shrink-0 whitespace-nowrap",
          compact ? "h-8 gap-1 px-2.5" : "gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5",
          variant === "emerald"
            ? "bg-white/15 hover:bg-white/25 text-white border-white/25 backdrop-blur-sm"
            : variant === "navbar" && isLightText
            ? "bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-sm"
            : "bg-white hover:bg-brand-light text-brand-dark border-brand-border shadow-sm hover:border-brand-green/30"
        )}
        aria-label="Select language"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Globe
          className={cn(
            "w-3.5 h-3.5 flex-shrink-0",
            variant === "emerald" || (variant === "navbar" && isLightText)
              ? "text-white"
              : "text-brand-green"
          )}
          aria-hidden="true"
        />
        <span className="tracking-tight">
          {compact ? currentLang.shortCode : currentLang.nativeLabel}
        </span>
        <ChevronDown className="w-3 h-3 opacity-70 flex-shrink-0" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Language options"
          className="absolute right-0 mt-2 w-44 rounded-2xl bg-white border border-brand-border shadow-lg py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
          style={{ transformOrigin: "top right" }}
        >
          <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-muted border-b border-brand-border/60 mb-1">
            Language / ಭಾಷೆ / भाषा
          </div>
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === activeLanguage;
            return (
              <button
                key={lang.code}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  setLanguage(lang.code);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors",
                  isSelected
                    ? "bg-brand-light text-brand-green font-bold"
                    : "text-brand-text hover:bg-zinc-50 font-medium"
                )}
              >
                <div className="flex flex-col">
                  <span className="text-xs">{lang.nativeLabel}</span>
                  <span className="text-[10px] text-brand-muted">{lang.label}</span>
                </div>
                {isSelected && <Check className="w-4 h-4 text-brand-green" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
