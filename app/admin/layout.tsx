"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  ShoppingBag,
  ClipboardList,
  ShieldCheck,
  AlertCircle,
  Settings,
  LogOut,
  Shield,
} from "lucide-react";
import { cn, findActiveNavHref, getInitials } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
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
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/farmer-verification", label: "Farmer Verification", icon: ShieldCheck },
  { href: "/admin/users", label: "All Users", icon: Users },
  { href: "/admin/farmers", label: "Farmers Directory", icon: UserCheck },
  { href: "/admin/buyers", label: "Buyers Directory", icon: Users },
  { href: "/admin/products", label: "Produce Moderation", icon: ShoppingBag },
  { href: "/admin/orders", label: "All Orders", icon: ClipboardList },
  { href: "/admin/reports", label: "Reports & Disputes", icon: AlertCircle },
  { href: "/admin/settings", label: "System Settings", icon: Settings },
];

const MOBILE_NAV: MobileNavItem[] = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/farmer-verification", label: "Verify", icon: ShieldCheck },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/products", label: "Products", icon: ShoppingBag },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
    SIDEBAR_LINKS.map((l) => l.href)
  );
  const activeLink = SIDEBAR_LINKS.find((l) => l.href === activeHref);
  const headerTitle = activeLink?.label || "Admin Console";

  return (
    <div className="flex h-[100dvh] bg-brand-cream overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-brand-border flex-shrink-0 h-full">
        <div className="p-4 border-b border-brand-border flex items-center justify-between gap-2.5">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" className="rounded-lg" />
            <div className="min-w-0">
              <span className="font-bold text-base text-brand-text block leading-none">FarmConnect</span>
              <span className="inline-flex items-center gap-1 text-[10px] text-brand-error font-bold uppercase tracking-wider mt-0.5">
                <Shield className="w-3 h-3" aria-hidden="true" />
                Admin Console
              </span>
            </div>
          </Link>
          <LanguageSwitcher variant="pill" className="flex-shrink-0" />
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Admin navigation">
          {SIDEBAR_LINKS.map((link) => {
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
                    ? "bg-brand-dark text-white font-semibold"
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
                <p className="text-xs text-brand-muted">Administrator</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-brand-muted hover:bg-red-50 hover:text-brand-error w-full transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <PortalDrawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        title="Admin Menu"
        links={SIDEBAR_LINKS}
        activeHref={activeHref}
        user={activeUser}
        roleLabel="Administrator"
        onLogout={handleLogout}
        accentDark
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        <MobileHeader
          title={headerTitle}
          onMenuClick={() => setSidebarOpen(true)}
          rightAction={
            <div className="flex items-center gap-1.5 sm:gap-2">
              <LanguageSwitcher variant="pill" compact />
              <Link
                href="/admin/settings"
                aria-label="Admin settings"
                className="px-2 py-0.5 rounded bg-brand-error/10 text-brand-error text-[10px] font-bold uppercase tracking-wider"
              >
                Admin
              </Link>
            </div>
          }
        />

        <main className="flex-1 overflow-y-auto bg-brand-cream pb-safe lg:pb-8">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      {/* App-Like Mobile Bottom Navigation Bar */}
      <MobileBottomNav items={MOBILE_NAV} />
    </div>
  );
}
