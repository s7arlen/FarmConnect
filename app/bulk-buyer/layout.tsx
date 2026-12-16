"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Plus,
  TrendingUp,
  ClipboardList,
  User,
  LogOut,
  Users,
} from "lucide-react";
import { cn, findActiveNavHref, getInitials } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useTranslation } from "@/store/languageStore";
import { useMounted } from "@/lib/useMounted";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import MobileBottomNav, { type MobileNavItem } from "@/components/app/MobileBottomNav";
import MobileHeader from "@/components/app/MobileHeader";
import PortalDrawer from "@/components/app/PortalDrawer";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { PageTransition } from "@/components/motion/MotionPrimitives";

const SIDEBAR_LINKS = [
  { href: "/bulk-buyer/dashboard", labelKey: "dashboard" as const, icon: LayoutDashboard },
  { href: "/bulk-buyer/requirements", labelKey: "requirements" as const, icon: FileText },
  { href: "/bulk-buyer/requirements/create", labelKey: "newRequirement" as const, icon: Plus },
  { href: "/bulk-buyer/matches", labelKey: "findFarmersMatches" as const, icon: TrendingUp },
  { href: "/bulk-buyer/orders", labelKey: "bulkOrders" as const, icon: ClipboardList },
  { href: "/bulk-buyer/profile", labelKey: "companyProfile" as const, icon: User },
];

const MOBILE_NAV_CONFIG = [
  { href: "/bulk-buyer/dashboard", labelKey: "home" as const, icon: LayoutDashboard, exact: true },
  { href: "/bulk-buyer/matches", labelKey: "matches" as const, icon: Users },
  { href: "/bulk-buyer/requirements", labelKey: "requirements" as const, icon: FileText },
  { href: "/bulk-buyer/orders", labelKey: "orders" as const, icon: ClipboardList },
  { href: "/bulk-buyer/profile", labelKey: "profile" as const, icon: User },
];

export default function BulkBuyerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const translatedSidebarLinks = SIDEBAR_LINKS.map((l) => ({
    href: l.href,
    label: t(l.labelKey),
    icon: l.icon,
  }));
  const mobileNavItems: MobileNavItem[] = MOBILE_NAV_CONFIG.map((m) => ({
    href: m.href,
    label: t(m.labelKey),
    icon: m.icon,
    exact: m.exact,
  }));

  const activeUser = mounted ? user : null;

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session state even if network request fails
    }
    logout();
    toast.success("Signed out");
    router.push("/get-started");
  }

  const activeHref = findActiveNavHref(
    pathname,
    translatedSidebarLinks.map((l) => l.href)
  );
  const activeLink = translatedSidebarLinks.find((l) => l.href === activeHref);
  const headerTitle = activeLink?.label || t("bulkBuyerPortal");

  return (
    <div className="flex h-[100dvh] bg-brand-cream overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-brand-border flex-shrink-0 h-full">
        <div className="p-4 border-b border-brand-border flex items-center justify-between gap-2.5">
          <Link href="/bulk-buyer/dashboard" className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" className="rounded-lg" />
            <div className="min-w-0">
              <span className="font-bold text-base text-brand-text block leading-none">FarmConnect</span>
              <span className="text-[10px] text-brand-green font-semibold tracking-wide uppercase whitespace-nowrap block mt-0.5">
                {t("bulkBuyerPortal")}
              </span>
            </div>
          </Link>
          <LanguageSwitcher variant="pill" className="flex-shrink-0" />
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Bulk buyer navigation">
          {translatedSidebarLinks.map((link) => {
            const Icon = link.icon;
            const active = activeHref === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-light text-brand-green font-semibold"
                    : "text-brand-muted hover:bg-brand-light/60 hover:text-brand-text"
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-brand-border">
          {activeUser ? (
            <>
              <div className="flex items-center gap-3 px-3 py-2 mb-1">
                <Avatar className="w-8 h-8">
                  {activeUser.avatar && <AvatarImage src={activeUser.avatar} alt={activeUser.name} />}
                  <AvatarFallback className="bg-brand-light text-brand-green font-semibold">
                    {getInitials(activeUser.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-brand-text truncate">{activeUser.name}</p>
                  <p className="text-xs text-brand-muted">{t("roleBulkBuyer")}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-brand-muted hover:bg-red-50 hover:text-brand-error w-full transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                {t("logout")}
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium bg-brand-green text-white hover:bg-brand-dark w-full transition-colors"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              {t("signIn")}
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      <PortalDrawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        title={t("bulkBuyerMenu")}
        links={translatedSidebarLinks}
        activeHref={activeHref}
        user={activeUser}
        roleLabel={t("roleBulkBuyer")}
        onLogout={handleLogout}
        showSignInWhenLoggedOut
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        <MobileHeader
          title={headerTitle}
          onMenuClick={() => setSidebarOpen(true)}
          rightAction={
            <div className="flex items-center gap-1.5">
              <LanguageSwitcher variant="pill" compact />
              <Link
                href="/bulk-buyer/requirements/create"
                className="p-1.5 px-2.5 rounded-lg bg-brand-light text-brand-green font-semibold text-xs flex items-center gap-1 hover:bg-brand-light/80 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t("postLabel")}</span>
              </Link>
            </div>
          }
        />

        <main className="flex-1 overflow-y-auto bg-brand-cream pb-safe lg:pb-8">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      {/* App-Like Mobile Bottom Navigation Bar */}
      <MobileBottomNav items={mobileNavItems} />
    </div>
  );
}
