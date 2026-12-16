"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Apple,
  ArrowRight,
  Check,
  ChevronDown,
  Flame,
  Leaf,
  LogOut,
  MapPin,
  Milk,
  Search,
  ShoppingCart,
  Sun,
  Wheat,
  X,
} from "lucide-react";
import ShopFirstHeader from "@/components/home/ShopFirstHeader";
import ShopFirstProductCard from "@/components/home/ShopFirstProductCard";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { EmeraldTopographicBackdrop } from "@/components/shared/EmeraldTopographicBackdrop";
import { DEMO_PRODUCTS } from "@/data/demo";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { FARM_CLUSTER_LOCATIONS, useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";
import { calculateDistance, cn } from "@/lib/utils";
import { toast } from "sonner";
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
    iconColor: "text-[#1B5E20]",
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

export default function ShopFirstMarketplaceHome() {
  const router = useRouter();
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const cartItems = useCartStore((s) => s.items);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const setLocation = useLocationStore((s) => s.setLocation);

  const activeUser = mounted ? user : null;
  const activeLocation = mounted ? selectedLocation : FARM_CLUSTER_LOCATIONS[0];
  const activeCartCount = mounted
    ? cartItems.reduce((sum, entry) => sum + entry.quantity, 0)
    : 0;

  const [locationOpen, setLocationOpen] = useState(false);
  const [desktopLocationOpen, setDesktopLocationOpen] = useState(false);
  const desktopLocRef = useRef<HTMLDivElement>(null);

  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [activeCategory, setActiveCategory] = useState<CategoryTabId>("vegetables");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!locationOpen && !desktopLocationOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLocationOpen(false);
        setDesktopLocationOpen(false);
      }
    }
    function onMouseDown(e: MouseEvent) {
      if (
        desktopLocationOpen &&
        desktopLocRef.current &&
        !desktopLocRef.current.contains(e.target as Node)
      ) {
        setDesktopLocationOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [locationOpen, desktopLocationOpen]);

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

  function handleDesktopSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/buyer/explore?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/buyer/explore");
    }
  }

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

  const dashboardHref =
    activeUser?.role === "FARMER"
      ? "/farmer/dashboard"
      : activeUser?.role === "ADMIN"
      ? "/admin/dashboard"
      : activeUser?.role === "BULK_BUYER"
      ? "/bulk-buyer/dashboard"
      : "/buyer/dashboard";

  return (
    <div className="w-full bg-[#FAF8F3] pb-16">
      {/* Mobile / Tablet Sticky Emerald Header (< 1024px) */}
      <ShopFirstHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Desktop Single-Row Sticky Top Navigation Bar (>= 1024px) */}
      <header className="hidden lg:block sticky top-0 z-40 bg-white border-b border-[#E5ECE7]">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-[68px] flex items-center justify-between gap-4">
          {/* Left Group: Brand + Sage Location Pill + Pill Search */}
          <div className="flex items-center gap-3 xl:gap-4 min-w-0">
            <Link
              href={activeUser ? dashboardHref : "/?guest=1"}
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
                <span className="text-[9.5px] font-bold tracking-wider uppercase text-[#526358] mt-1 leading-none">
                  Local Farm Market
                </span>
              </div>
            </Link>

            {/* Location Pill Selector */}
            <div className="relative flex-shrink-0" ref={desktopLocRef}>
              <button
                type="button"
                onClick={() => setDesktopLocationOpen((prev) => !prev)}
                aria-expanded={desktopLocationOpen}
                aria-haspopup="listbox"
                className="inline-flex items-center gap-1.5 bg-[#E8F3EA] hover:bg-[#DCEEE0] text-[#1B5E20] text-xs font-semibold px-3 py-1.5 rounded-full transition-colors whitespace-nowrap cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                <span>
                  Near: {activeLocation.shortName} • {activeLocation.distance}
                </span>
              </button>

              {desktopLocationOpen && (
                <div
                  role="listbox"
                  aria-label="Select farm cluster"
                  className="absolute left-0 top-full mt-2 w-64 bg-white rounded-2xl border border-[#E5ECE7] shadow-xl p-2 z-50"
                >
                  <div className="px-2.5 py-1.5 mb-1 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1B5E20]">
                      Nearby Farm Clusters
                    </span>
                    <span className="text-[10px] text-[#526358]">Karnataka</span>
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
                            setDesktopLocationOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer",
                            isCurrent
                              ? "bg-[#E8F3EA] text-[#1B5E20] font-semibold"
                              : "text-[#122B1D] hover:bg-[#F3F9F4]"
                          )}
                        >
                          <span className="truncate">{loc.name}</span>
                          <span className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                            <span className="text-[11px] text-[#526358]">
                              {loc.distance}
                            </span>
                            {isCurrent && (
                              <Check className="w-3.5 h-3.5 text-[#1B5E20]" aria-hidden="true" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Pill Search Input */}
            <form
              onSubmit={handleDesktopSearchSubmit}
              className="relative w-64 xl:w-80 flex-shrink-0"
            >
              <Search
                className="w-4 h-4 text-[#526358] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search fresh vegetables, fruits, grains..."
                aria-label="Search fresh vegetables, fruits, grains"
                className="w-full rounded-full bg-[#F8FAF8] border border-[#DCE5DF] pl-10 pr-8 py-2 text-sm text-[#122B1D] placeholder:text-[#6B7C72] focus:bg-white focus:border-[#1B5E20] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#526358] hover:text-[#122B1D]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </form>
          </div>

          {/* Center Links */}
          <nav
            aria-label="Storefront navigation"
            className="flex items-center gap-5 xl:gap-7 flex-shrink-0"
          >
            <Link
              href="/buyer/explore"
              className="text-sm font-medium text-[#122B1D] hover:text-[#1B5E20] transition-colors whitespace-nowrap"
            >
              Explore
            </Link>
            <Link
              href="/farmers"
              className="text-sm font-medium text-[#122B1D] hover:text-[#1B5E20] transition-colors whitespace-nowrap"
            >
              Farmers
            </Link>
            <Link
              href="/how-it-works"
              className="text-sm font-medium text-[#122B1D] hover:text-[#1B5E20] transition-colors whitespace-nowrap"
            >
              How It Works
            </Link>
          </nav>

          {/* Right Auth & Cart Actions */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {activeUser ? (
              <>
                <Link
                  href={dashboardHref}
                  className="rounded-full bg-[#1B5E20] hover:bg-[#144718] text-white text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="p-2 rounded-full text-[#526358] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-[#122B1D] hover:text-[#1B5E20] px-2 py-1.5 transition-colors whitespace-nowrap"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-[#1B5E20] hover:bg-[#144718] text-white text-sm font-semibold px-5 py-2 transition-colors whitespace-nowrap shadow-xs"
                >
                  Register
                </Link>
              </>
            )}

            <Link
              href="/buyer/cart"
              aria-label="View shopping cart"
              className="relative p-2 rounded-full hover:bg-[#F3F9F4] text-[#122B1D] transition-colors"
            >
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
              {activeCartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-[#388E3C] text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 ring-2 ring-white">
                  {activeCartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-3 lg:pt-6 space-y-5">
        {/* Slim Mobile Location Selector Bar (< 1024px) */}
        <div className="lg:hidden relative">
          <button
            type="button"
            onClick={() => setLocationOpen((prev) => !prev)}
            aria-expanded={locationOpen}
            aria-haspopup="listbox"
            aria-label="Select delivery cluster location"
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-[#E5ECE7] text-xs shadow-xs hover:border-[#1B5E20]/30 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin
                className="w-3.5 h-3.5 text-[#1B5E20] flex-shrink-0"
                aria-hidden="true"
              />
              <span className="text-[#526358] flex-shrink-0">Near:</span>
              <span className="font-semibold text-[#122B1D] truncate">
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
                className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white text-[#122B1D] rounded-2xl border border-[#E5ECE7] shadow-xl p-2"
              >
                <div className="px-2.5 py-1.5 mb-1 border-b border-gray-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1B5E20]">
                    Nearby Farm Clusters
                  </span>
                  <span className="text-[10px] text-[#526358]">Karnataka</span>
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
                            : "text-[#122B1D] hover:bg-[#F3F9F4]"
                        )}
                      >
                        <span className="truncate">{loc.name}</span>
                        <span className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                          <span className="text-[11px] text-[#526358]">
                            {loc.distance}
                          </span>
                          {isCurrent && (
                            <Check className="w-3.5 h-3.5 text-[#1B5E20]" aria-hidden="true" />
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

        {/* Editorial Split-Hero Banner */}
        <section
          aria-label="Morning Harvest direct from local farms"
          className="rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 shadow-sm border border-[#E5ECE7]"
        >
          {/* Left Emerald Panel */}
          <div className="bg-[#1B5E20] p-6 sm:p-8 lg:p-10 flex flex-col justify-center relative overflow-hidden">
            <EmeraldTopographicBackdrop idPrefix="desktop-split-hero" />

            <div className="relative z-10 flex flex-col">
              <span className="bg-[#F59E0B] text-[#122B1D] text-[11px] sm:text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full inline-flex items-center gap-1.5 w-fit shadow-xs">
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                MORNING HARVEST • PICKED AT DAWN
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-white leading-[1.12] tracking-tight mt-4">
                Fresh Produce Direct from Local Farms
              </h1>

              <p className="text-white/90 text-sm sm:text-base leading-relaxed mt-3.5 max-w-md">
                Hand-picked at daybreak by local growers near{" "}
                {activeLocation.shortName}, delivered to your doorstep within
                hours. 100% direct, zero commission.
              </p>

              <Link
                href="/buyer/explore"
                className="mt-6 bg-white hover:bg-[#F3F9F4] text-[#122B1D] font-semibold text-sm px-6 py-3 rounded-full inline-flex items-center gap-2 w-fit shadow-sm transition-colors"
              >
                <span>Explore Harvest</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Sunlit Harvest Photography Panel */}
          <div className="relative min-h-[240px] sm:min-h-[280px] lg:min-h-[336px] bg-[#E8F3EA]">
            <Image
              src="/images/hero-harvest-crates.jpg"
              alt="Rustic wooden harvest crates overflowing with vine tomatoes, carrots, leafy greens, cucumbers, bell peppers, and red onions on a farm truck bed"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </section>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Produce categories"
          className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5 pt-1"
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
                  "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 cursor-pointer border",
                  isSelected
                    ? "bg-[#1B5E20] text-white border-[#1B5E20] shadow-xs"
                    : "bg-white text-[#122B1D] border-[#DCE5DF] hover:border-[#1B5E20]"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 flex-shrink-0",
                    isSelected ? "text-[#86EFAC]" : tab.iconColor
                  )}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Fresh Produce Near You Grid */}
        <section aria-label="Fresh Produce Near You" className="pt-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-xl font-bold text-[#122B1D] tracking-tight truncate">
                Fresh Produce Near You
              </h2>
              {activeCategory === "all" && (
                <span className="text-[11px] font-semibold text-[#1B5E20] bg-[#E8F3EA] px-2.5 py-0.5 rounded-full">
                  All
                </span>
              )}
            </div>
            <Link
              href="/buyer/explore"
              className="text-sm font-semibold text-[#1B5E20] hover:underline inline-flex items-center gap-1 whitespace-nowrap flex-shrink-0"
            >
              <span>See All</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 mt-4">
              {filteredProducts.map((product, index) => (
                <ShopFirstProductCard
                  key={product.id}
                  product={product}
                  index={index}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-[#E5ECE7] p-8 text-center space-y-2.5 mt-4">
              <p className="text-sm font-semibold text-[#122B1D]">
                No produce matches your current filter.
              </p>
              <p className="text-xs text-[#526358]">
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
