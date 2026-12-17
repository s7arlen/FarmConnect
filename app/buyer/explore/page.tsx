"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Search,
  SlidersHorizontal,
  X,
  Map,
  LayoutGrid,
  Salad,
  Apple,
  Wheat,
  Leaf,
  Carrot,
  Milk,
  Flower2,
  Sprout,
  Heart,
  Plus,
  Minus,
  Sparkles,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { EmeraldTopographicBackdrop } from "@/components/shared/EmeraldTopographicBackdrop";
import SafeFarmerMap from "@/components/map/DynamicFarmerMap";
import { DEMO_PRODUCTS, DEMO_FARMERS } from "@/data/demo";
import { PRODUCT_CATEGORIES } from "@/data/categories";
import { useTranslation } from "@/store/languageStore";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { calculateDistance, cn } from "@/lib/utils";
import { useLocationStore } from "@/store/locationStore";
import type { Product } from "@/types/product";
import type { Farmer } from "@/types/farmer";

type SortValue = "nearest" | "price_asc" | "price_desc" | "newest";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  vegetables: Salad,
  fruits: Apple,
  grains: Wheat,
  leafy: Leaf,
  roots: Carrot,
  dairy: Milk,
  herbs: Flower2,
  "value-added": Sparkles,
  other: Sprout,
};

