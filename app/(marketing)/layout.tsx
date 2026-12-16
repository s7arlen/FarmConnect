"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HomeMobileHeader from "@/components/home/HomeMobileHeader";
import MobileBottomNav, { type MobileNavItem } from "@/components/app/MobileBottomNav";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { useTranslation } from "@/store/languageStore";
import { useMounted } from "@/lib/useMounted";
import { cn } from "@/lib/utils";
import { Home, Search, ShoppingCart, ClipboardList, User, LayoutDashboard } from "lucide-react";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const cartCount = useCartStore((s) => s.getTotalItems());
  const { t } = useTranslation();

  const activeUser = mounted ? user : null;
  const activeCartCount = mounted ? cartCount : 0;
  const isHomePage = pathname === "/";

  const isBuyerOrGuest =
    !activeUser || activeUser.role === "BUYER" || activeUser.role === "BULK_BUYER";

  const dashboardHref =
    activeUser?.role === "FARMER"
      ? "/farmer/dashboard"
      : activeUser?.role === "ADMIN"
      ? "/admin/dashboard"
      : activeUser?.role === "BULK_BUYER"
      ? "/bulk-buyer/dashboard"
      : "/buyer/profile";

  const mobileNavItems: MobileNavItem[] = isBuyerOrGuest
    ? [
        { href: "/", label: t("home"), icon: Home, exact: true },
        { href: "/buyer/explore", label: t("explore"), icon: Search },
        { href: "/buyer/cart", label: t("cart"), icon: ShoppingCart, badge: activeCartCount, showZeroBadge: true },
        {
          href: activeUser ? "/buyer/orders" : "/login?from=%2Fbuyer%2Forders",
          label: t("orders"),
          icon: ClipboardList,
        },
        {
          href: activeUser ? dashboardHref : "/login",
          label: activeUser ? t("profile") : t("signIn"),
          icon: User,
        },
      ]
    : [
        { href: "/", label: t("home"), icon: Home, exact: true },
        { href: "/buyer/explore", label: t("explore"), icon: Search },
        { href: "/farmers", label: t("farmers"), icon: User },
        { href: dashboardHref, label: t("dashboard"), icon: LayoutDashboard },
      ];

  return (
    <div className={cn("min-h-screen flex flex-col", isHomePage ? "bg-[#FAF8F3]" : "bg-brand-cream")}>
      {/* Mobile App Header (< 1024px) — hidden on / where ShopFirstHeader renders */}
      {!isHomePage && (
        <div className="lg:hidden">
          <HomeMobileHeader />
        </div>
      )}

      {/* Desktop Top Navbar (>= 1024px) — / renders the single-row storefront sticky bar inside ShopFirstMarketplaceHome */}
      {!isHomePage && (
        <div className="hidden lg:block">
          <Navbar />
        </div>
      )}

      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>

      <div className="pb-safe lg:pb-0 lg:bg-brand-dark">
        <Footer />
      </div>

      {/* Mobile App-Like Fixed Bottom Navigation Bar (< 1024px) */}
      <MobileBottomNav items={mobileNavItems} />
    </div>
  );
}
