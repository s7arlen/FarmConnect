"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Search,
  SlidersHorizontal,
  Clock,
  ChevronRight,
  ChevronDown,
  ShoppingCart,
  LayoutDashboard,
  Users,
  ClipboardList,
  Heart,
  Boxes,
  User,
  Settings,
  LogOut,
  Sprout,
  Tractor,
  Plus,
  Minus,
  Check,
  Leaf,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BrandLogo } from "@/components/shared/BrandLogo";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { useAuthStore } from "@/store/authStore";
import { useTranslation, translateOrderStatus } from "@/store/languageStore";
import { cn, getInitials } from "@/lib/utils";
import { toast } from "sonner";
import type { Product } from "@/types/product";
import type { Farmer } from "@/types/farmer";
import type { Order } from "@/types/order";

export interface BuyerUserSummary {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

type DesktopCategoryId =
  | "all"
  | "vegetables"
  | "fruits"
  | "grains"
  | "leafy"
  | "dairy"
  | "value-added";

const DESKTOP_CATEGORIES: Array<{
  id: Exclude<DesktopCategoryId, "all">;
  labelKey:
    | "vegetables"
    | "fruits"
    | "grainsShort"
    | "leafy"
    | "dairyShort"
    | "valueAddedShort";
  image: string;
  matchCategories: string[];
}> = [
  {
    id: "vegetables",
    labelKey: "vegetables",
    image: "/images/categories/vegetables.jpg",
    matchCategories: ["vegetables", "roots"],
  },
  {
    id: "fruits",
    labelKey: "fruits",
    image: "/images/categories/fruits.jpg",
    matchCategories: ["fruits"],
  },
  {
    id: "grains",
    labelKey: "grainsShort",
    image: "/images/categories/grains.jpg",
    matchCategories: ["grains"],
  },
  {
    id: "leafy",
    labelKey: "leafy",
    image: "/images/categories/leafy-greens.jpg",
    matchCategories: ["leafy"],
  },
  {
    id: "dairy",
    labelKey: "dairyShort",
    image: "/images/categories/dairy.jpg",
    matchCategories: ["dairy"],
  },
  {
    id: "value-added",
    labelKey: "valueAddedShort",
    image: "/images/categories/value-added.jpg",
    matchCategories: ["value-added"],
  },
];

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

interface BuyerDesktopDashboardProps {
  activeUser: BuyerUserSummary | null;
  displayName: string;
  locationLabel: string;
  cartCount: number;
  products: Product[];
  farmers: Farmer[];
  activeOrders: Order[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  getQty: (productId: string) => number;
  isWishlisted: (productId: string) => boolean;
  onAddItem: (product: Product) => void;
  onDecrementItem: (productId: string, currentQty: number) => void;
  onToggleWishlist: (product: Product) => void;
}

export default function BuyerDesktopDashboard({
  activeUser,
  displayName,
  locationLabel,
  cartCount,
  products,
  farmers,
  activeOrders,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  getQty,
  isWishlisted,
  onAddItem,
  onDecrementItem,
  onToggleWishlist,
}: BuyerDesktopDashboardProps) {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<DesktopCategoryId>("vegetables");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setProfileMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [profileMenuOpen]);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session regardless
    }
    logout();
    toast.success("Signed out successfully");
    router.push("/get-started");
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const catConfig = DESKTOP_CATEGORIES.find((c) => c.id === selectedCategory);