function ExploreContent() {
  const searchParams = useSearchParams();
  const { t, mounted } = useTranslation();
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "all";
  const urlFilters = searchParams.get("filters") === "1";
  const validCategory =
    urlCategory === "all" || PRODUCT_CATEGORIES.some((c) => c.id === urlCategory)
      ? urlCategory
      : "all";

  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [farmers, setFarmers] = useState<Farmer[]>(DEMO_FARMERS);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(urlSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(validCategory);
  const [selectedSort, setSelectedSort] = useState<SortValue>("newest");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(urlFilters);
  const [mapView, setMapView] = useState(false);
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setQuery(searchParams.get("search") || "");
    const cat = searchParams.get("category") || "all";
    setSelectedCategory(
      cat === "all" || PRODUCT_CATEGORIES.some((c) => c.id === cat) ? cat : "all"
    );
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const [prodRes, valueAddedRes, farmRes] = await Promise.all([
          fetch("/api/products?limit=50"),
          fetch("/api/products?category=value-added&limit=12"),
          fetch("/api/farmers?limit=30"),
        ]);
        if (!active) return;
        const rawRows: Array<
          Product & {
            price: string | number;
            createdAt: string | Date;
            updatedAt?: string | Date;
            farmerLat?: number | null;
            farmerLng?: number | null;
          }
        > = [];
        if (prodRes.ok) {
          const data = await prodRes.json();
          if (Array.isArray(data.products)) rawRows.push(...data.products);
        }
        if (valueAddedRes.ok) {
          const vData = await valueAddedRes.json();
          if (Array.isArray(vData.products)) rawRows.push(...vData.products);
        }
        if (rawRows.length > 0) {
          const deduped = new globalThis.Map<string, Product>();
          for (const p of rawRows) {
            if (!deduped.has(p.id)) {
              deduped.set(p.id, {
                ...p,
                price: Number(p.price),
                createdAt: new Date(p.createdAt),
                updatedAt: new Date(p.updatedAt || p.createdAt),
                distanceKm:
                  typeof p.farmerLat === "number" && typeof p.farmerLng === "number"
                    ? calculateDistance(
                        selectedLocation.latitude,
                        selectedLocation.longitude,
                        p.farmerLat,
                        p.farmerLng
                      )
                    : p.distanceKm,
              });
            }
          }
          const normalized = Array.from(deduped.values());
          const apiCategories = new Set(
            normalized.map((p) => p.category.toLowerCase())
          );
          const missingDemo = DEMO_PRODUCTS.filter(
            (demo) => !apiCategories.has(demo.category.toLowerCase())
          );
          setProducts([...normalized, ...missingDemo]);
        }
        if (farmRes.ok) {
          const fData = await farmRes.json();
          if (Array.isArray(fData.farmers) && fData.farmers.length > 0) {
            setFarmers(fData.farmers);
          }
        }
      } catch {
        // Keep seeded demo catalog on network error
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCatalog();
    return () => {
      active = false;
    };
  }, [selectedLocation.latitude, selectedLocation.longitude]);

  const availableProducts = useMemo(
    () => products.filter((p) => p.status !== "UNAVAILABLE" && p.quantity > 0),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: availableProducts.length };
    PRODUCT_CATEGORIES.forEach((c) => {
      counts[c.id] = availableProducts.filter((p) => p.category === c.id).length;
    });
    return counts;
  }, [availableProducts]);

  const sortOptions = [
    { value: "newest", label: mounted ? t("sortNewest") : "Recently Harvested" },
    { value: "nearest", label: mounted ? t("sortNearest") : "Nearest First" },
    { value: "price_asc", label: mounted ? t("sortPriceAsc") : "Price: Low to High" },
    { value: "price_desc", label: mounted ? t("sortPriceDesc") : "Price: High to Low" },
  ];

  const categoryLabel = (id: string, fallback: string) => {
    if (!mounted) return fallback;
    const keyMap: Record<string, Parameters<typeof t>[0]> = {
      vegetables: "vegetables",
      fruits: "fruits",
      grains: "grains",
      leafy: "leafy",
      roots: "roots",
      dairy: "dairy",
      herbs: "herbs",
      "value-added": "valueAddedShort",
      other: "other",
    };
    return keyMap[id] ? t(keyMap[id]) : fallback;
  };

  const filtered = useMemo(() => {
    let results = [...availableProducts];

    if (query.trim()) {
      const q = query.toLowerCase();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.farmName?.toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== "all") {
      results = results.filter((p) => p.category === selectedCategory);
    }

    if (maxPrice !== null) {
      results = results.filter((p) => p.price <= maxPrice);
    }

    switch (selectedSort) {
      case "nearest":
        results.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
        break;
      case "price_asc":
        results.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        results.sort((a, b) => b.price - a.price);
        break;
      case "newest":
      default:
        results.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }

    return results;
  }, [availableProducts, query, selectedCategory, selectedSort, maxPrice]);

  function clearFilters() {
    setQuery("");
    setSelectedCategory("all");
    setSelectedSort("newest");
    setMaxPrice(null);
  }

  function getQty(productId: string) {
    if (!mounted) return 0;
    return cartItems.find((i) => i.product.id === productId)?.quantity ?? 0;
  }

  function isWishlisted(productId: string) {
    if (!mounted) return false;
    return wishlistItems.some((item) => item.id === productId);
  }

  function handleStepperDecrement(productId: string, currentQty: number) {
    if (currentQty <= 1) {
      removeItem(productId);
    } else {
      updateQuantity(productId, currentQty - 1);
    }
  }

  const hasActiveFilters = query || selectedCategory !== "all" || maxPrice !== null;

  return (
    <div className="min-h-full bg-[#F8FAF8] pb-24 lg:pb-12">
      <div className="w-full max-w-[440px] mx-auto lg:max-w-6xl">
        {/* Topographic Deep-Emerald Header */}
        <header className="relative w-full bg-[#1B5E20] text-white overflow-hidden px-4 lg:px-8 pt-[max(env(safe-area-inset-top),0.85rem)] pb-5 lg:rounded-b-3xl shadow-sm">
          <EmeraldTopographicBackdrop idPrefix="buyer-explore" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/buyer/dashboard"
                aria-label="Back to Buyer Dashboard"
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
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-tight truncate">
                  {t("exploreProduce")}
                </h1>
                <p className="text-xs font-medium text-white/85 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#86EFAC]" aria-hidden="true" />
                  {t("freshToday")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMapView((prev) => !prev)}
              aria-pressed={mapView}
              className="inline-flex items-center gap-1.5 bg-[#F59E0B] hover:bg-[#D97706] text-[#122B1D] font-bold text-xs px-3.5 py-2 rounded-full shadow-sm transition-colors flex-shrink-0"
            >
              {mapView ? (
                <>
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t("gridView")}</span>
                </>
              ) : (
                <>
                  <Map className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t("mapView")}</span>
                </>
              )}
            </button>
          </div>

          {/* Search Pill Bar */}
          <div className="relative z-10 mt-4">
            <div className="bg-white rounded-full px-4 py-2.5 flex items-center gap-2.5 shadow-sm border border-white/20 focus-within:ring-2 focus-within:ring-[#F59E0B]/70">
              <Search className="w-4 h-4 text-[#526358] flex-shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mounted
                    ? t("searchPlaceholder")
                    : "Search fresh vegetables, fruits, grains..."
                }
                aria-label="Search produce"
                className="w-full bg-transparent text-sm text-[#122B1D] placeholder:text-[#6B7C72] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="p-0.5 rounded-full hover:bg-gray-100 text-[#526358]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <span className="h-5 w-px bg-[#E5ECE7]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                aria-expanded={showFilters}
                aria-label="Toggle price filters"
                className={cn(
                  "relative p-1 rounded-full transition-colors flex-shrink-0",
                  showFilters || maxPrice !== null
                    ? "bg-[#E8F3EA] text-[#1B5E20]"
                    : "hover:bg-[#E8F3EA] text-[#526358] hover:text-[#1B5E20]"
                )}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                {maxPrice !== null && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#1B5E20]" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Expandable Price Range Panel */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-4 lg:mx-8 mt-4 bg-white border border-[#E5ECE7] rounded-2xl p-4 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[#122B1D] text-sm">{t("maxPriceFilter")}</h2>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs text-[#1B5E20] hover:underline font-bold"
                >
                  {mounted ? t("clearFilters") : "Clear Filters"}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {[40, 80, 120, 200].map((price) => (
                <button
                  key={price}
                  type="button"
                  onClick={() => setMaxPrice(maxPrice === price ? null : price)}
                  aria-pressed={maxPrice === price}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                    maxPrice === price
                      ? "bg-[#1B5E20] text-white border-[#1B5E20]"
                      : "bg-[#F8FAF8] border-[#DCE5DF] text-[#122B1D] hover:border-[#1B5E20]"
                  )}
                >
                  {t("underPrice")} ₹{price}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Horizontal Category Filter Pills */}
        <div className="px-4 lg:px-8 pt-4 flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            aria-pressed={selectedCategory === "all"}
            className={cn(
              "flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all",
              selectedCategory === "all"
                ? "bg-[#1B5E20] text-white border-[#1B5E20] shadow-xs"
                : "bg-white border-[#DCE5DF] text-[#122B1D] hover:border-[#1B5E20]"
            )}
          >
            <span>{mounted ? t("allCategories") : "All Categories"}</span>
            <span
              className={cn(
                "text-[11px] px-1.5 py-0.5 rounded-full font-bold",
                selectedCategory === "all"
                  ? "bg-white/20 text-white"
                  : "bg-[#F1F5F2] text-[#526358]"
              )}
            >
              {categoryCounts.all}
            </span>
          </button>

          {PRODUCT_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || Sprout;
            const count = categoryCounts[cat.id] || 0;
            const isSelected = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                aria-pressed={isSelected}
                className={cn(
                  "flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all",
                  isSelected
                    ? "bg-[#1B5E20] text-white border-[#1B5E20] shadow-xs"
                    : "bg-white border-[#DCE5DF] text-[#122B1D] hover:border-[#1B5E20]"
                )}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{categoryLabel(cat.id, cat.label)}</span>
                {count > 0 && (
                  <span
                    className={cn(
                      "text-[11px] px-1.5 py-0.5 rounded-full font-bold",
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-[#F1F5F2] text-[#526358]"
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sort & Product Count Row */}
        <div className="px-4 lg:px-8 mt-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Select
              value={selectedSort}
              onValueChange={(v) => setSelectedSort(v as SortValue)}
            >
              <SelectTrigger
                className="border-0 bg-transparent shadow-none p-0 h-auto w-auto text-sm font-bold text-[#122B1D] gap-1.5 focus:ring-0"
                aria-label="Sort produce"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs sm:text-sm text-[#526358] truncate">
              • {filtered.length} {t("freshProductsCount")}
            </span>
          </div>

          <Link
            href="/buyer/farmers?view=map"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E20] hover:underline flex-shrink-0"
          >
            {t("fullFarmDirectory")} →
          </Link>
        </div>

        {/* Interactive Map Discovery Mode vs 2-Col / 4-Col Produce Grid */}
        {mapView ? (
          <div className="px-4 lg:px-8 mt-4 space-y-4">
            <SafeFarmerMap
              farmers={farmers}
              selectedFarmerId={selectedFarmerId}
              onSelectFarmer={(id) => setSelectedFarmerId(id)}
              className="h-[380px] sm:h-[460px] rounded-2xl overflow-hidden border border-[#E5ECE7] shadow-sm"
            />
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#526358]">
                {farmers.length} {t("farmsFound")}
              </p>
              <Link
                href="/buyer/farmers?view=map"
                className="text-xs font-bold text-[#1B5E20] hover:underline"
              >
                {t("openFullFarmerMap")} →
              </Link>
            </div>
          </div>
        ) : loading && products.length === 0 ? (
          <div className="px-4 lg:px-8 mt-6">
            <PageLoader />
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 lg:px-8 mt-6">
            <EmptyState
              icon={<Search className="w-8 h-8" />}
              title={t("noProduceFound")}
              description={t("noProduceFoundDesc")}
              action={{
                label: t("clearFilters"),
                onClick: clearFilters,
              }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 px-4 lg:px-8 mt-3.5">
            {filtered.map((product) => {
              const qty = getQty(product.id);
              const wishlisted = isWishlisted(product.id);
              const distanceLabel =
                typeof product.distanceKm === "number"
                  ? `${product.distanceKm.toFixed(1)} km`
                  : "1.2 km";

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-[#E5ECE7] overflow-hidden shadow-xs flex flex-col hover:border-[#1B5E20]/40 transition-colors"
                >
                  <div className="relative aspect-[4/3] bg-[#E8F3EA]">
                    <Link
                      href={`/buyer/products/${product.id}`}
                      className="block w-full h-full"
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
                          <Leaf className="w-8 h-8 opacity-65" />
                        </div>
                      )}
                    </Link>

                    <span className="absolute top-2 left-2 inline-flex items-center gap-0.5 bg-white/95 text-[#1B5E20] text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-xs">
                      ✓ {t("harvestedToday")}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      aria-label={
                        wishlisted
                          ? `Remove ${product.name} from wishlist`
                          : `Save ${product.name} to wishlist`
                      }
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center transition-colors"
                    >
                      <Heart
                        className={cn(
                          "w-3.5 h-3.5",
                          wishlisted ? "fill-red-500 text-red-500" : "text-[#526358]"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <Link
                        href={`/buyer/products/${product.id}`}
                        className="font-bold text-sm text-[#122B1D] line-clamp-1 hover:text-[#1B5E20]"
                      >
                        {product.name}
                      </Link>
                      <p className="text-[11px] text-[#526358] mt-0.5 truncate">
                        {distanceLabel} • {product.farmName || "Local Farm"}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-1.5">
                      <span className="text-sm font-extrabold text-[#122B1D]">
                        ₹{product.price}
                        <span className="text-[11px] font-normal text-[#526358]">
                          {" "}
                          / {product.unit}
                        </span>
                      </span>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => addItem(product, 1)}
                          className="inline-flex items-center gap-0.5 rounded-full bg-[#388E3C] hover:bg-[#2E7D32] text-white text-xs font-semibold px-3 py-1.5 shadow-xs transition-colors flex-shrink-0"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                          {t("addShort")}
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#388E3C] text-white px-2.5 py-1 text-xs font-bold shadow-xs flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStepperDecrement(product.id, qty)}
                            aria-label={`Decrease quantity of ${product.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="min-w-[12px] text-center">{qty}</span>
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
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ExploreContent />
    </Suspense>
  );
}
