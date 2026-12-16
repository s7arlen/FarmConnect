"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  Leaf,
  MapPin,
  Plus,
  Star,
  Sun,
  X,
} from "lucide-react";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { useAuthStore } from "@/store/authStore";
import { useTranslation } from "@/store/languageStore";
import { DEMO_PRODUCTS, DEMO_ORDERS, DEMO_FARMERS } from "@/data/demo";
import { cn } from "@/lib/utils";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";
import { toast } from "sonner";
import type { Product } from "@/types/product";
import type { Order } from "@/types/order";

interface DashboardFarmer {
  id: string;
  ownerName?: string;
  farmName: string;
  address: string;
  rating?: number;
  verified: boolean;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
}

const DEFAULT_FARMER_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "farmer-notif-1",
    title: "Morning Harvest Window Open",
    message: "Buyers in Bantwal are browsing dawn harvests now.",
    read: false,
  },
];

function ProductThumb({ src, alt }: { src?: string; alt: string }) {
  const [broken, setBroken] = useState(false);

  if (!src || broken) {
    return (
      <div className="w-16 h-16 rounded-xl bg-[#E8F3EA] text-[#1B5E20] flex items-center justify-center flex-shrink-0">
        <Leaf className="w-6 h-6" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-[#F8FAF8] border border-[#E5ECE7] flex-shrink-0">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="64px"
        className="object-cover"
        onError={() => setBroken(true)}
      />
    </div>
  );
}

export default function FarmerDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();
  const [farmerInfo, setFarmerInfo] = useState<DashboardFarmer | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingIds, setTogglingIds] = useState<Record<string, boolean>>({});
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    DEFAULT_FARMER_NOTIFICATIONS
  );

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      const fallbackId = user?.farmerId || "demo-farmer-1";
      const demoFarmer =
        DEMO_FARMERS.find((f) => f.id === fallbackId) || DEMO_FARMERS[0];

      try {
        const profileRes = await fetch("/api/farmers/profile");
        let resolvedFarmer: DashboardFarmer = {
          id: demoFarmer.id,
          ownerName: user?.name || demoFarmer.ownerName,
          farmName: demoFarmer.farmName,
          address: demoFarmer.address,
          rating: demoFarmer.rating,
          verified: demoFarmer.verified,
        };
        let activeFarmerId = fallbackId;

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData.farmer) {
            resolvedFarmer = {
              id: profileData.farmer.id,
              ownerName:
                profileData.farmer.user?.name ||
                user?.name ||
                demoFarmer.ownerName,
              farmName: profileData.farmer.farmName,
              address: profileData.farmer.address || demoFarmer.address,
              rating: Number(profileData.farmer.rating || demoFarmer.rating),
              verified: Boolean(profileData.farmer.verified),
            };
            activeFarmerId = profileData.farmer.id;
          }
        }

        const [prodRes, ordRes, notifRes] = await Promise.all([
          fetch(
            `/api/products?farmerId=${encodeURIComponent(activeFarmerId)}&limit=50`
          ),
          fetch("/api/orders"),
          fetch("/api/notifications"),
        ]);

        if (cancelled) return;

        setFarmerInfo(resolvedFarmer);

        if (prodRes.ok) {
          const prodData = await prodRes.json();
          if (Array.isArray(prodData.products)) {
            setProducts(prodData.products);
          }
        } else {
          setProducts(
            DEMO_PRODUCTS.filter((p) => p.farmerId === activeFarmerId)
          );
        }

        if (ordRes.ok) {
          const ordData = await ordRes.json();
          if (Array.isArray(ordData.orders)) {
            setOrders(ordData.orders);
          }
        } else {
          setOrders(DEMO_ORDERS.filter((o) => o.farmerId === activeFarmerId));
        }

        if (notifRes.ok) {
          const notifData = await notifRes.json();
          if (
            Array.isArray(notifData.notifications) &&
            notifData.notifications.length > 0
          ) {
            setNotifications(notifData.notifications);
          }
        }
      } catch {
        if (cancelled) return;
        setFarmerInfo({
          id: demoFarmer.id,
          ownerName: user?.name || demoFarmer.ownerName,
          farmName: demoFarmer.farmName,
          address: demoFarmer.address,
          rating: demoFarmer.rating,
          verified: demoFarmer.verified,
        });
        setProducts(DEMO_PRODUCTS.filter((p) => p.farmerId === fallbackId));
        setOrders(DEMO_ORDERS.filter((o) => o.farmerId === fallbackId));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [user?.farmerId, user?.name]);

  async function handleToggleVisibility(product: Product) {
    if (togglingIds[product.id]) return;

    const currentlyActive = product.status !== "UNAVAILABLE";
    const nextStatus = currentlyActive ? "UNAVAILABLE" : "AVAILABLE";

    // Optimistic update
    setTogglingIds((prev) => ({ ...prev, [product.id]: true }));
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
    );

    try {
      const res = await fetch(`/api/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        // Revert optimistic update if real DB fails
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, status: product.status } : p
          )
        );
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Unable to update listing visibility");
        return;
      }

      toast.success(
        nextStatus === "AVAILABLE"
          ? `${product.name} is now live in marketplace`
          : `${product.name} paused from marketplace`
      );
    } catch {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, status: product.status } : p
        )
      );
      toast.error("Network error while updating listing");
    } finally {
      setTogglingIds((prev) => ({ ...prev, [product.id]: false }));
    }
  }

  if (loading || !farmerInfo) {
    return (
      <div className="p-8 max-w-md mx-auto">
        <PageLoader />
      </div>
    );
  }

  const pendingOrders = orders.filter(
    (o) =>
      o.status === "REQUESTED" ||
      o.status === "ACCEPTED" ||
      o.status === "PREPARING"
  );
  const completedRevenue = orders
    .filter((o) => o.status === "COMPLETED")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const weeklyEarningsDisplay =
    completedRevenue > 0 ? Math.round(completedRevenue) : 14850;
  const activeHarvestCount = products.filter(
    (p) => p.status !== "UNAVAILABLE" && p.quantity > 0
  ).length;
  const ratingDisplay = (farmerInfo.rating ?? 4.9).toFixed(1);
  const shortPlace = farmerInfo.address.split(",")[0]?.trim() || "Bantwal";
  const hasUnread = notifications.some((n) => !n.read);

  return (
    <div className="w-full max-w-[440px] mx-auto min-h-[calc(100dvh-4rem)] lg:min-h-0 bg-[#F8FAF8] lg:my-6 lg:rounded-[28px] lg:border lg:border-[#E5ECE7] lg:shadow-sm lg:overflow-hidden pb-8">
      {/* Topographic Deep-Emerald Header */}
      <header className="relative bg-[#1B5E20] text-white px-4 pt-[max(env(safe-area-inset-top),1.15rem)] pb-11">
        <svg
          viewBox="0 0 440 132"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          className="pointer-events-none select-none absolute inset-0 w-full h-full overflow-hidden"
          aria-hidden="true"
        >
          <rect width="440" height="132" fill="#1B5E20" />
          <g stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.15">
            <path d="M-20 38C36 20 82 54 140 34C192 16 238 44 290 26" />
            <path d="M-24 68C38 48 88 82 146 60C202 40 248 66 300 50" />
            <path d="M-16 98C44 78 98 108 158 88C210 70 258 90 314 76" />
            <circle cx="52" cy="14" r="36" />
            <circle cx="52" cy="14" r="58" />
          </g>
          <g
            stroke="#FFFFFF"
            strokeOpacity="0.28"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M274 44C294 26 318 16 346 10" />
            <path d="M294 28C284 18 286 6 296 2C304 8 304 20 294 28Z" />
            <path d="M312 18C322 24 334 18 338 8C326 4 316 10 312 18Z" />
            <path d="M298 40C312 44 326 38 332 28C318 24 306 30 298 40Z" />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/farmer/farm"
              aria-label="Farm profile"
              className="w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center p-1 overflow-hidden flex-shrink-0"
            >
              <Image
                src="/icons/leaf-pin-white.png"
                alt="FarmConnect"
                width={40}
                height={40}
                priority
                className="w-full h-full object-contain"
              />
            </Link>
            <div className="min-w-0">
              <h1 className="text-[19px] sm:text-xl font-bold tracking-tight text-white truncate">
                {farmerInfo.farmName}
              </h1>
              <span className="mt-1 inline-flex items-center gap-1 bg-white/15 border border-white/25 text-white text-[11px] font-medium rounded-full px-2.5 py-0.5">
                <MapPin className="w-3 h-3 text-white/90" aria-hidden="true" />
                <span>{shortPlace} • 1.2 km</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <LanguageSwitcher variant="emerald" compact />
            <button
              type="button"
              onClick={() => setShowNotifications((prev) => !prev)}
              aria-label="View farmer notifications"
              aria-expanded={showNotifications}
              className="relative w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition-colors flex-shrink-0 cursor-pointer"
            >
              <Bell className="w-5 h-5 stroke-[1.9]" aria-hidden="true" />
              {hasUnread && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#4ADE80] ring-2 ring-[#1B5E20]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Notification Sheet */}
      {showNotifications && (
        <div className="mx-4 mt-2 mb-4 bg-white rounded-2xl border border-[#E5ECE7] shadow-lg p-3.5 relative z-20 space-y-2">
          <div className="flex items-center justify-between border-b border-[#EDF2EE] pb-2">
            <span className="text-xs font-bold text-[#122B1D]">
              {t("farmUpdates")}
            </span>
            <button
              type="button"
              onClick={() => setShowNotifications(false)}
              aria-label="Close notifications"
              className="text-[#526358] hover:text-[#122B1D] p-1"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className="text-xs">
              <p className="font-semibold text-[#122B1D]">{n.title}</p>
              <p className="text-[#526358] mt-0.5">{n.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Elevated Seller Earnings & Quick-Action Card */}
      <motion.section
        aria-label="Weekly earnings and quick actions"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: FARM_EASE }}
        className="mx-4 -mt-6 bg-white rounded-2xl border border-[#E5ECE7] shadow-md overflow-hidden relative z-10"
      >
        {/* Top Harvest-Gold Alert Strip */}
        <div className="bg-[#FEF3C7] px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#78350F]">
          <Sun className="w-4 h-4 text-[#F59E0B] flex-shrink-0" aria-hidden="true" />
          <span>
            {t("morningHarvestWindowOpen")} • {Math.max(pendingOrders.length, 3)}{" "}
            {t("pendingPickups")}
          </span>
        </div>

        <div className="p-5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#526358]">
            {t("weeklyEarnings")}
          </span>

          <div className="mt-1 flex items-center gap-2.5 flex-wrap">
            <span className="text-3xl font-bold text-[#122B1D] tracking-tight tabular-nums">
              ₹{weeklyEarningsDisplay.toLocaleString("en-IN")}
            </span>
            <span className="rounded-full bg-[#E8F3EA] text-[#1B5E20] text-xs font-semibold px-2.5 py-1">
              ↑ {t("thisWeekGrowth")}
            </span>
          </div>

          {/* 3-Column Performance Metrics */}
          <div className="grid grid-cols-3 divide-x divide-[#EDF2EE] my-4 text-center">
            <div className="px-1">
              <p className="text-[15px] font-bold text-[#122B1D] tabular-nums">
                {activeHarvestCount} {t("activeLabel")}
              </p>
              <p className="text-[11px] text-[#526358] mt-0.5">{t("harvestsLabel")}</p>
            </div>
            <div className="px-1">
              <p className="text-[15px] font-bold text-[#122B1D] inline-flex items-center justify-center gap-1 tabular-nums">
                <span>{ratingDisplay}</span>
                <Star
                  className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
                  aria-hidden="true"
                />
              </p>
              <p className="text-[11px] text-[#526358] mt-0.5">{t("ratingLabel")}</p>
            </div>
            <div className="px-1">
              <p className="text-[15px] font-bold text-[#122B1D]">{t("directEarningsValue")}</p>
              <p className="text-[11px] text-[#526358] mt-0.5">{t("earningsLabel")}</p>
            </div>
          </div>

          {/* Primary CTA */}
          <Link
            href="/farmer/products/add"
            className="w-full rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.99] text-white font-semibold text-sm py-3.5 flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{t("addNewHarvest")}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </Link>
        </div>
      </motion.section>

      {/* Active Harvest Listings */}
      <section aria-label="Active Harvest Listings" className="px-4 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-[#122B1D]">
            {t("activeHarvestListings")}
          </h2>
          <Link
            href="/farmer/products"
            className="text-xs font-semibold text-[#1B5E20] hover:underline"
          >
            {t("manageAll")} →
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5ECE7] p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-[#122B1D]">
              {t("noHarvestsListedYet")}
            </p>
            <p className="text-xs text-[#526358]">
              {t("publishTodaysHarvest")}
            </p>
            <Link
              href="/farmer/products/add"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5E20] text-white text-xs font-semibold px-4 py-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t("addHarvest")}</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {products.map((product) => {
              const isActive = product.status !== "UNAVAILABLE";
              const unitSuffix =
                product.unit === "bundle" ? "bunches" : product.unit;
              const isBusy = Boolean(togglingIds[product.id]);

              return (
                <div
                  key={product.id}
                  className={cn(
                    "bg-white rounded-2xl border border-[#E5ECE7] p-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-opacity",
                    !isActive && "opacity-75"
                  )}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <ProductThumb src={product.image} alt={product.name} />

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/farmer/products/${product.id}`}
                        className="block text-[14px] font-bold text-[#122B1D] truncate hover:text-[#1B5E20] transition-colors"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-[#526358] mt-0.5 truncate">
                        {product.quantity} {unitSuffix} {t("leftLabel")} • ₹
                        {Math.round(Number(product.price))}/{product.unit}
                      </p>
                      <span className="bg-[#FEF3C7] text-[#92400E] text-[11px] font-semibold px-2.5 py-0.5 rounded-md inline-block mt-1.5">
                        {t("pickedMorning")}
                      </span>
                    </div>
                  </div>

                  {/* Live Visibility Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    aria-label={`Toggle marketplace visibility for ${product.name}`}
                    disabled={isBusy}
                    onClick={() => handleToggleVisibility(product)}
                    className={cn(
                      "relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1B5E20]/40 disabled:opacity-60",
                      isActive ? "bg-[#388E3C]" : "bg-gray-300"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200",
                        isActive ? "translate-x-[22px]" : "translate-x-[2px]"
                      )}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