    return products
      .filter((p) => {
        const matchesCat =
          !catConfig || catConfig.matchCategories.includes(p.category.toLowerCase());
        const matchesQuery =
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.farmName && p.farmName.toLowerCase().includes(q)) ||
          p.category.toLowerCase().includes(q);
        return matchesCat && matchesQuery;
      })
      .slice(0, 5);
  }, [products, selectedCategory, searchQuery]);

  const valueAddedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (p.category.toLowerCase() !== "value-added") return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.farmName && p.farmName.toLowerCase().includes(q)) ||
          (p.description && p.description.toLowerCase().includes(q))
        );
      })
      .slice(0, 5);
  }, [products, searchQuery]);

  function handleCategoryClick(catId: Exclude<DesktopCategoryId, "all">) {
    setSelectedCategory((prev) => (prev === catId ? "all" : catId));
  }

  function getFarmProductCount(farmerId: string, farmName: string) {
    const count = products.filter(
      (p) => p.farmerId === farmerId || p.farmName === farmName
    ).length;
    return count > 0 ? count : 1;
  }

  return (
    <div className="hidden lg:flex lg:flex-col min-h-full bg-[#F8FAF8]">
      {/* Full-Width Sticky Desktop Top Header */}
      <header className="flex h-16 bg-white border-b border-[#E5ECE7] px-6 items-center justify-between gap-4 sticky top-0 z-30">
        {/* Left Brand Lockup */}
        <Link
          href="/buyer/dashboard"
          className="flex items-center gap-2.5 flex-shrink-0 group"
        >
          <BrandLogo
            size="md"
            className="w-9 h-9 rounded-full group-hover:scale-105 transition-transform"
          />
          <div className="flex flex-col">
            <span className="text-[17px] font-extrabold text-[#1B5E20] tracking-tight leading-none">
              FarmConnect
            </span>
            <span className="text-[10px] font-bold tracking-wider uppercase text-[#526358] mt-0.5 leading-none">
              {t("directMarketplace")}
            </span>
          </div>
        </Link>

        {/* Soft Sage Location Pill */}
        <Link
          href="/buyer/farmers?view=map"
          className="bg-[#E8F3EA] hover:bg-[#DCEEE0] text-[#1B5E20] text-xs font-medium px-3.5 py-2 rounded-full inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <MapPin className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span className="max-w-[180px] truncate">{locationLabel}</span>
        </Link>

        {/* Wide Pill Search Input */}
        <form
          onSubmit={onSearchSubmit}
          className="flex-1 max-w-md rounded-full bg-[#F8FAF8] border border-[#DCE5DF] px-4 py-2 text-sm flex items-center justify-between gap-2 focus-within:bg-white focus-within:border-[#1B5E20] transition-colors"
        >
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#526358] flex-shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="w-full bg-transparent text-sm text-[#122B1D] placeholder:text-[#6B7C72] focus:outline-none"
            />
          </div>
          <Link
            href="/buyer/explore?filters=1"
            aria-label="Filter produce"
            className="text-[#526358] hover:text-[#1B5E20] transition-colors flex-shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </Link>
        </form>

        {/* Inline Active Order Pill */}
        {activeOrders.length > 0 && (
          <Link
            href={`/buyer/orders/${activeOrders[0].id}`}
            className="bg-[#FEF3C7] border border-[#FDE68A] text-[#78350F] text-xs font-semibold px-3.5 py-2 rounded-full inline-flex items-center gap-2 shrink-0 hover:bg-[#FDE68A]/70 transition-colors max-w-[300px]"
          >
            <Clock className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t("activeOrderLabel")}: {activeOrders[0].farmName || t("localFarm")} •{" "}
              {translateOrderStatus(activeOrders[0].status, t)}
            </span>
            <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          </Link>
        )}

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <LanguageSwitcher
            variant="pill"
            compact
            className="[&>button]:border-[#DCE5DF] [&>button]:px-3 [&>button]:py-1.5 [&>button]:text-xs [&>button]:font-medium [&>button]:text-[#122B1D] [&>button]:shadow-none"
          />

          <Link
            href="/buyer/cart"
            className="rounded-full border border-[#DCE5DF] bg-white hover:border-[#1B5E20]/40 px-3.5 py-1.5 text-xs font-semibold text-[#122B1D] inline-flex items-center gap-2 transition-colors"
          >
            <ShoppingCart className="w-4 h-4 text-[#122B1D]" aria-hidden="true" />
            <span>{t("myCart")}</span>
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#388E3C] text-white text-[11px] font-bold inline-flex items-center justify-center">
              {cartCount}
            </span>
          </Link>

          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              className="rounded-full border border-[#DCE5DF] bg-white hover:border-[#1B5E20]/40 pl-1.5 pr-3 py-1 text-xs font-semibold text-[#122B1D] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Avatar className="w-[26px] h-[26px]">
                {activeUser?.avatar && (
                  <AvatarImage src={activeUser.avatar} alt={displayName} />
                )}
                <AvatarFallback className="bg-[#E8F3EA] text-[#1B5E20] text-[10px] font-bold">
                  {activeUser ? getInitials(activeUser.name) : "U"}
                </AvatarFallback>
              </Avatar>
              <span className="max-w-[110px] truncate">{displayName}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#526358]" aria-hidden="true" />
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-[#E5ECE7] shadow-lg py-1.5 z-50"
              >
                <Link
                  href="/buyer/profile"
                  onClick={() => setProfileMenuOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#122B1D] hover:bg-[#F3F9F4] hover:text-[#1B5E20]"
                >
                  <User className="w-3.5 h-3.5" />
                  {t("profile")}
                </Link>
                <Link
                  href="/buyer/orders"
                  onClick={() => setProfileMenuOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#122B1D] hover:bg-[#F3F9F4] hover:text-[#1B5E20]"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  {t("myOrders")}
                </Link>
                <Link
                  href="/buyer/settings"
                  onClick={() => setProfileMenuOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#122B1D] hover:bg-[#F3F9F4] hover:text-[#1B5E20]"
                >
                  <Settings className="w-3.5 h-3.5" />
                  {t("settings")}
                </Link>
                <div className="my-1 border-t border-[#EDF2EE]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t("logout")}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Two-Column Desktop Body */}
      <div className="flex flex-1 min-h-[calc(100vh-4rem)] bg-[#F8FAF8]">
        {/* Fixed Left Navigation Sidebar */}
        <aside className="w-60 shrink-0 bg-white border-r border-[#E5ECE7] flex flex-col justify-between p-4 sticky top-16 h-[calc(100vh-4rem)]">
          <nav className="space-y-1" aria-label="Buyer workspace navigation">
            {SIDEBAR_LINKS.map((link) => {
              const Icon = link.icon;
              const isActive = link.href === "/buyer/dashboard";
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-sm flex items-center gap-3 transition-colors",
                    isActive
                      ? "bg-[#E8F3EA] text-[#1B5E20] font-semibold"
                      : "text-[#374151] hover:bg-[#F3F9F4] hover:text-[#1B5E20] font-medium"
                  )}
                >
                  <Icon className="w-4 h-4 stroke-[1.75] flex-shrink-0" aria-hidden="true" />
                  <span>{t(link.labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[#EDF2EE] pt-3">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left px-3.5 py-2.5 text-sm font-medium text-[#4B5563] hover:text-[#DC2626] hover:bg-red-50/70 rounded-xl flex items-center gap-3 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 stroke-[1.75] flex-shrink-0" aria-hidden="true" />
              <span>{t("logout")}</span>
            </button>
          </div>
        </aside>

        {/* Main Right Shopping Feed */}
        <div className="flex-1 min-w-0 p-6 xl:p-8 space-y-7 max-w-[1440px]">
          {/* 1. Browse Categories (Circular Studio Thumbnails) */}
          <section aria-label="Browse Categories">
            <h2 className="text-base font-bold text-[#122B1D] mb-4">
              {t("browseCategories")}
            </h2>

            <div className="flex items-center gap-6 overflow-x-auto pb-1">
              {DESKTOP_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    aria-pressed={isSelected}
                    className="flex flex-col items-center gap-2.5 group flex-shrink-0 cursor-pointer focus:outline-none"
                  >
                    <div
                      className={cn(
                        "relative w-24 h-24 rounded-full bg-white overflow-hidden transition-all shadow-xs",
                        isSelected
                          ? "ring-2 ring-[#1B5E20] ring-offset-2 ring-offset-[#F8FAF8]"
                          : "border border-[#E5ECE7] group-hover:border-[#1B5E20]/50"
                      )}
                    >
                      <Image
                        src={cat.image}
                        alt=""
                        fill
                        sizes="96px"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <span
                      className={cn(
                        "text-xs tracking-tight transition-colors",
                        isSelected
                          ? "font-bold text-[#1B5E20]"
                          : "font-medium text-[#122B1D] group-hover:text-[#1B5E20]"
                      )}
                    >
                      {t(cat.labelKey)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Fresh Today (5-Column High-Density Produce Grid) */}
          <section aria-label="Fresh Today produce">
            <div className="flex items-end justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#122B1D] flex items-center gap-2">
                  <Sprout className="w-5 h-5 text-[#388E3C]" aria-hidden="true" />
                  {t("freshToday")}
                </h2>
                <p className="text-xs text-[#526358] mt-0.5">
                  {t("harvestedLast24h")}
                </p>
              </div>
              <Link
                href="/buyer/explore"
                className="text-xs font-semibold text-[#1B5E20] hover:underline"
              >
                {t("exploreAll")} →
              </Link>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredProducts.map((product) => {
                  const qty = getQty(product.id);
                  const wishlisted = isWishlisted(product.id);
                  const farmLabel = product.farmName || "Local Farm";
                  const distanceText =
                    typeof product.distanceKm === "number"
                      ? `${product.distanceKm.toFixed(1)} km`
                      : "1.5 km";

                  return (
                    <article
                      key={product.id}
                      className="bg-white rounded-2xl border border-[#E5ECE7] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                    >
                      <div className="relative aspect-[4/3] bg-[#E8F3EA] overflow-hidden">
                        <Link
                          href={`/buyer/products/${product.id}`}
                          className="block w-full h-full"
                        >
                          {product.image && !imgErrors[product.id] ? (
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              sizes="240px"
                              className="object-cover hover:scale-105 transition-transform duration-300"
                              onError={() =>
                                setImgErrors((prev) => ({
                                  ...prev,
                                  [product.id]: true,
                                }))
                              }
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#1B5E20]">
                              <Leaf className="w-8 h-8 opacity-70" />
                            </div>
                          )}
                        </Link>

                        <span className="absolute top-2.5 left-2.5 max-w-[calc(100%-3.25rem)] truncate bg-white/95 backdrop-blur-xs text-[#1B5E20] text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs pointer-events-none">
                          {product.category === "value-added"
                            ? `★ ${t("farmCraftedBadge")} • ${farmLabel}`
                            : `✓ ${t("harvestedToday")} • ${farmLabel}`}
                        </span>

                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product)}
                          aria-label={
                            wishlisted
                              ? `Remove ${product.name} from wishlist`
                              : `Save ${product.name} to wishlist`
                          }
                          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Heart
                            className={cn(
                              "w-3.5 h-3.5",
                              wishlisted
                                ? "fill-red-500 text-red-500"
                                : "text-[#526358]"
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <Link
                            href={`/buyer/products/${product.id}`}
                            className="text-sm font-bold text-[#122B1D] line-clamp-1 hover:text-[#1B5E20] transition-colors"
                          >
                            {product.name}
                          </Link>
                          <p className="text-xs text-[#526358] mt-0.5">
                            {product.packSize || `1 ${product.unit || "kg"}`}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-[15px] font-extrabold text-[#122B1D]">
                            ₹{Number(product.price).toFixed(2)}
                          </span>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => onAddItem(product)}
                              className="rounded-full bg-[#388E3C] hover:bg-[#2E7D32] text-white text-xs font-semibold px-3.5 py-1.5 inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                              {t("addShort")}
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#388E3C] text-white px-2.5 py-1 text-xs font-bold">
                              <button
                                type="button"
                                onClick={() => onDecrementItem(product.id, qty)}
                                aria-label={`Decrease quantity of ${product.name}`}
                                className="hover:opacity-80 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="min-w-[14px] text-center">{qty}</span>
                              <button
                                type="button"
                                onClick={() => onAddItem(product)}
                                aria-label={`Increase quantity of ${product.name}`}
                                className="hover:opacity-80 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="mt-2.5 text-[11px] text-[#526358] truncate">
                          {farmLabel} • {distanceText} {t("away")}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E5ECE7] p-8 text-center">
                <p className="text-sm font-semibold text-[#122B1D]">
                  {t("noProduceMatchesFilter")}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    setSelectedCategory("all");
                  }}
                  className="mt-3 inline-flex items-center rounded-full bg-[#1B5E20] text-white text-xs font-semibold px-4 py-2 hover:bg-[#144718] cursor-pointer"
                >
                  {t("showAllFreshToday")}
                </button>
              </div>
            )}
          </section>

          {/* 2b. Value-Added Farm Products (Honey, Jaggery, Ghee, Pickles) */}
          {valueAddedProducts.length > 0 && (
            <section aria-label={t("valueAddedSectionTitle")}>
              <div className="flex items-end justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#122B1D] flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#D97706]" aria-hidden="true" />
                    {t("valueAddedSectionTitle")}
                  </h2>
                  <p className="text-xs text-[#526358] mt-0.5">
                    {t("valueAddedSectionSubtitle")}
                  </p>
                </div>
                <Link
                  href="/buyer/explore?category=value-added"
                  className="text-xs font-semibold text-[#1B5E20] hover:underline"
                >
                  {t("seeAll")} →
                </Link>
              </div>

              <div className="grid grid-cols-4 xl:grid-cols-5 gap-4">
                {valueAddedProducts.map((product) => {
                  const qty = getQty(product.id);
                  const wishlisted = isWishlisted(product.id);
                  const farmLabel = product.farmName || "Local Farm";
                  const distanceText =
                    typeof product.distanceKm === "number"
                      ? `${product.distanceKm.toFixed(1)} km`
                      : "1.5 km";

                  return (
                    <article
                      key={product.id}
                      className="bg-white rounded-2xl border border-[#EAE2CE] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                    >
                      <div className="relative aspect-[4/3] bg-[#FFFBEB] overflow-hidden">
                        <Link
                          href={`/buyer/products/${product.id}`}
                          className="block w-full h-full"
                        >
                          {product.image && !imgErrors[product.id] ? (
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              sizes="240px"
                              className="object-cover hover:scale-105 transition-transform duration-300"
                              onError={() =>
                                setImgErrors((prev) => ({
                                  ...prev,
                                  [product.id]: true,
                                }))
                              }
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#B45309]">
                              <Sparkles className="w-8 h-8 opacity-70" />
                            </div>
                          )}
                        </Link>

                        <span className="absolute top-2.5 left-2.5 max-w-[calc(100%-3.25rem)] truncate bg-[#FEF3C7]/95 backdrop-blur-xs text-[#78350F] border border-[#FDE68A] text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs pointer-events-none">
                          ★ {t("farmCraftedBadge")} • {farmLabel}
                        </span>

                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product)}
                          aria-label={
                            wishlisted
                              ? `Remove ${product.name} from wishlist`
                              : `Save ${product.name} to wishlist`
                          }
                          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Heart
                            className={cn(
                              "w-3.5 h-3.5",
                              wishlisted
                                ? "fill-red-500 text-red-500"
                                : "text-[#526358]"
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <Link
                            href={`/buyer/products/${product.id}`}
                            className="text-sm font-bold text-[#122B1D] line-clamp-1 hover:text-[#1B5E20] transition-colors"
                          >
                            {product.name}
                          </Link>
                          <p className="text-xs text-[#526358] mt-0.5">
                            {product.packSize || `1 ${product.unit || "kg"}`}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-[15px] font-extrabold text-[#122B1D]">
                            ₹{Number(product.price).toFixed(2)}
                          </span>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => onAddItem(product)}
                              className="rounded-full bg-[#388E3C] hover:bg-[#2E7D32] text-white text-xs font-semibold px-3.5 py-1.5 inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                              {t("addShort")}
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#388E3C] text-white px-2.5 py-1 text-xs font-bold">
                              <button
                                type="button"
                                onClick={() => onDecrementItem(product.id, qty)}
                                aria-label={`Decrease quantity of ${product.name}`}
                                className="hover:opacity-80 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="min-w-[14px] text-center">{qty}</span>
                              <button
                                type="button"
                                onClick={() => onAddItem(product)}
                                aria-label={`Increase quantity of ${product.name}`}
                                className="hover:opacity-80 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="mt-2.5 text-[11px] text-[#526358] truncate">
                          {farmLabel} • {distanceText} {t("away")}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. Nearby Local Farms (4-Column Verified Grower Cards) */}
          <section aria-label="Nearby Local Farms">
            <div className="flex items-end justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#122B1D] flex items-center gap-2">
                  <Tractor className="w-5 h-5 text-[#D97706]" aria-hidden="true" />
                  {t("nearbyLocalFarms")}
                </h2>
                <p className="text-xs text-[#526358] mt-0.5">
                  {t("verifiedSmallholderSubtitle")}
                </p>
              </div>
              <Link
                href="/buyer/farmers"
                className="text-xs font-semibold text-[#1B5E20] hover:underline"
              >
                {t("allFarms")} →
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-4">
              {farmers.slice(0, 4).map((farmer) => {
                const cityLabel =
                  farmer.address?.split(",")[0]?.trim() || "Bantwal";
                const itemCount = getFarmProductCount(farmer.id, farmer.farmName);
                const coverSrc =
                  farmer.coverImage ||
                  "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80";
                const avatarSrc =
                  farmer.profileImage ||
                  farmer.coverImage ||
                  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80";

                return (
                  <Link
                    key={farmer.id}
                    href={`/buyer/farmers/${farmer.id}`}
                    className="group bg-white rounded-2xl border border-[#E5ECE7] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col"
                  >
                    <div className="relative h-28 w-full bg-[#E8F3EA]">
                      <Image
                        src={
                          imgErrors[`cover-${farmer.id}`]
                            ? "/images/farm-hero-panorama.jpg"
                            : coverSrc
                        }
                        alt={farmer.farmName}
                        fill
                        sizes="300px"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={() =>
                          setImgErrors((prev) => ({
                            ...prev,
                            [`cover-${farmer.id}`]: true,
                          }))
                        }
                      />

                      {/* Overlapping Rounded Grower Avatar */}
                      <div className="w-12 h-12 rounded-xl border-2 border-white shadow-sm overflow-hidden bg-[#E8F3EA] absolute -bottom-5 left-3.5 z-10 flex items-center justify-center">
                        {!imgErrors[`avatar-${farmer.id}`] ? (
                          <Image
                            src={avatarSrc}
                            alt={farmer.ownerName || farmer.farmName}
                            fill
                            sizes="48px"
                            className="object-cover"
                            onError={() =>
                              setImgErrors((prev) => ({
                                ...prev,
                                [`avatar-${farmer.id}`]: true,
                              }))
                            }
                          />
                        ) : (
                          <span className="text-xs font-bold text-[#1B5E20]">
                            {getInitials(farmer.farmName)}
                          </span>
                        )}
                      </div>

                      {/* Verified Badge Pill */}
                      {farmer.verified !== false && (
                        <span className="absolute bottom-2 right-2.5 bg-[#2E7D32] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs z-10">
                          <Check className="w-3 h-3 stroke-[2.8]" aria-hidden="true" />
                          {t("verifiedShort")}
                        </span>
                      )}
                    </div>

                    <div className="pt-7 pb-4 px-3.5">
                      <h3 className="text-sm font-bold text-[#122B1D] truncate group-hover:text-[#1B5E20] transition-colors">
                        {farmer.farmName}
                      </h3>
                      <p className="text-xs text-[#526358] truncate mt-0.5">
                        {cityLabel} • {itemCount}{" "}
                        {itemCount === 1 ? t("produceItemsSingular") : t("produceItemsPlural")}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
