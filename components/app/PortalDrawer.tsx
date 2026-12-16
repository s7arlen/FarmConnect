"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { LogOut, User, X, type LucideIcon } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useTranslation } from "@/store/languageStore";

export interface PortalNavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface PortalDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  links: PortalNavLink[];
  activeHref?: string;
  user: { name: string; role: string; avatar?: string } | null;
  roleLabel?: string;
  onLogout: () => void;
  showSignInWhenLoggedOut?: boolean;
  accentDark?: boolean;
  extraContent?: React.ReactNode;
}

/**
 * Accessible mobile navigation drawer shared across portal layouts.
 */
export default function PortalDrawer({
  open,
  onClose,
  title,
  links,
  activeHref,
  user,
  roleLabel,
  onLogout,
  showSignInWhenLoggedOut = false,
  accentDark = false,
  extraContent,
}: PortalDrawerProps) {
  const { t } = useTranslation();
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="absolute left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white flex flex-col shadow-2xl animate-in slide-in-from-left duration-200 motion-reduce:animate-none">
        <div className="flex items-center justify-between p-4 border-b border-brand-border gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo size="xs" />
            <span className="font-bold text-brand-text truncate">{title}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <LanguageSwitcher variant="pill" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="p-2 rounded-lg hover:bg-brand-light text-brand-muted"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label={title}>
          {links.map((link) => {
            const Icon = link.icon;
            const active = activeHref === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? accentDark
                      ? "bg-brand-dark text-white font-semibold"
                      : "bg-brand-light text-brand-green font-semibold"
                    : "text-brand-muted hover:bg-brand-light/60 hover:text-brand-text"
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {extraContent}

        <div className="p-3 border-t border-brand-border">
          {user ? (
            <>
              <div className="flex items-center gap-3 px-3 py-2 mb-1">
                <Avatar className="w-8 h-8">
                  {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                  <AvatarFallback className="bg-brand-light text-brand-green font-semibold">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-brand-text truncate">{user.name}</p>
                  <p className="text-xs text-brand-muted capitalize">
                    {roleLabel || user.role.toLowerCase().replace("_", " ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-brand-muted hover:bg-red-50 hover:text-brand-error w-full transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                {t("logout")}
              </button>
            </>
          ) : showSignInWhenLoggedOut ? (
            <Link
              href="/login"
              onClick={onClose}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium bg-brand-green text-white hover:bg-brand-dark w-full transition-colors"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              {t("signIn")}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-brand-muted hover:bg-red-50 hover:text-brand-error w-full transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              {t("logout")}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
