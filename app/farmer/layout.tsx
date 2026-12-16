"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Plus,
  PlusCircle,
  ClipboardList,
  BarChart3,
  Home as HomeIcon,
  Settings,
  LogOut,
  Layers,
  Inbox,
  Sprout,
  Wallet,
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
  { href: "/farmer/dashboard", labelKey: "dashboard" as const, icon: LayoutDashboard },
  { href: "/farmer/products", labelKey: "myProducts" as const, icon: Package },
  { href: "/farmer/stock", labelKey: "stockManagement" as const, icon: Layers },
  { href: "/farmer/products/add", labelKey: "addProduct" as const, icon: Plus },
  { href: "/farmer/orders", labelKey: "orders" as const, icon: ClipboardList },
  { href: "/farmer/bulk-requests", labelKey: "bulkRequests" as const, icon: Inbox },
  { href: "/farmer/analytics", labelKey: "analytics" as const, icon: BarChart3 },
  { href: "/farmer/farm", labelKey: "farmProfile" as const, icon: HomeIcon },
  { href: "/farmer/settings", labelKey: "settings" as const, icon: Settings },
];

const MOBILE_NAV_CONFIG = [
  { href: "/farmer/dashboard", labelKey: "dashboard" as const, icon: LayoutDashboard, exact: true },
  { href: "/farmer/products", labelKey: "harvest" as const, icon: Sprout },
  { href: "/farmer/products/add", labelKey: "listShort" as const, icon: PlusCircle },
  { href: "/farmer/orders", labelKey: "orders" as const, icon: ClipboardList },
  { href: "/farmer/analytics", labelKey: "payouts" as const, icon: Wallet },
];

export default function FarmerLayout({ children }: { children: React.ReactNode }) {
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
  const isFarmerDashboard = pathname === "/farmer/dashboard";
  const isAddHarvestPage = pathname === "/farmer/products/add";
  const isShopFirstFarmer = isFarmerDashboard || isAddHarvestPage;

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session state even if network request fails
    }
    logout();
    toast.success("Signed out successfully");
    router.push("/get-started");
  }

  const activeHref = findActiveNavHref(
    pathname,
    translatedSidebarLinks.map((l) => l.href)
  );
  const currentLink = translatedSidebarLinks.find((l) => l.href === activeHref);
  const headerTitle = currentLink ? currentLink.label : t("farmerPortal");

  return (
    <div className="flex h-[100dvh] bg-brand-cream overflow-hidden">
      {/* Desktop Sidebar (>= 1024px) */}
      <aside className="w-72 bg-white border-r border-brand-border flex-col flex-shrink-0 hidden lg:flex">
        {/* Brand Header */}
        <div className="p-4 border-b border-brand-border flex items-center justify-between gap-2.5">
          <Link href="/farmer/dashboard" className="flex items-center gap-2.5 flex-shrink-0 min-w-0">
            <BrandLogo size="sm" className="rounded-lg" />
            <div className="min-w-0">
              <span className="font-bold text-base text-brand-text block leading-none">FarmConnect</span>
              <span className="text-[10px] text-brand-green font-semibold tracking-wide uppercase whitespace-nowrap block mt-0.5">
                {t("farmerPortal")}
              </span>
            </div>
          </Link>
          <LanguageSwitcher variant="pill" className="flex-shrink-0" />
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Farmer navigation">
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

        {/* User Card & Logout */}
        <div className="p-3 border-t border-brand-border">
          {activeUser && (
            <div className="flex items-center gap-3 px-3 py-2 mb-1">
              <Avatar className="w-8 h-8">
                {activeUser.avatar && <AvatarImage src={activeUser.avatar} alt={activeUser.name} />}
                <AvatarFallback className="bg-brand-light text-brand-green font-semibold">
                  {getInitials(activeUser.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-brand-text truncate">{activeUser.name}</p>
                <p className="text-xs text-brand-muted">{t("roleFarmer")}</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-brand-muted hover:bg-red-50 hover:text-brand-error w-full transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            {t("logout")}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      <PortalDrawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        title={t("farmerMenu")}
        links={translatedSidebarLinks}
        activeHref={activeHref}
        user={activeUser}
        roleLabel={t("roleFarmer")}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        {!isShopFirstFarmer && (
          <MobileHeader
            title={headerTitle}
            onMenuClick={() => setSidebarOpen(true)}
            rightAction={
              <div className="flex items-center gap-1.5 sm:gap-2">
                <LanguageSwitcher variant="pill" compact />
                <Link
                  href="/farmer/farm"
                  aria-label="View farm profile"
                  className="w-8 h-8 rounded-full bg-brand-light border border-brand-border flex items-center justify-center text-xs font-bold text-brand-green"
                >
                  {activeUser ? getInitials(activeUser.name) : "F"}
                </Link>
              </div>
            }
          />
        )}

        <main
          className={cn(
            "flex-1 overflow-y-auto",
            isShopFirstFarmer ? "bg-[#F8FAF8]" : "bg-brand-cream",
            isAddHarvestPage ? "pb-0 lg:pb-8" : "pb-safe lg:pb-8"
          )}
        >
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      {/* Persistent App Bottom Nav for Mobile Screens */}
      {!isAddHarvestPage && <MobileBottomNav items={mobileNavItems} />}
    </div>
  );
}
