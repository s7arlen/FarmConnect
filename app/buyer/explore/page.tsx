"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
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
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProductCard from "@/components/products/ProductCard";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_PRODUCTS } from "@/data/demo";
import { PRODUCT_CATEGORIES } from "@/data/categories";
import { useLanguageStore } from "@/store/languageStore";
import { calculateDistance } from "@/lib/utils";
import { useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";
import type { Product } from "@/types/product";

type SortValue = "nearest" | "price_asc" | "price_desc" | "newest";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  vegetables: Salad,
  fruits: Apple,
  grains: Wheat,
  leafy: Leaf,
  roots: Carrot,
  dairy: Milk,
  herbs: Flower2,
  other: Sprout,
};

function ExploreContent() {
  const searchParams = useSearchParams();
  const mounted = useMounted();
  const { t } = useLanguageStore();
  const selectedLocation = useLocationStore((s) => s.selectedLocation);

  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "all";
  const validCategory =
    urlCategory === "all" || PRODUCT_CATEGORIES.some((c) => c.id === urlCategory)
      ? urlCategory
      : "all";

  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(urlSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(validCategory);
  const [selectedSort, setSelectedSort] = useState<SortValue>("newest");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setQuery(searchParams.get("search") || "");
    const cat = searchParams.get("category") || "all";
    setSelectedCategory(
      cat === "all" || PRODUCT_CATEGORIES.some((c) => c.id === cat) ? cat : "all"
    );
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      try {
        const res = await fetch("/api/products?limit=50");
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.products) && data.products.length > 0) {
            const normalized: Product[] = data.products.map((p: Product & { price: string | number; createdAt: string | Date; updatedAt?: string | Date; farmerLat?: number | null; farmerLng?: number | null }) => ({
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
            }));
            setProducts(normalized);
          }
        }
      } catch {
        // Keep seeded demo catalog on network error
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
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
    { value: "nearest", label: mounted ? t("sortNearest") : "Nearest" },
    { value: "price_asc", label: mounted ? t("sortPriceAsc") : "Price: Low to High" },
    { value: "price_desc", label: mounted ? t("sortPriceDesc") : "Price: High to Low" },
    { value: "newest", label: mounted ? t("sortNewest") : "Recently Harvested" },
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
        results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return results;
  }, [availableProducts, query, selectedCategory, selectedSort, maxPrice]);

  function clearFilters() {
    setQuery("");
    setSelectedCategory("all");
    setSelectedSort("newest");
    setMaxPrice(null);
  }

  const hasActiveFilters = query || selectedCategory !== "all" || maxPrice !== null;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">
            {mounted ? t("explore") : "Explore"}
          </h1>
          <p className="text-brand-muted text-sm">
            {mounted ? t("freshToday") : "Fresh Today"} — {mounted ? t("directFromFarm") : "Direct from farm"}
          </p>
        </div>

        <Link
          href="/buyer/farmers?view=map"
          className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-light text-brand-green border border-brand-green/20 hover:bg-brand-green hover:text-white transition-all text-xs font-bold shadow-sm"
        >
          <Map className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{mounted ? t("mapView") : "Map View"}</span>
        </Link>
      </div>

      {/* Search + Filters + Sort Bar */}
      <div className="flex flex-wrap sm:flex-nowrap gap-2.5 sm:gap-3 mb-4">
        <div className="w-full sm:flex-1">
          <Input
            placeholder={mounted ? t("searchPlaceholder") : "Search fresh vegetables, fruits, grains..."}
            aria-label="Search produce"
            leftIcon={<Search className="w-4 h-4 text-brand-muted" aria-hidden="true" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="bg-white"
            rightIcon={
              query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="p-0.5 text-brand-muted hover:text-brand-text"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : undefined
            }
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            className="gap-2 flex-shrink-0 bg-white"
          >
            <SlidersHorizontal className="w-4 h-4 text-brand-green" aria-hidden="true" />
            <span>Filters</span>
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-brand-green" aria-hidden="true" />
            )}
          </Button>
          <Select
            value={selectedSort}
            onValueChange={(v) => setSelectedSort(v as SortValue)}
          >
            <SelectTrigger className="flex-1 sm:w-[175px] bg-white" aria-label="Sort produce">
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
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-brand-border rounded-xl p-5 mb-5 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-brand-text text-base">Price Range Filter</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-brand-green hover:underline font-bold"
              >
                {mounted ? t("clearFilters") : "Clear Filters"}
              </button>
            )}
          </div>

          <div>
            <span className="text-sm font-medium text-brand-text block mb-2">
              Max Price per unit (₹)
            </span>
            <div className="flex flex-wrap gap-2">
              {[40, 80, 120, 200].map((price) => (
                <button
                  key={price}
                  type="button"
                  onClick={() => setMaxPrice(maxPrice === price ? null : price)}
                  aria-pressed={maxPrice === price}
                  className={`px-3 py-1.5 rounded-lg text-sm border font-medium transition-colors ${
                    maxPrice === price
                      ? "bg-brand-green text-white border-brand-green shadow-sm"
                      : "border-brand-border text-brand-muted hover:border-brand-green bg-zinc-50"
                  }`}
                >
                  ₹{price}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Categories Filter Bar */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1 scrollbar-hide py-1">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          aria-pressed={selectedCategory === "all"}
          className={`flex-shrink-0 flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all ${
            selectedCategory === "all"
              ? "bg-brand-green text-white border-brand-green shadow-sm"
              : "bg-white border-slate-200 text-slate-700 hover:border-brand-green hover:text-brand-green shadow-sm"
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{mounted ? t("allCategories") : "All Categories"}</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
              selectedCategory === "all"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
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
              className={`flex-shrink-0 flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all ${
                isSelected
                  ? "bg-brand-green text-white border-brand-green shadow-sm"
                  : "bg-white border-slate-200 text-slate-700 hover:border-brand-green hover:text-brand-green shadow-sm"
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{categoryLabel(cat.id, cat.label)}</span>
              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-brand-muted font-medium">
          Showing <span className="font-bold text-brand-text">{filtered.length}</span> fresh products
        </p>
      </div>

      {/* Product Grid */}
      {loading && products.length === 0 ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-8 h-8" />}
          title="No produce found"
          description="Try clearing your filters or searching for something else."
          action={{ label: mounted ? t("clearFilters") : "Clear Filters", onClick: clearFilters }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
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
