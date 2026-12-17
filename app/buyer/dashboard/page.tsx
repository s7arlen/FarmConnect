"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  MapPin,
  ArrowRight,
  Search,
  SlidersHorizontal,
  Boxes,
  Sprout,
  Menu,
  ShoppingCart,
  Clock,
  Heart,
  BadgeCheck,
  Salad,
  Apple,
  Wheat,
  Leaf,
  Milk,
  Plus,
  Minus,
  Sparkles,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import FarmerCard from "@/components/farmers/FarmerCard";
import InstallButton from "@/components/pwa/InstallButton";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { EmeraldTopographicBackdrop } from "@/components/shared/EmeraldTopographicBackdrop";
import BuyerDesktopDashboard from "@/components/buyer/BuyerDesktopDashboard";
import { useAuthStore } from "@/store/authStore";
import { useLocationStore } from "@/store/locationStore";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useTranslation, translateOrderStatus } from "@/store/languageStore";
import { useMounted } from "@/lib/useMounted";
import { DEMO_PRODUCTS, DEMO_FARMERS } from "@/data/demo";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";
import type { Farmer } from "@/types/farmer";
import type { Order } from "@/types/order";

const CATEGORY_SHORTCUTS = [
  {
    labelKey: "vegetables" as const,
    Icon: Salad,
    slug: "vegetables",
    cardClass: "bg-[#E8F3EA] border-[#D4E7D8]",
    iconClass: "text-[#1B5E20]",
  },
  {
    labelKey: "fruits" as const,
    Icon: Apple,
    slug: "fruits",
    cardClass: "bg-[#FDF2F2] border-[#FADBD8]",
    iconClass: "text-[#DC2626]",
  },
  {
    labelKey: "grainsShort" as const,
    Icon: Wheat,
    slug: "grains",
    cardClass: "bg-[#FEF9EC] border-[#FDE68A]",
    iconClass: "text-[#B45309]",
  },
  {
    labelKey: "leafy" as const,
    Icon: Leaf,
    slug: "leafy",
    cardClass: "bg-[#E8F5EE] border-[#CBEAD7]",
    iconClass: "text-[#15803D]",
  },
  {
    labelKey: "dairyShort" as const,
    Icon: Milk,
    slug: "dairy",
    cardClass: "bg-[#F0F7FF] border-[#D6E8FF]",
    iconClass: "text-[#1D4ED8]",
  },
  {
    labelKey: "valueAddedShort" as const,
    Icon: Sparkles,
    slug: "value-added",
    cardClass: "bg-[#FEF3C7]/60 border-[#FDE68A]",
    iconClass: "text-[#B45309]",
  },
];

