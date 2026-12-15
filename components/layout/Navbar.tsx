"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ShoppingCart, User, Search, MapPin, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/store/cartStore";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/languageStore";
import { useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import InstallButton from "@/components/pwa/InstallButton";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const mounted = useMounted();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const cartCount = useCartStore((s) => s.getTotalItems());
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const { t } = useLanguageStore();

  const activeUser = mounted ? user : null;
  const activeCartCount = mounted ? cartCount : 0;
  const activeLocation = mounted ? selectedLocation.shortName : "Bantwal";

  const navLinks = [
    { href: "/buyer/explore", label: t("explore") },
    { href: "/farmers", label: t("farmers") },
    { href: "/how-it-works", label: t("howItWorks") },
    { href: "/about", label: t("about") },
  ];

  const dashboardHref =
    activeUser?.role === "FARMER"
      ? "/farmer/dashboard"
      : activeUser?.role === "ADMIN"
      ? "/admin/dashboard"
      : activeUser?.role === "BULK_BUYER"
      ? "/bulk-buyer/dashboard"
      : "/buyer/dashboard";

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/buyer/explore?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/buyer/explore");
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session regardless
    }
    logout();
    setMenuOpen(false);
    toast.success("Signed out successfully");
    router.push("/get-started");
  }

  return (
    <header className="sticky top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-b border-brand-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Location */}
          <div className="flex items-center gap-3 xl:gap-4 flex-shrink-0 min-w-0">
            <Link href={activeUser ? dashboardHref : "/?guest=1"} className="flex items-center gap-2 group flex-shrink-0">
              <BrandLogo size="sm" className="sm:w-9 sm:h-9 group-hover:scale-105 transition-transform" />
              <div className="flex flex-col min-w-0">
                <span className="font-extrabold text-base sm:text-lg text-brand-text tracking-tight leading-none whitespace-nowrap">
                  FarmConnect
                </span>
                <span className="text-[9px] sm:text-[10px] text-brand-green font-semibold tracking-wide uppercase mt-0.5 whitespace-nowrap">
                  Local Farm Market
                </span>
              </div>
            </Link>

            {/* Desktop Location Link */}
            <Link
              href="/farmers"
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-600 hover:text-brand-green hover:bg-brand-light/60 text-xs font-medium transition-colors"
              title="Browse nearby farm clusters"
            >
              <MapPin className="w-3.5 h-3.5 text-brand-green" aria-hidden="true" />
              <span>
                Near: <strong className="text-slate-900 font-semibold">{activeLocation}</strong>
              </span>
            </Link>
          </div>

          {/* Center Search Bar (Desktop) */}
          <form onSubmit={handleSearch} className="hidden lg:flex items-center relative flex-1 max-w-md mx-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={mounted ? t("searchPlaceholder") : "Search fresh vegetables, fruits, grains..."}
              aria-label="Search produce"
              className="w-full h-10 pl-10 pr-4 text-xs xl:text-sm bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-green/25 focus:border-brand-green transition-all text-slate-800 placeholder:text-slate-400"
            />
          </form>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1 flex-shrink-0" aria-label="Primary navigation">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative z-0 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "text-brand-green font-semibold"
                      : "text-brand-muted hover:text-brand-green hover:bg-brand-light/70"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-active"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-brand-light -z-10"
                    />
                  )}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="hidden lg:flex items-center gap-3 flex-shrink-0">
            <InstallButton variant="light" />
            <LanguageSwitcher variant="navbar" scrolled={true} isHeroPage={false} />

            {activeUser ? (
              <>
                {(activeUser.role === "BUYER" || activeUser.role === "BULK_BUYER") && (
                  <Link
                    href="/buyer/cart"
                    aria-label="View shopping cart"
                    className="relative p-2 rounded-lg hover:bg-brand-light transition-colors"
                  >
                    <ShoppingCart className="w-5 h-5 text-brand-text" aria-hidden="true" />
                    {activeCartCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-brand-green text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                        {activeCartCount}
                      </span>
                    )}
                  </Link>
                )}
                <Link href={dashboardHref}>
                  <Button variant="outline" size="sm" className="gap-2">
                    <User className="w-4 h-4" aria-hidden="true" />
                    {t("dashboard")}
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="text-brand-muted hover:text-brand-error"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-brand-text hover:text-brand-green">
                    {t("login")}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-brand-green hover:bg-brand-dark text-white font-semibold">
                    {t("register")}
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu & Language Switcher Button */}
          <div className="flex lg:hidden items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <LanguageSwitcher variant="navbar" scrolled={true} isHeroPage={false} />

            <button
              type="button"
              className="p-1.5 sm:p-2 rounded-lg text-brand-text hover:bg-brand-light flex-shrink-0"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <X className="w-5 h-5 text-brand-text" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5 text-brand-text" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: FARM_EASE }}
            className="lg:hidden bg-white border-b border-brand-border px-4 py-4 space-y-3 overflow-hidden"
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-3 py-2 text-base font-medium text-brand-text hover:text-brand-green hover:bg-brand-light rounded-lg transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-2 border-t border-brand-border space-y-2">
              <InstallButton
                variant="light"
                className="w-full h-10 text-sm"
                onAction={() => setMenuOpen(false)}
              />
              {activeUser ? (
                <>
                  <Link href={dashboardHref} className="block" onClick={() => setMenuOpen(false)}>
                    <Button className="w-full justify-center">{t("dashboard")}</Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLogout}
                    className="w-full justify-center text-brand-error"
                  >
                    {t("logout")}
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login" className="block" onClick={() => setMenuOpen(false)}>
                    <Button variant="outline" className="w-full justify-center">
                      {t("login")}
                    </Button>
                  </Link>
                  <Link href="/register" className="block" onClick={() => setMenuOpen(false)}>
                    <Button className="w-full justify-center">{t("register")}</Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
