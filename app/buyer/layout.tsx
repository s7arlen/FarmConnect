"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  Users,
  ShoppingCart,
  ClipboardList,
  Heart,
  Boxes,
  Settings,
  LogOut,
  Home,
  User,
} from "lucide-react";
import { cn, findActiveNavHref, getInitials } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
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
  { href: "/buyer/dashboard", labelKey: "dashboard" as const, icon: LayoutDashboard },
  { href: "/buyer/explore", labelKey: "exploreProduce" as const, icon: Search },
  { href: "/buyer/farmers", labelKey: "nearbyFarmersNav" as const, icon: Users },
  { href: "/buyer/orders", labelKey: "myOrders" as const, icon: ClipboardList },
  { href: "/buyer/wishlist", labelKey: "wishlist" as const, icon: Heart },
  { href: "/buyer/bulk", labelKey: "bulkBuying" as const, icon: Boxes },
  { href: "/buyer/profile", labelKey: "profile" as const, icon: User },
  { href: "/buyer/settings", labelKey: "settings" as const, icon: Settings },
];

export default function BuyerLayout({ children }: { children: React.ReactNode }) {
  const rawPathname = usePathname();
  const pathname = rawPathname === "/explore" ? "/buyer/explore" : rawPathname;
  const router = useRouter();
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const cartCount = useCartStore((s) => s.getTotalItems());
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const translatedSidebarLinks = SIDEBAR_LINKS.map((l) => ({
    href: l.href,
    label: t(l.labelKey),
    icon: l.icon,
  }));

  const activeUser = mounted ? user : null;
  const activeCartCount = mounted ? cartCount : 0;
  const isCartPage = pathname === "/buyer/cart";
  const isCheckoutPage = pathname === "/buyer/checkout";
  const isOrderTrackingPage =
    pathname.startsWith("/buyer/orders/") && pathname !== "/buyer/orders";
  const isRedesignedBuyerScreen =
    pathname === "/buyer/dashboard" ||
    pathname === "/buyer/explore" ||
    pathname === "/buyer/profile";
  const isDesktopDashboard = pathname === "/buyer/dashboard";
  const isShopFirstFlow =
    isCartPage || isCheckoutPage || isOrderTrackingPage || isRedesignedBuyerScreen;
  const hideMobileBottomNav = isCheckoutPage || isOrderTrackingPage;

  useEffect(() => {
    const handleOpenMenu = () => setSidebarOpen(true);
    window.addEventListener("farmconnect:open-buyer-menu", handleOpenMenu);
    return () => window.removeEventListener("farmconnect:open-buyer-menu", handleOpenMenu);
  }, []);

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

  const mobileNavItems: MobileNavItem[] = [
    { href: activeUser ? "/buyer/dashboard" : "/?guest=1", label: t("home"), icon: Home, exact: true },
    { href: "/buyer/explore", label: t("explore"), icon: Search },
    {
      href: "/buyer/cart",
      label: t("cart"),
      icon: ShoppingCart,
      badge: activeCartCount,
      badgeClassName: isCartPage ? "bg-[#F59E0B] text-white" : undefined,
      showZeroBadge: isCartPage,
    },
    {
      href: activeUser ? "/buyer/orders" : "/login?from=%2Fbuyer%2Forders",
      label: t("orders"),
      icon: ClipboardList,
    },
    {
      href: activeUser
        ? activeUser.role === "FARMER"
          ? "/farmer/dashboard"
          : activeUser.role === "ADMIN"
          ? "/admin/dashboard"
          : activeUser.role === "BULK_BUYER"
          ? "/bulk-buyer/dashboard"
          : "/buyer/profile"
        : "/login",
      label: activeUser ? t("profile") : t("signIn"),
      icon: User,
    },
  ];

  const activeHref = findActiveNavHref(
    pathname,
    translatedSidebarLinks.map((l) => l.href)
  );
  const currentLink = translatedSidebarLinks.find((l) => l.href === activeHref);
  const extraPageTitles: Record<string, string> = {
    "/buyer/cart": t("myCart"),
    "/buyer/checkout": t("checkout"),
  };
  const headerTitle =
    currentLink?.label ||
    extraPageTitles[pathname] ||
    (pathname.startsWith("/buyer/products/") ? "Product Details" : "FarmConnect");

  const brandHref = activeUser ? "/buyer/dashboard" : "/?guest=1";

  return (
    <div className="flex h-[100dvh] bg-brand-cream overflow-hidden">
      {/* Desktop Sidebar (>= 1024px) — /buyer/dashboard renders its dedicated desktop workspace header + sidebar */}
      <aside
        className={cn(
          "w-72 bg-white border-r border-brand-border flex-col flex-shrink-0 hidden",
          !isDesktopDashboard && "lg:flex"
        )}
      >
        <div className="p-4 border-b border-brand-border flex items-center justify-between gap-2.5">
          <Link href={brandHref} className="flex items-center gap-2.5 flex-shrink-0 min-w-0">
            <BrandLogo size="sm" className="rounded-lg" />
            <div className="min-w-0">
              <span className="font-bold text-base text-brand-text block leading-none">FarmConnect</span>
              <span className="text-[10px] text-brand-green font-semibold tracking-wide uppercase whitespace-nowrap block mt-0.5">
                {t("directMarketplace")}
              </span>
            </div>
          </Link>
          <LanguageSwitcher variant="pill" className="flex-shrink-0" />
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Buyer navigation">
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

        {/* Cart Quick Access in Sidebar */}
        <div className="px-3 py-2">
          <Link
            href="/buyer/cart"
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-brand-light text-brand-green text-sm font-semibold hover:bg-brand-light/80 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              {t("myCart")}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-brand-green text-white text-xs font-bold">
              {activeCartCount}
            </span>
          </Link>
        </div>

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
                  <p className="text-xs text-brand-muted capitalize">
                    {activeUser.role.toLowerCase().replace("_", " ")}
                  </p>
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

      {/* Mobile Drawer Overlay (< 1024px) */}
      <PortalDrawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        title={t("buyerMenu")}
        links={translatedSidebarLinks}
        activeHref={activeHref}
        user={activeUser}
        onLogout={handleLogout}
        showSignInWhenLoggedOut
        extraContent={
          <div className="px-3 py-2 border-t border-brand-border">
            <Link
              href="/buyer/cart"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-brand-light text-brand-green text-sm font-semibold"
            >
              <span className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                {t("myCart")}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-brand-green text-white text-xs font-bold">
                {activeCartCount}
              </span>
            </Link>
          </div>
        }
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        {!isShopFirstFlow && (
          <MobileHeader
            title={headerTitle}
            onMenuClick={() => setSidebarOpen(true)}
            rightAction={
              <div className="flex items-center gap-1.5 sm:gap-2">
                <LanguageSwitcher variant="pill" compact />
                <Link
                  href="/buyer/cart"
                  className="relative p-2 rounded-full hover:bg-brand-light text-brand-dark transition-colors"
                  aria-label="View shopping cart"
                >
                  <ShoppingCart className="w-5 h-5" aria-hidden="true" />
                  {activeCartCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] bg-brand-green text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5 ring-2 ring-white">
                      {activeCartCount}
                    </span>
                  )}
                </Link>
              </div>
            }
          />
        )}

        <main
          className={cn(
            "flex-1 overflow-y-auto",
            isShopFirstFlow ? "bg-[#F8FAF8]" : "bg-brand-cream",
            hideMobileBottomNav ? "pb-0 lg:pb-8" : "pb-safe lg:pb-8"
          )}
        >
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      {/* App-Like Mobile Bottom Navigation Bar (< 1024px) */}
      {!hideMobileBottomNav && <MobileBottomNav items={mobileNavItems} />}
    </div>
  );
}
