"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  User,
  Mail,
  Settings,
  Check,
  ReceiptText,
  Coins,
  Tractor,
  MapPin,
  Globe,
  Bell,
  HelpCircle,
  ChevronRight,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmeraldTopographicBackdrop } from "@/components/shared/EmeraldTopographicBackdrop";
import { DeleteAccountCard } from "@/components/shared/DeleteAccountCard";
import { useAuthStore } from "@/store/authStore";
import { useLocationStore } from "@/store/locationStore";
import { useLanguageStore } from "@/store/languageStore";
import { type Language } from "@/lib/i18n/translations";
import { useMounted } from "@/lib/useMounted";
import { cn, getInitials } from "@/lib/utils";
import type { Order } from "@/types/order";

const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  kn: "ಕನ್ನಡ (Kannada)",
  hi: "हिंदी (Hindi)",
};

export default function BuyerProfilePage() {
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const { language, setLanguage } = useLanguageStore();

  const [phone, setPhone] = useState<string | null>(null);
  const [savedAddress, setSavedAddress] = useState<string>("");
  const [orderAlerts, setOrderAlerts] = useState<boolean>(true);
  const [orderCount, setOrderCount] = useState<number>(0);
  const [savedAmount, setSavedAmount] = useState<number>(0);
  const [localFarmCount, setLocalFarmCount] = useState<number>(0);
  const [langExpanded, setLangExpanded] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfileAndStats() {
      try {
        const [profileRes, ordersRes] = await Promise.all([
          fetch("/api/users/profile"),
          fetch("/api/orders?limit=50"),
        ]);

        if (!active) return;

        if (profileRes.ok) {
          const data = await profileRes.json();
          if (data?.user?.phone) {
            setPhone(data.user.phone);
          }
          if (typeof data?.user?.defaultAddress === "string" && data.user.defaultAddress.trim()) {
            setSavedAddress(data.user.defaultAddress.trim());
          }
          if (typeof data?.user?.preferences === "string") {
            try {
              const parsed = JSON.parse(data.user.preferences);
              if (typeof parsed.orderAlerts === "boolean") {
                setOrderAlerts(parsed.orderAlerts);
              }
            } catch {
              // ignore malformed preferences JSON
            }
          }
        }

        if (ordersRes.ok) {
          const ordData = await ordersRes.json();
          if (Array.isArray(ordData.orders)) {
            const orders: Order[] = ordData.orders;
            setOrderCount(orders.length);
            const totalSpent = orders.reduce(
              (sum, o) => sum + Number(o.totalAmount || 0),
              0
            );
            setSavedAmount(Math.round(totalSpent * 0.15));
            const uniqueFarms = new Set(
              orders.map((o) => o.farmName || o.farmerId).filter(Boolean)
            );
            setLocalFarmCount(uniqueFarms.size);
          }
        }
      } catch {
        // Keep safe defaults when offline or unauthenticated
      }
    }

    loadProfileAndStats();
    return () => {
      active = false;
    };
  }, []);

  const activeUser = mounted ? user : null;
  const activeLanguage = mounted ? language : "en";
  const locationLabel = mounted ? selectedLocation.name : "Bantwal";
  const shortLocation = locationLabel.split(",")[0];
  const roleLabel =
    activeUser?.role === "BULK_BUYER"
      ? "Verified Bulk Buyer"
      : activeUser?.role === "FARMER"
      ? "Verified Farmer"
      : "Verified Buyer";

  return (
    <div className="min-h-full bg-[#F8FAF8] pb-24 lg:pb-12">
      <div className="w-full max-w-[440px] mx-auto lg:max-w-4xl">
        {/* Topographic Deep-Emerald Header */}
        <header className="relative w-full bg-[#1B5E20] text-white overflow-hidden px-4 lg:px-8 pt-[max(env(safe-area-inset-top),0.9rem)] pb-14 lg:rounded-b-3xl shadow-sm">
          <EmeraldTopographicBackdrop idPrefix="buyer-profile" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/buyer/dashboard"
                aria-label="FarmConnect Home"
                className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center p-1 overflow-hidden flex-shrink-0"
              >
                <Image
                  src="/icons/leaf-pin-white.png"
                  alt="FarmConnect"
                  width={32}
                  height={32}
                  priority
                  className="w-full h-full object-contain"
                />
              </Link>
              <h1 className="text-xl font-bold tracking-tight text-white">Profile</h1>
            </div>

            <Link
              href="/buyer/settings"
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/30 text-white text-xs font-semibold px-3.5 py-2 rounded-full transition-colors"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              Edit Profile
            </Link>
          </div>
        </header>

        {/* Elevated User Identity Card */}
        <div className="px-4 lg:px-8 -mt-8 relative z-10">
          <div className="bg-white rounded-3xl border border-[#E5ECE7] p-5 shadow-md flex items-center gap-4">
            <div className="relative flex-shrink-0">
              <Avatar className="w-[72px] h-[72px] ring-2 ring-[#1B5E20] ring-offset-2">
                {activeUser?.avatar && (
                  <AvatarImage src={activeUser.avatar} alt={activeUser.name} />
                )}
                <AvatarFallback className="bg-[#E8F3EA] text-[#1B5E20] font-bold text-xl">
                  {activeUser ? getInitials(activeUser.name) : <User className="w-8 h-8" />}
                </AvatarFallback>
              </Avatar>
              <span
                className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#1B5E20] text-white border-2 border-white flex items-center justify-center shadow-xs"
                title={roleLabel}
              >
                <Check className="w-3.5 h-3.5 stroke-[2.8]" aria-hidden="true" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold text-[#122B1D] truncate">
                {activeUser?.name || "Account Member"}
              </h2>
              <span className="inline-block mt-1 bg-[#E8F3EA] text-[#1B5E20] text-xs font-semibold px-3 py-0.5 rounded-full">
                {roleLabel}
              </span>
              <div className="mt-2 flex items-center gap-1.5 text-xs sm:text-sm text-[#526358]">
                <Mail className="w-3.5 h-3.5 text-[#526358] flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{activeUser?.email || "Not signed in"}</span>
              </div>
              {phone && (
                <p className="text-xs text-[#526358] mt-0.5">{phone}</p>
              )}
            </div>
          </div>
        </div>

        {/* 3-Column Bento Impact Strip */}
        <div className="grid grid-cols-3 gap-3 px-4 lg:px-8 mt-4">
          <Link
            href="/buyer/orders"
            className="bg-[#E8F3EA]/75 hover:bg-[#E8F3EA] border border-[#D4E7D8] rounded-2xl p-3.5 text-center transition-colors"
          >
            <ReceiptText className="w-4 h-4 text-[#1B5E20] mx-auto" aria-hidden="true" />
            <p className="text-lg font-extrabold text-[#122B1D] mt-1">{orderCount}</p>
            <p className="text-xs text-[#526358] font-medium">Orders</p>
          </Link>

          <div className="bg-[#FEF3C7]/70 border border-[#FDE68A] rounded-2xl p-3.5 text-center">
            <Coins className="w-4 h-4 text-[#B45309] mx-auto" aria-hidden="true" />
            <p className="text-lg font-extrabold text-[#122B1D] mt-1">₹{savedAmount}</p>
            <p className="text-xs text-[#526358] font-medium">Saved</p>
          </div>

          <Link
            href="/buyer/farmers"
            className="bg-[#E8F3EA]/75 hover:bg-[#E8F3EA] border border-[#D4E7D8] rounded-2xl p-3.5 text-center transition-colors"
          >
            <Tractor className="w-4 h-4 text-[#1B5E20] mx-auto" aria-hidden="true" />
            <p className="text-lg font-extrabold text-[#122B1D] mt-1">{localFarmCount}</p>
            <p className="text-xs text-[#526358] font-medium">Local Farms</p>
          </Link>
        </div>

        {/* Account & Preferences Card */}
        <section className="mx-4 lg:mx-8 mt-4 bg-white rounded-2xl border border-[#E5ECE7] p-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#122B1D] mb-2">Account & Preferences</h2>

          <div className="divide-y divide-[#EDF2EE]">
            <Link
              href="/buyer/settings"
              className="flex items-center justify-between gap-3 py-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#F3F9F4] text-[#1B5E20] flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#122B1D] group-hover:text-[#1B5E20] transition-colors">
                    Saved Delivery Address
                  </p>
                  <p className="text-xs text-[#526358] truncate">
                    {savedAddress || `${shortLocation} • Primary`}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6B7C72] flex-shrink-0" aria-hidden="true" />
            </Link>

            <div className="py-3">
              <button
                type="button"
                onClick={() => setLangExpanded((prev) => !prev)}
                aria-expanded={langExpanded}
                className="w-full flex items-center justify-between gap-3 text-left group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#F3F9F4] text-[#1B5E20] flex items-center justify-center flex-shrink-0">
                    <Globe className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#122B1D] group-hover:text-[#1B5E20] transition-colors">
                      Language
                    </p>
                    <p className="text-xs text-[#526358] truncate">
                      {LANGUAGE_LABELS[activeLanguage]}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  className={cn(
                    "w-4 h-4 text-[#6B7C72] transition-transform flex-shrink-0",
                    langExpanded && "rotate-90"
                  )}
                  aria-hidden="true"
                />
              </button>

              {langExpanded && (
                <div className="mt-2.5 pl-12 flex flex-wrap gap-2">
                  {(["en", "kn", "hi"] as Language[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setLanguage(code);
                        setLangExpanded(false);
                      }}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-semibold border transition-colors",
                        activeLanguage === code
                          ? "bg-[#1B5E20] text-white border-[#1B5E20]"
                          : "bg-white border-[#DCE5DF] text-[#122B1D] hover:border-[#1B5E20]"
                      )}
                    >
                      {LANGUAGE_LABELS[code]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/buyer/settings"
              className="flex items-center justify-between gap-3 py-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#F3F9F4] text-[#1B5E20] flex items-center justify-center flex-shrink-0">
                  <Bell className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#122B1D] group-hover:text-[#1B5E20] transition-colors">
                    Notifications
                  </p>
                  <p className="text-xs text-[#526358] truncate">
                    {orderAlerts ? "Push & SMS enabled" : "Order alerts paused"}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6B7C72] flex-shrink-0" aria-hidden="true" />
            </Link>

            <Link
              href="/contact"
              className="flex items-center justify-between gap-3 py-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#F3F9F4] text-[#1B5E20] flex items-center justify-center flex-shrink-0">
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#122B1D] group-hover:text-[#1B5E20] transition-colors">
                    Help & Support
                  </p>
                  <p className="text-xs text-[#526358] truncate">FAQ & customer care</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6B7C72] flex-shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Delete Account Card */}
        <div className="mx-4 lg:mx-8 mt-4">
          <DeleteAccountCard variant="compact-modal" />
        </div>
      </div>
    </div>
  );
}
