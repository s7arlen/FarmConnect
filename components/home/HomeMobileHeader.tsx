"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, User, X } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/lib/useMounted";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import InstallButton from "@/components/pwa/InstallButton";
import { BrandLogo } from "@/components/shared/BrandLogo";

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

export default function HomeMobileHeader() {
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(GUEST_NOTIFICATIONS);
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

  const hasUnread = notifications.some((n) => !n.read && !readIds.includes(n.id));

  useEffect(() => {
    if (!showNotifications) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setShowNotifications(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showNotifications]);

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
      <header className="lg:hidden sticky top-0 z-40 bg-brand-dark text-white px-3 sm:px-4 py-3 flex items-center justify-between gap-1.5 shadow-sm">
        <Link href={activeUser ? profileHref : "/?guest=1"} className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <BrandLogo size="xs" className="sm:w-8 sm:h-8 sm:rounded-xl" />
          <span className="font-bold text-[15px] sm:text-lg tracking-tight text-white whitespace-nowrap">FarmConnect</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          <InstallButton variant="dark" />
          <LanguageSwitcher variant="navbar" isHeroPage={false} />

          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="View notifications"
            aria-expanded={showNotifications}
            className="relative p-2 rounded-full hover:bg-white/10 text-white transition-colors"
          >
            <Bell className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
            {hasUnread && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-green rounded-full ring-2 ring-brand-dark" />
            )}
          </button>

          {activeUser ? (
            <Link href={profileHref} aria-label="View profile" className="relative">
              <Avatar className="w-8 h-8 ring-2 ring-brand-green/60">
                {activeUser.avatar && <AvatarImage src={activeUser.avatar} alt={activeUser.name} />}
                <AvatarFallback className="bg-brand-light text-brand-dark text-xs font-bold">
                  {getInitials(activeUser.name)}
                </AvatarFallback>
              </Avatar>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full ring-2 ring-brand-dark" />
            </Link>
          ) : (
            <Link href="/login" aria-label="Sign in" className="relative group">
              <div className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
                <User className="w-4 h-4" aria-hidden="true" />
              </div>
            </Link>
          )}
        </div>
      </header>

      {/* Slide-out Mobile Notification Sheet */}
      {showNotifications && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Notifications"
          className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex flex-col justify-start pt-14"
          onClick={() => setShowNotifications(false)}
        >
          <div
            className="bg-white rounded-b-3xl shadow-xl border-b border-brand-border p-4 max-h-[75dvh] overflow-y-auto animate-in slide-in-from-top-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-brand-border">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-brand-green" aria-hidden="true" />
                <h2 className="text-sm font-bold text-brand-dark">Notifications</h2>
              </div>
              <button
                type="button"
                aria-label="Close notifications"
                onClick={() => setShowNotifications(false)}
                className="p-1.5 rounded-full text-brand-muted hover:text-brand-dark hover:bg-brand-light"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-brand-muted text-center py-6">
                You&apos;re all caught up! No notifications yet.
              </p>
            ) : (
              <div className="divide-y divide-brand-border/60 py-1">
                {notifications.map((n) => {
                  const isRead = n.read || readIds.includes(n.id);
                  return (
                    <div key={n.id} className="py-3 flex gap-3">
                      <div
                        className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          isRead ? "bg-brand-border" : "bg-brand-green"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-brand-dark">{n.title}</p>
                        <p className="text-xs text-brand-muted mt-0.5">{n.message}</p>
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
                  className="w-full py-2 bg-brand-light text-brand-green text-xs font-bold rounded-xl hover:bg-brand-green hover:text-white transition-colors"
                >
                  Mark all as read
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
