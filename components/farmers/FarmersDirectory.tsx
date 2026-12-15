"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  X,
  Map,
  LayoutGrid,
  CheckCircle,
  Star,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import FarmerCard from "@/components/farmers/FarmerCard";
import EmptyState from "@/components/shared/EmptyState";
import SafeFarmerMap from "@/components/map/DynamicFarmerMap";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_FARMERS, DEMO_PRODUCTS } from "@/data/demo";
import { useLanguageStore } from "@/store/languageStore";
import { useMounted } from "@/lib/useMounted";
import { cn } from "@/lib/utils";
import type { Farmer } from "@/types/farmer";
import type { Product } from "@/types/product";

interface FarmersDirectoryProps {
  showLanguageSwitcher?: boolean;
}

function FarmersDirectoryInner({ showLanguageSwitcher = true }: FarmersDirectoryProps) {
  const searchParams = useSearchParams();
  const mounted = useMounted();
  const initialView = searchParams.get("view") === "map" ? "map" : "list";
  const [viewMode, setViewMode] = useState<"list" | "map">(initialView);
  const [query, setQuery] = useState("");
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>(DEMO_FARMERS);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const { t } = useLanguageStore();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [farmersRes, productsRes] = await Promise.all([
          fetch("/api/farmers?limit=50"),
          fetch("/api/products?limit=50"),
        ]);
        if (!active) return;
        if (farmersRes.ok) {
          const data = await farmersRes.json();
          if (Array.isArray(data.farmers) && data.farmers.length > 0) {
            setFarmers(data.farmers);
          }
        }
        if (productsRes.ok) {
          const data = await productsRes.json();
          if (Array.isArray(data.products) && data.products.length > 0) {
            setProducts(data.products);
          }
        }
      } catch {
        // Keep seeded demo records on network error
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return farmers;
    const q = query.toLowerCase();
    return farmers.filter(
      (f) =>
        f.farmName.toLowerCase().includes(q) ||
        f.ownerName?.toLowerCase().includes(q) ||
        f.address.toLowerCase().includes(q)
    );
  }, [query, farmers]);

  function getProducts(farmerId: string) {
    return products.filter((p) => p.farmerId === farmerId).map((p) => p.name);
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-brand-dark tracking-tight mb-1">
            {mounted ? t("localFarmers") : "Local Farmers"}
          </h1>
          <p className="text-brand-muted text-xs sm:text-sm">
            {mounted
              ? t("verifiedFarmersSubtitle")
              : "Verified local farmers growing with care in your community"}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {showLanguageSwitcher && <LanguageSwitcher variant="pill" />}

          <div className="flex items-center p-1 bg-brand-light rounded-xl border border-brand-border shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                viewMode === "list"
                  ? "bg-white text-brand-green shadow-sm"
                  : "text-brand-muted hover:text-brand-dark"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{mounted ? t("listView") : "List View"}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              aria-pressed={viewMode === "map"}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                viewMode === "map"
                  ? "bg-white text-brand-green shadow-sm"
                  : "text-brand-muted hover:text-brand-dark"
              )}
            >
              <Map className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{mounted ? t("mapView") : "Map View"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <Input
          placeholder={
            mounted
              ? t("searchFarmsPlaceholder")
              : "Search farms or farmers by name or place..."
          }
          aria-label="Search farms or farmers"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="w-4 h-4" aria-hidden="true" />}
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
          className="bg-white rounded-xl h-11 shadow-sm"
        />
      </div>

      {loading && farmers.length === 0 ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No farmers match your search"
          description="Try a different farm name, village, or district."
          action={{ label: "Clear Search", onClick: () => setQuery("") }}
        />
      ) : viewMode === "map" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <SafeFarmerMap
              farmers={filtered}
              selectedFarmerId={selectedFarmerId}
              onSelectFarmer={(id) => setSelectedFarmerId(id)}
              className="h-[480px] lg:h-[620px]"
            />
          </div>

          <div className="space-y-3 lg:max-h-[620px] lg:overflow-y-auto pr-1">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-brand-dark uppercase tracking-wider">
                {filtered.length} Farms in Area
              </span>
              <span className="text-[11px] text-brand-muted">Tap card to inspect</span>
            </div>

            {filtered.map((farmer) => {
              const isSelected = selectedFarmerId === farmer.id;
              const farmProducts = getProducts(farmer.id);
              return (
                <div
                  key={farmer.id}
                  className={cn(
                    "bg-white rounded-2xl border p-3.5 transition-all",
                    isSelected
                      ? "border-brand-green ring-2 ring-brand-green/20 shadow-md"
                      : "border-brand-border hover:border-brand-green/50 shadow-sm"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedFarmerId(farmer.id)}
                    className="w-full text-left flex gap-3 items-start"
                  >
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-brand-light flex-shrink-0">
                      <Image
                        src={
                          farmer.profileImage ||
                          farmer.coverImage ||
                          "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&q=80"
                        }
                        alt={farmer.farmName}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 mb-0.5">
                        <h2 className="text-sm font-bold text-brand-dark truncate">
                          {farmer.farmName}
                        </h2>
                        {farmer.verified && (
                          <CheckCircle
                            className="w-3.5 h-3.5 text-brand-green fill-brand-green/10 flex-shrink-0"
                            aria-label="Verified farm"
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-brand-muted flex items-center gap-1 truncate mb-1.5">
                        <MapPin className="w-3 h-3 text-brand-green flex-shrink-0" aria-hidden="true" />
                        <span className="truncate">{farmer.address}</span>
                      </p>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5 text-[11px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                          <span>{Number(farmer.rating).toFixed(1)}</span>
                        </div>
                        <span className="text-[10px] text-brand-muted">
                          ({farmer.reviewCount} reviews)
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="mt-2.5 pt-2.5 border-t border-brand-border/60 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-brand-muted truncate flex-1">
                      {farmProducts.length > 0
                        ? `Harvest: ${farmProducts.slice(0, 2).join(", ")}`
                        : "Fresh seasonal farm produce"}
                    </span>
                    <Link
                      href={`/buyer/farmers/${farmer.id}`}
                      className="text-[11px] font-bold text-brand-green hover:underline flex items-center gap-0.5 flex-shrink-0"
                    >
                      {mounted ? t("viewProfile") : "View Profile"}{" "}
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((farmer, i) => (
            <FarmerCard
              key={farmer.id}
              farmer={farmer}
              products={getProducts(farmer.id)}
              index={i}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FarmersDirectory(props: FarmersDirectoryProps) {
  return (
    <Suspense fallback={<PageLoader />}>
      <FarmersDirectoryInner {...props} />
    </Suspense>
  );
}
