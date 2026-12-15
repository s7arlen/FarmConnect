"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Apple,
  ArrowRight,
  Check,
  ChevronDown,
  Flame,
  Leaf,
  MapPin,
  Milk,
  Search,
  Wheat,
  X,
} from "lucide-react";
import ShopFirstHeader from "@/components/home/ShopFirstHeader";
import ShopFirstProductCard from "@/components/home/ShopFirstProductCard";
import { DEMO_PRODUCTS } from "@/data/demo";
import { FARM_CLUSTER_LOCATIONS, useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";
import { calculateDistance, cn } from "@/lib/utils";
import type { Product } from "@/types/product";

type CategoryTabId = "all" | "vegetables" | "fruits" | "grains" | "spices" | "dairy";

interface CategoryTab {
  id: Exclude<CategoryTabId, "all">;
  label: string;
  matchCategories: string[];
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}

const CATEGORY_TABS: CategoryTab[] = [
  {
    id: "vegetables",
    label: "Vegetables",
    matchCategories: ["vegetables", "leafy", "roots"],
    icon: Leaf,
    iconColor: "text-[#4ADE80]",
  },
  {
    id: "fruits",
    label: "Fruits",
    matchCategories: ["fruits"],
    icon: Apple,
    iconColor: "text-rose-500",
  },
  {
    id: "grains",
    label: "Grains",
    matchCategories: ["grains"],
    icon: Wheat,
    iconColor: "text-amber-600",
  },
  {
    id: "spices",
    label: "Spices",
    matchCategories: ["herbs", "spices"],
    icon: Flame,
    iconColor: "text-red-500",
  },
  {
    id: "dairy",
    label: "Dairy",
    matchCategories: ["dairy"],
    icon: Milk,
    iconColor: "text-sky-600",
  },
];

function HarvestCrateIllustration() {
  return (
    <svg
      viewBox="0 0 88 72"
      fill="none"
      className="w-16 h-14 sm:w-20 sm:h-16 flex-shrink-0"
      aria-hidden="true"
    >
      {/* Sun rays */}
      <g stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" opacity="0.65">
        <line x1="44" y1="6" x2="44" y2="12" />
        <line x1="28" y1="10" x2="32" y2="15" />
        <line x1="60" y1="10" x2="56" y2="15" />
        <line x1="18" y1="22" x2="24" y2="24" />
        <line x1="70" y1="22" x2="64" y2="24" />
      </g>
      {/* Rising sun half-disc */}
      <path
        d="M27 36C27 26.6 34.6 19 44 19C53.4 19 61 26.6 61 36H27Z"
        fill="#FEF3C7"
        stroke="#78350F"
        strokeWidth="1.6"
      />
      {/* Leafy greens & vegetables poking above crate */}
      <circle cx="31" cy="35" r="7" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
      <circle cx="54" cy="34" r="6.5" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
      <circle cx="42" cy="36" r="7.5" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.5" />
      <path
        d="M39 29C41 26 44 26 45 29"
        stroke="#166534"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <ellipse cx="62" cy="37" rx="5.5" ry="4" fill="#FB923C" stroke="#7C2D12" strokeWidth="1.4" />
      {/* Wooden harvest crate */}
      <rect
        x="16"
        y="38"
        width="56"
        height="26"
        rx="4"
        fill="#D97706"
        stroke="#78350F"
        strokeWidth="1.8"
      />
      <line x1="16" y1="47" x2="72" y2="47" stroke="#78350F" strokeWidth="1.5" />
      <line x1="16" y1="56" x2="72" y2="56" stroke="#78350F" strokeWidth="1.5" />
      <rect
        x="22"
        y="40"
        width="6"
        height="22"
        rx="1.5"
        fill="#B45309"
        stroke="#78350F"
        strokeWidth="1.2"
      />
      <rect
        x="60"
        y="40"
        width="6"
        height="22"
        rx="1.5"
        fill="#B45309"
        stroke="#78350F"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function ShopFirstMarketplaceHome() {
  const mounted = useMounted();
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const setLocation = useLocationStore((s) => s.setLocation);
  const activeLocation = mounted ? selectedLocation : FARM_CLUSTER_LOCATIONS[0];

  const [locationOpen, setLocationOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [activeCategory, setActiveCategory] = useState<CategoryTabId>("vegetables");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!locationOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLocationOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [locationOpen]);

  useEffect(() => {
    let active = true;
    fetch("/api/products?limit=24")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.products) || data.products.length === 0) {
          return;
        }
        const apiProducts: Product[] = data.products.map(
          (p: Product & { price: string | number; mrp?: string | number }) => ({
            ...p,
            price: Number(p.price),
            mrp: p.mrp ? Number(p.mrp) : undefined,
          })
        );
        // Supplement any empty category tabs (e.g., Spices/Dairy) from DEMO_PRODUCTS
        const apiCategories = new Set(
          apiProducts.map((p) => p.category.toLowerCase())
        );
        const missingDemo = DEMO_PRODUCTS.filter(
          (demo) => !apiCategories.has(demo.category.toLowerCase())
        );
        setProducts([...apiProducts, ...missingDemo]);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const enrichedProducts = useMemo(() => {
    return products.map((product) => {
      if (
        mounted &&
        typeof product.farmerLat === "number" &&
        typeof product.farmerLng === "number"
      ) {
        return {
          ...product,
          distanceKm: calculateDistance(
            selectedLocation.latitude,
            selectedLocation.longitude,
            product.farmerLat,
            product.farmerLng
          ),
        };
      }
      return product;
    });
  }, [products, mounted, selectedLocation]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const selectedTab = CATEGORY_TABS.find((t) => t.id === activeCategory);

    return enrichedProducts.filter((product) => {
      const matchesCategory =
        !selectedTab ||
        selectedTab.matchCategories.includes(product.category.toLowerCase());
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        (product.farmName && product.farmName.toLowerCase().includes(query)) ||
        product.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [enrichedProducts, activeCategory, searchQuery]);

  function handleCategoryClick(tabId: Exclude<CategoryTabId, "all">) {
    setActiveCategory((prev) => (prev === tabId ? "all" : tabId));
  }

  return (
    <div className="w-full bg-[#F8FAF8] pb-6 lg:pb-12">
      {/* Mobile / Tablet Sticky Emerald Header */}
      <ShopFirstHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="max-w-[440px] md:max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 lg:pt-6 space-y-3.5 lg:space-y-5">
        {/* Slim Mobile Location Selector Bar (Option A) */}
        <div className="lg:hidden relative">
          <button
            type="button"
            onClick={() => setLocationOpen((prev) => !prev)}
            aria-expanded={locationOpen}
            aria-haspopup="listbox"
            aria-label="Select delivery cluster location"
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-[#E5ECE7] text-xs shadow-[0_1px_2px_rgba(16,24,40,0.02)] hover:border-[#1B5E20]/30 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin
                className="w-3.5 h-3.5 text-[#1B5E20] flex-shrink-0"
                aria-hidden="true"
              />
              <span className="text-gray-500 flex-shrink-0">Near:</span>
              <span className="font-semibold text-gray-900 truncate">
                {activeLocation.name} • {activeLocation.distance}
              </span>
            </div>
            <span className="inline-flex items-center gap-0.5 text-[#1B5E20] font-semibold flex-shrink-0">
              <span>Change</span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 transition-transform duration-150",
                  locationOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </span>
          </button>

          {locationOpen && (
            <>
              <div
                className="fixed inset-0 z-30 bg-black/20"
                onClick={() => setLocationOpen(false)}
                aria-hidden="true"
              />
              <div
                role="listbox"
                aria-label="Select farm cluster"
                className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white text-gray-900 rounded-2xl border border-[#E5ECE7] shadow-xl p-2"
              >
                <div className="px-2.5 py-1.5 mb-1 border-b border-gray-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1B5E20]">
                    Nearby Farm Clusters
                  </span>
                  <span className="text-[10px] text-gray-500">Karnataka</span>
                </div>
                <div className="space-y-0.5">
                  {FARM_CLUSTER_LOCATIONS.map((loc) => {
                    const isCurrent = loc.name === activeLocation.name;
                    return (
                      <button
                        key={loc.name}
                        type="button"
                        role="option"
                        aria-selected={isCurrent}
                        onClick={() => {
                          setLocation(loc);
                          setLocationOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs text-left transition-colors",
                          isCurrent
                            ? "bg-[#E8F3EA] text-[#1B5E20] font-semibold"
                            : "text-gray-700 hover:bg-gray-50"
                        )}
                      >
                        <span className="truncate">{loc.name}</span>
                        <span className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                          <span className="text-[11px] text-gray-500">
                            {loc.distance}
                          </span>
                          {isCurrent && (
                            <Check
                              className="w-3.5 h-3.5 text-[#1B5E20]"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Desktop Search & Quick Filter Bar */}
        <div className="hidden lg:flex items-center justify-between gap-4 bg-white border border-[#E5ECE7] rounded-2xl px-4 py-3 shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fresh vegetables, fruits, grains..."
              aria-label="Filter produce on home page"
              className="w-full h-10 bg-[#F8FAF8] border border-[#E5ECE7] rounded-xl pl-10 pr-8 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#1B5E20]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F3EA] text-[#1B5E20] font-semibold px-3 py-1.5">
              Delivering near{" "}
              {mounted ? selectedLocation.shortName : "Bantwal"} •{" "}
              {mounted ? selectedLocation.distance : "2 km"}
            </span>
          </div>
        </div>

        {/* Category Pills Strip */}
        <div
          role="tablist"
          aria-label="Produce categories"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
        >
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleCategoryClick(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-all flex-shrink-0 cursor-pointer border",
                  isSelected
                    ? "bg-[#1B5E20] text-white border-[#1B5E20] shadow-xs"
                    : "bg-white text-gray-800 border-gray-200 hover:border-[#1B5E20]/40 hover:bg-[#E8F3EA]/40"
                )}
              >
                <Icon
                  className={cn(
                    "w-3.5 h-3.5 flex-shrink-0",
                    isSelected ? "text-[#86EFAC]" : tab.iconColor
                  )}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Morning Harvest Promo Banner */}
        <section
          aria-label="Morning Harvest promotion"
          className="rounded-2xl bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shadow-sm"
        >
          <div className="min-w-0">
            <h2 className="text-[14px] sm:text-base font-bold text-[#1C1917] leading-snug">
              Morning Harvest • Direct from Farms
            </h2>
            <p className="text-[11px] sm:text-sm text-[#1C1917]/85 mt-0.5 font-medium">
              Freshly picked at dawn • Delivery within 2 hours
            </p>
          </div>
          <HarvestCrateIllustration />
        </section>

        {/* Fresh Produce Near You Grid */}
        <section aria-label="Fresh Produce Near You" className="space-y-3.5 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[17px] sm:text-xl font-bold text-gray-900 tracking-tight truncate">
                Fresh Produce Near You
              </h2>
              {activeCategory === "all" && (
                <span className="text-[11px] font-medium text-[#1B5E20] bg-[#E8F3EA] px-2 py-0.5 rounded-full">
                  All
                </span>
              )}
            </div>
            <Link
              href="/buyer/explore"
              className="text-xs sm:text-sm font-semibold text-[#1B5E20] hover:underline inline-flex items-center gap-1 whitespace-nowrap flex-shrink-0"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {filteredProducts.map((product, index) => (
                <ShopFirstProductCard
                  key={product.id}
                  product={product}
                  index={index}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-[#E5ECE7] p-8 text-center space-y-2.5">
              <p className="text-sm font-semibold text-gray-900">
                No produce matches your current filter.
              </p>
              <p className="text-xs text-[#6B7280]">
                Try clearing your search or viewing all produce categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                }}
                className="inline-flex items-center justify-center rounded-full bg-[#1B5E20] text-white text-xs font-semibold px-4 py-2 hover:bg-[#144718] transition-colors cursor-pointer"
              >
                Show All Produce
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