export default function BuyerDashboardPage() {
  const router = useRouter();
  const mounted = useMounted();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [farmers, setFarmers] = useState<Farmer[]>(DEMO_FARMERS);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [prodRes, valueAddedRes, farmRes, ordRes] = await Promise.all([
          fetch("/api/products?limit=24"),
          fetch("/api/products?category=value-added&limit=12"),
          fetch("/api/farmers?limit=8"),
          fetch("/api/orders?limit=10"),
        ]);
        if (!active) return;

        const allApiRaw: Array<Product & { price: string | number }> = [];
        if (prodRes.ok) {
          const data = await prodRes.json();
          if (Array.isArray(data.products)) allApiRaw.push(...data.products);
        }
        if (valueAddedRes.ok) {
          const vData = await valueAddedRes.json();
          if (Array.isArray(vData.products)) allApiRaw.push(...vData.products);
        }
        if (allApiRaw.length > 0) {
          const deduped = new Map<string, Product>();
          for (const p of allApiRaw) {
            if (!deduped.has(p.id)) {
              deduped.set(p.id, { ...p, price: Number(p.price) });
            }
          }
          const apiProducts = Array.from(deduped.values());
          const apiCategories = new Set(
            apiProducts.map((p) => p.category.toLowerCase())
          );
          const missingDemo = DEMO_PRODUCTS.filter(
            (demo) => !apiCategories.has(demo.category.toLowerCase())
          );
          setProducts([...apiProducts, ...missingDemo]);
        }
        if (farmRes.ok) {
          const data = await farmRes.json();
          if (Array.isArray(data.farmers) && data.farmers.length > 0) {
            setFarmers(data.farmers);
          }
        }
        if (ordRes.ok) {
          const data = await ordRes.json();
          if (Array.isArray(data.orders)) {
            setActiveOrders(
              data.orders.filter(
                (o: Order) =>
                  o.status !== "COMPLETED" &&
                  o.status !== "CANCELLED" &&
                  o.status !== "REJECTED"
              )
            );
          }
        }
      } catch {
        // Keep seeded fallback catalog on network error
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const activeUser = mounted ? user : null;
  const displayName = activeUser?.name?.trim() || t("friend");
  const greeting = (() => {
    if (!mounted) return t("goodMorning");
    const hour = new Date().getHours();
    return hour < 12 ? t("goodMorning") : hour < 17 ? t("goodAfternoon") : t("goodEvening");
  })();
  const locationLabel = mounted ? selectedLocation.name : "Bantwal, Dakshina Kannada";
  const cartCount = mounted
    ? cartItems.reduce((sum, entry) => sum + entry.quantity, 0)
    : 0;
  const bulkHref =
    activeUser?.role === "BULK_BUYER" ? "/bulk-buyer/requirements/create" : "/buyer/bulk";

  const freshProduceProducts = useMemo(
    () => products.filter((p) => p.category.toLowerCase() !== "value-added"),
    [products]
  );

  const valueAddedProducts = useMemo(
    () => products.filter((p) => p.category.toLowerCase() === "value-added"),
    [products]
  );

  const featuredProduct = useMemo(() => {
    const onion = freshProduceProducts.find((p) => p.name.toLowerCase().includes("onion"));
    return onion || freshProduceProducts[0] || products[0];
  }, [freshProduceProducts, products]);

  const secondaryProducts = useMemo(() => {
    if (!featuredProduct) return [];
    return freshProduceProducts.filter((p) => p.id !== featuredProduct.id).slice(0, 4);
  }, [freshProduceProducts, featuredProduct]);

  function getQty(productId: string) {
    if (!mounted) return 0;
    return cartItems.find((i) => i.product.id === productId)?.quantity ?? 0;
  }

  function isWishlisted(productId: string) {
    if (!mounted) return false;
    return wishlistItems.some((item) => item.id === productId);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(
      trimmed ? `/buyer/explore?search=${encodeURIComponent(trimmed)}` : "/buyer/explore"
    );
  }

  function handleStepperDecrement(productId: string, currentQty: number) {
    if (currentQty <= 1) {
      removeItem(productId);
    } else {
      updateQuantity(productId, currentQty - 1);
    }
  }

  const featuredQty = featuredProduct ? getQty(featuredProduct.id) : 0;
  const featuredWishlisted = featuredProduct ? isWishlisted(featuredProduct.id) : false;

  return (
    <>
      <BuyerDesktopDashboard
        activeUser={activeUser}
        displayName={displayName}
        locationLabel={locationLabel}
        cartCount={cartCount}
        products={products}
        farmers={farmers}
        activeOrders={activeOrders}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        getQty={getQty}
        isWishlisted={isWishlisted}
        onAddItem={(product) => addItem(product, 1)}
        onDecrementItem={handleStepperDecrement}
        onToggleWishlist={toggleWishlist}
      />

      <div className="lg:hidden min-h-full bg-[#F8FAF8] pb-24">
      <div className="w-full max-w-[440px] mx-auto">
        {/* Topographic Deep-Emerald Header */}
        <header className="relative w-full bg-[#1B5E20] text-white px-4 lg:px-8 pt-[max(env(safe-area-inset-top),0.85rem)] pb-11 lg:rounded-b-3xl shadow-sm">
          <div className="pointer-events-none select-none absolute inset-0 overflow-hidden lg:rounded-b-3xl">
            <EmeraldTopographicBackdrop idPrefix="buyer-dash" />
          </div>

          {/* Row 1: Menu + White Logo Badge | Install + Language + Cart */}
          <div className="relative z-30 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("farmconnect:open-buyer-menu"))}
                aria-label="Open navigation menu"
                className="lg:hidden w-9 h-9 -ml-1 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition-colors"
              >
                <Menu className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              </button>

              <Link
                href="/buyer/dashboard"
                aria-label="FarmConnect Buyer Home"
                className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center p-1 overflow-hidden flex-shrink-0"
              >
                <Image
                  src="/icons/leaf-pin-white.png"
                  alt="FarmConnect"
                  width={36}
                  height={36}
                  priority
                  className="w-full h-full object-contain"
                />
              </Link>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <InstallButton
                iconOnly
                variant="dark"
                className="bg-transparent hover:bg-white/15 border-0 shadow-none text-white"
              />
              <LanguageSwitcher variant="emerald" compact />
              <Link
                href="/buyer/cart"
                aria-label="View shopping cart"
                className="relative w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition-colors"
              >
                <ShoppingCart className="w-5 h-5" aria-hidden="true" />
                <span
                  className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#1B5E20]"
                  aria-hidden="true"
                />
                {cartCount > 0 && (
                  <span className="sr-only">{cartCount} items in cart</span>
                )}
              </Link>
            </div>
          </div>

          {/* Row 2: Greeting + Name & Location Map Pill */}
          <div className="relative z-10 mt-4 flex items-end justify-between gap-2.5 flex-wrap">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/85">{greeting},</p>
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-white tracking-tight leading-tight truncate">
                {displayName}
              </h1>
            </div>

            <Link
              href="/buyer/farmers?view=map"
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/25 text-white rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors max-w-full"
            >
              <MapPin className="w-3.5 h-3.5 text-white/95 flex-shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[165px] sm:max-w-none">{locationLabel}</span>
              <span className="text-white/75 flex-shrink-0">({t("exploreMap")})</span>
            </Link>
          </div>

          {/* Row 3: Integrated Pill Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative z-10 mt-4">
            <div className="bg-white rounded-full px-4 py-2.5 flex items-center gap-2.5 shadow-sm border border-white/20 focus-within:ring-2 focus-within:ring-[#F59E0B]/70">
              <Search className="w-4 h-4 text-[#526358] flex-shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchPlaceholder")}
                className="w-full bg-transparent text-sm text-[#122B1D] placeholder:text-[#6B7C72] focus:outline-none"
              />
              <Link
                href="/buyer/explore?filters=1"
                aria-label="Open produce filters"
                className="p-1 rounded-full hover:bg-[#E8F3EA] text-[#526358] hover:text-[#1B5E20] transition-colors flex-shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </form>
        </header>

        {/* Floating Active Order Card */}
        {activeOrders.length > 0 && (
          <div className="px-4 lg:px-8 -mt-6 relative z-10">
            <Link href={`/buyer/orders/${activeOrders[0].id}`} className="block group">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl border border-[#E5ECE7] group-hover:border-[#1B5E20]/40 p-4 shadow-md flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B5E20]">
                    {t("activeOrderInProgress")}
                  </p>
                  <p className="text-sm sm:text-base font-bold text-[#122B1D] mt-0.5 truncate">
                    {activeOrders[0].farmName || t("localFarm")}
                    {activeOrders[0].items?.length
                      ? ` • ${activeOrders[0].items.length} ${activeOrders[0].items.length === 1 ? t("itemLabel") : t("itemsLabel")}`
                      : ""}
                  </p>
                  <div className="mt-2 flex items-center gap-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 bg-[#FEF3C7] text-[#92400E] text-xs font-semibold px-2.5 py-1 rounded-full">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {translateOrderStatus(activeOrders[0].status, t)}
                    </span>
                    <span className="text-xs text-[#526358]">
                      {t("statusLabel")}: {translateOrderStatus(activeOrders[0].status, t)}
                    </span>
                  </div>
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#122B1D] group-hover:translate-x-0.5 transition-transform flex-shrink-0"
                  aria-hidden="true"
                />
              </motion.div>
            </Link>
          </div>
        )}

        {/* Categories Strip */}
        <section className="px-4 lg:px-8 mt-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-[#122B1D]">{t("categories")}</h2>
            <Link
              href="/buyer/explore"
              className="text-sm font-semibold text-[#1B5E20] hover:underline"
            >
              {t("seeAll")}
            </Link>
          </div>

          <div className="flex gap-2.5 overflow-x-auto no-scrollbar sm:grid sm:grid-cols-6 sm:gap-3 pb-1">
            {CATEGORY_SHORTCUTS.map((cat) => {
              const Icon = cat.Icon;
              return (
                <Link
                  key={cat.slug}
                  href={`/buyer/explore?category=${cat.slug}`}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-2xl border px-2.5 py-3.5 text-center transition-all hover:shadow-sm select-none min-w-[90px] sm:min-w-0 flex-1 group flex-shrink-0",
                    cat.cardClass
                  )}
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-1.5 transition-transform group-hover:scale-105">
                    <Icon className={cn("w-5 h-5 stroke-[2]", cat.iconClass)} aria-hidden="true" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-[#122B1D] tracking-tight leading-tight whitespace-nowrap">
                    {t(cat.labelKey)}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Fresh Today Showcase */}
        <section className="px-4 lg:px-8 mt-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-bold text-[#122B1D] flex items-center gap-1.5">
                <Sprout className="w-4 h-4 text-[#388E3C]" aria-hidden="true" />
                {t("freshToday")}
              </h2>
              <p className="text-xs text-[#526358]">{t("harvestedLast24h")}</p>
            </div>
            <Link
              href="/buyer/explore"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#122B1D] hover:text-[#1B5E20] transition-colors"
            >
              {t("exploreAll")}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {featuredProduct && (
            <div className="bg-white rounded-2xl border border-[#E5ECE7] overflow-hidden shadow-sm">
              <div className="relative aspect-[16/9] sm:aspect-[21/9] lg:aspect-[16/6] bg-[#E8F3EA]">
                <Link href={`/buyer/products/${featuredProduct.id}`} className="block w-full h-full">
                  {featuredProduct.image && !imgErrors[featuredProduct.id] ? (
                    <Image
                      src={featuredProduct.image}
                      alt={featuredProduct.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 900px"
                      className="object-cover"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [featuredProduct.id]: true }))
                      }
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#1B5E20]">
                      <Leaf className="w-10 h-10 opacity-70" />
                    </div>
                  )}
                </Link>

                {/* Overlaid Harvested Today pill */}
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 bg-white/95 backdrop-blur-xs text-[#1B5E20] text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
                  ✓ {t("harvestedToday")} • {featuredProduct.farmName || t("localFarm")}
                </span>

                {/* Overlaid Heart + Verified Badge */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleWishlist(featuredProduct)}
                    aria-label={featuredWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                    className="w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center transition-colors"
                  >
                    <Heart
                      className={cn(
                        "w-4 h-4",
                        featuredWishlisted ? "fill-red-500 text-red-500" : "text-[#526358]"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  <span
                    className="w-8 h-8 rounded-full bg-white/90 shadow-sm flex items-center justify-center text-[#1B5E20]"
                    title="Verified Farm"
                  >
                    <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </div>

              <div className="p-4 flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
                <Link href={`/buyer/products/${featuredProduct.id}`} className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <h3 className="font-bold text-[#122B1D] text-base truncate">
                      {featuredProduct.name}
                    </h3>
                    <span className="text-xs font-medium text-[#526358] flex-shrink-0">
                      {featuredProduct.unit}
                    </span>
                  </div>
                  <p className="text-xs text-[#526358] mt-0.5 truncate">
                    {featuredProduct.farmName || t("localFarm")} •{" "}
                    {featuredProduct.distanceKm ?? 1.2} km {t("away")}
                  </p>
                </Link>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-lg font-extrabold text-[#122B1D]">
                    ₹{featuredProduct.price}
                  </span>

                  {featuredQty === 0 ? (
                    <button
                      type="button"
                      onClick={() => addItem(featuredProduct, 1)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#1B5E20] hover:bg-[#144718] text-white text-xs sm:text-sm font-semibold px-4 py-2 shadow-sm transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      {t("addToCart")}
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#388E3C] text-white px-2.5 py-1.5 text-xs font-bold shadow-sm">
                      <button
                        type="button"
                        onClick={() => handleStepperDecrement(featuredProduct.id, featuredQty)}
                        aria-label={`Decrease quantity of ${featuredProduct.name}`}
                        className="w-5 h-5 rounded-full hover:bg-white/20 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[16px] text-center">{featuredQty}</span>
                      <button
                        type="button"
                        onClick={() => addItem(featuredProduct, 1)}
                        aria-label={`Increase quantity of ${featuredProduct.name}`}
                        className="w-5 h-5 rounded-full hover:bg-white/20 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Secondary Compact Produce Strip */}
          {secondaryProducts.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
              {secondaryProducts.map((product) => {
                const qty = getQty(product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-[#E5ECE7] overflow-hidden shadow-xs flex flex-col"
                  >
                    <Link
                      href={`/buyer/products/${product.id}`}
                      className="relative aspect-[4/3] bg-[#E8F3EA] block"
                    >
                      {product.image && !imgErrors[product.id] ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-cover"
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [product.id]: true }))
                          }
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#1B5E20]">
                          <Leaf className="w-7 h-7 opacity-60" />
                        </div>
                      )}
                    </Link>
                    <div className="p-3 flex-1 flex flex-col justify-between">
                      <div>
                        <Link
                          href={`/buyer/products/${product.id}`}
                          className="font-bold text-xs sm:text-sm text-[#122B1D] line-clamp-1 hover:text-[#1B5E20]"
                        >
                          {product.name}
                        </Link>
                        <p className="text-[11px] text-[#526358] truncate mt-0.5">
                          {product.distanceKm ?? 1.5} km • {product.farmName || t("localFarm")}
                        </p>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-1.5">
                        <span className="text-xs sm:text-sm font-extrabold text-[#122B1D]">
                          ₹{product.price}
                          <span className="font-normal text-[11px] text-[#526358]">
                            /{product.unit}
                          </span>
                        </span>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => addItem(product, 1)}
                            className="inline-flex items-center gap-0.5 rounded-full bg-[#388E3C] hover:bg-[#2E7D32] text-white text-[11px] font-semibold px-2.5 py-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                            {t("addShort")}
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#388E3C] text-white px-2 py-0.5 text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={() => handleStepperDecrement(product.id, qty)}
                              aria-label={`Decrease quantity of ${product.name}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span>{qty}</span>
                            <button
                              type="button"
                              onClick={() => addItem(product, 1)}
                              aria-label={`Increase quantity of ${product.name}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Value-Added Products Section */}
        {valueAddedProducts.length > 0 && (
          <section className="px-4 lg:px-8 mt-7">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-bold text-[#122B1D] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  {t("valueAddedSectionTitle")}
                </h2>
                <p className="text-xs text-[#526358] line-clamp-1">
                  {t("valueAddedSectionSubtitle")}
                </p>
              </div>
              <Link
                href="/buyer/explore?category=value-added"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#1B5E20] hover:underline flex-shrink-0"
              >
                {t("seeAll")}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {valueAddedProducts.slice(0, 4).map((product) => {
                const qty = getQty(product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-[#EAE2CE] overflow-hidden shadow-xs flex flex-col"
                  >
                    <Link
                      href={`/buyer/products/${product.id}`}
                      className="relative aspect-[4/3] bg-[#FFFBEB] block"
                    >
                      {product.image && !imgErrors[product.id] ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-cover"
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [product.id]: true }))
                          }
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#B45309]">
                          <Sparkles className="w-7 h-7 opacity-60" />
                        </div>
                      )}
                      <span className="absolute top-2 left-2 rounded-full bg-[#FEF3C7]/95 border border-[#FDE68A] px-2 py-0.5 text-[10px] font-bold text-[#78350F]">
                        {t("farmCraftedBadge")}
                      </span>
                    </Link>
                    <div className="p-3 flex-1 flex flex-col justify-between">
                      <div>
                        <Link
                          href={`/buyer/products/${product.id}`}
                          className="font-bold text-xs sm:text-sm text-[#122B1D] line-clamp-1 hover:text-[#1B5E20]"
                        >
                          {product.name}
                        </Link>
                        <p className="text-[11px] text-[#526358] truncate mt-0.5">
                          {product.packSize || `1 ${product.unit}`} • {product.farmName || t("localFarm")}
                        </p>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-1.5">
                        <span className="text-xs sm:text-sm font-extrabold text-[#122B1D]">
                          ₹{product.price}
                        </span>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => addItem(product, 1)}
                            className="inline-flex items-center gap-0.5 rounded-full bg-[#388E3C] hover:bg-[#2E7D32] text-white text-[11px] font-semibold px-2.5 py-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                            {t("addShort")}
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#388E3C] text-white px-2 py-0.5 text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={() => handleStepperDecrement(product.id, qty)}
                              aria-label={`Decrease quantity of ${product.name}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span>{qty}</span>
                            <button
                              type="button"
                              onClick={() => addItem(product, 1)}
                              aria-label={`Increase quantity of ${product.name}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Nearby Verified Farmers */}
        <section className="px-4 lg:px-8 mt-8">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-bold text-[#122B1D]">{t("nearbyLocalFarms")}</h2>
              <p className="text-xs text-[#526358]">{t("verifiedSmallholderSubtitle")}</p>
            </div>
            <Link
              href="/buyer/farmers"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1B5E20] hover:underline"
            >
              {t("allFarms")} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {farmers.slice(0, 3).map((farmer, i) => (
              <FarmerCard key={farmer.id} farmer={farmer} index={i} />
            ))}
          </div>
        </section>

        {/* Bulk Commercial Procurement Callout */}
        <section className="px-4 lg:px-8 mt-7">
          <Card className="bg-[#122B1D] text-white border-0 overflow-hidden relative rounded-2xl shadow-sm">
            <div className="absolute inset-0 opacity-20 bg-gradient-to-br from-[#1B5E20] via-transparent to-black" />
            <CardContent className="p-5 sm:p-6 relative z-10">
              <div className="flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Boxes className="w-4 h-4 text-[#86EFAC]" aria-hidden="true" />
                    <span className="text-[11px] uppercase font-extrabold tracking-wider text-[#86EFAC]">
                      {t("bulkCalloutBadge")}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold mb-1">
                    {t("bulkCalloutTitle")}
                  </h2>
                  <p className="text-white/80 text-xs max-w-md">
                    {t("bulkCalloutDesc")}
                  </p>
                </div>

                <Link
                  href={bulkHref}
                  className={buttonVariants({
                    size: "sm",
                    className:
                      "flex-shrink-0 bg-[#388E3C] hover:bg-[#2E7D32] text-white font-bold text-xs h-9 px-4 rounded-full shadow-sm",
                  })}
                >
                  {t("postBulkRequest")}
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
    </>
  );
}
