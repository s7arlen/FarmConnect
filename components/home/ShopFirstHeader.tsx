"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/lib/useMounted";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import InstallButton from "@/components/pwa/InstallButton";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useTranslation } from "@/store/languageStore";
import { getInitials } from "@/lib/utils";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
}

const GUEST_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "guest-1",
    title: "Morning Harvest Live",
    message: "Vine-ripened tomatoes and fresh greens added by local farmers.",
    read: false,
  },
  {
    id: "guest-2",
    title: "Direct Farm Pickup",
    message: "Zero middlemen fees on direct pickup & local delivery orders.",
    read: false,
  },
];

interface ShopFirstHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export default function ShopFirstHeader({
  searchQuery,
  onSearchChange,
}: ShopFirstHeaderProps) {
  const router = useRouter();
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();

  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(GUEST_NOTIFICATIONS);
  const [readIds, setReadIds] = useState<string[]>([]);

  const activeUser = mounted ? user : null;

  useEffect(() => {
    if (!activeUser) {
      setNotifications(GUEST_NOTIFICATIONS);
      return;
    }

    let cancelled = false;
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.notifications)) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeUser]);

  useEffect(() => {
    if (!showNotifications) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowNotifications(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showNotifications]);

  const hasUnread = notifications.some(
    (n) => !n.read && !readIds.includes(n.id)
  );

  async function handleMarkAllRead() {
    setReadIds(notifications.map((n) => n.id));
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setShowNotifications(false);

    if (activeUser) {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      }).catch(() => {});
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/buyer/explore?search=${encodeURIComponent(q)}`);
    } else {
      router.push("/buyer/explore");
    }
  }

  const profileHref = activeUser
    ? activeUser.role === "FARMER"
      ? "/farmer/dashboard"
      : activeUser.role === "ADMIN"
      ? "/admin/dashboard"
      : activeUser.role === "BULK_BUYER"
      ? "/bulk-buyer/dashboard"
      : "/buyer/profile"
    : "/login";

  return (
    <>
      <header className="lg:hidden sticky top-0 z-40 bg-[#1B5E20] text-white px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3.5 shadow-sm">
        <div className="max-w-[440px] md:max-w-3xl mx-auto space-y-3">
          {/* Top Row: Brand, Install, Bell, Profile */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/?guest=1"
              className="flex items-center gap-2.5 flex-shrink-0"
            >
              <BrandLogo size="sm" className="w-9 h-9 rounded-xl" />
              <span className="font-bold text-[17px] tracking-tight text-white whitespace-nowrap">
                FarmConnect
              </span>
            </Link>

            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Compact PWA Install Button */}
              <InstallButton variant="dark" iconOnly />
              <LanguageSwitcher variant="emerald" compact />

              {/* Notification Bell */}
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                aria-label="View notifications"
                aria-expanded={showNotifications}
                className="relative p-1.5 rounded-full hover:bg-white/10 text-white transition-colors flex-shrink-0"
              >
                <Bell className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
                {hasUnread && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#4ADE80] rounded-full ring-2 ring-[#1B5E20]" />
                )}
              </button>

              {/* Profile / Sign In Avatar */}
              {activeUser ? (
                <Link
                  href={profileHref}
                  aria-label="View profile"
                  className="relative flex-shrink-0"
                >
                  <Avatar className="w-8 h-8 ring-2 ring-white/30">
                    {activeUser.avatar && (
                      <AvatarImage
                        src={activeUser.avatar}
                        alt={activeUser.name}
                      />
                    )}
                    <AvatarFallback className="bg-[#E8F3EA] text-[#1B5E20] text-xs font-bold">
                      {getInitials(activeUser.name)}
                    </AvatarFallback>
                  </Avatar>
                </Link>
              ) : (
                <Link
                  href="/login"
                  aria-label="Sign in"
                  className="w-8 h-8 rounded-full border border-white/40 bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors flex-shrink-0"
                >
                  <User className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Search Row */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="w-full h-11 bg-white text-gray-900 placeholder:text-gray-400 rounded-xl pl-10 pr-16 text-sm focus:outline-none focus:ring-2 focus:ring-[#4ADE80]/60 shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-10 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <Link
              href={
                searchQuery.trim()
                  ? `/buyer/explore?search=${encodeURIComponent(
                      searchQuery.trim()
                    )}`
                  : "/buyer/explore"
              }
              aria-label="Filter produce in Explore"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#388E3C] hover:bg-[#E8F3EA] transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </Link>
          </form>
        </div>
      </header>

      {/* Mobile Notification Sheet */}
      {showNotifications && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Notifications"
          className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex flex-col justify-start pt-16"
          onClick={() => setShowNotifications(false)}
        >
          <div
            className="bg-white rounded-b-3xl shadow-xl border-b border-[#E5ECE7] p-4 max-h-[75dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#1B5E20]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-gray-900">
                  {t("notificationsTitle")}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close notifications"
                onClick={() => setShowNotifications(false)}
                className="p-1.5 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-6">
                {t("noNotifications")}
              </p>
            ) : (
              <div className="divide-y divide-gray-100 py-1">
                {notifications.map((n) => {
                  const isRead = n.read || readIds.includes(n.id);
                  return (
                    <div key={n.id} className="py-3 flex gap-3">
                      <div
                        className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          isRead ? "bg-gray-300" : "bg-[#388E3C]"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900">
                          {n.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {n.message}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {notifications.length > 0 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="w-full py-2 bg-[#E8F3EA] text-[#1B5E20] text-xs font-bold rounded-xl hover:bg-[#1B5E20] hover:text-white transition-colors"
                >
                  {t("markAllRead")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
