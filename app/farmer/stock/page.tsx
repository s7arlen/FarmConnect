"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Layers } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import StockStepper, { type StockProduct } from "@/components/farmer/StockStepper";
import { useAuthStore } from "@/store/authStore";
import { DEMO_PRODUCTS } from "@/data/demo";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function FarmerStockPage() {
  const user = useAuthStore((s) => s.user);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"ALL" | "AVAILABLE" | "LIMITED" | "UNAVAILABLE">("ALL");
  const [products, setProducts] = useState<StockProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadStock() {
      const fallbackId = user?.farmerId || "demo-farmer-1";
      try {
        let activeFarmerId = fallbackId;
        const profileRes = await fetch("/api/farmers/profile");
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData.farmer?.id) {
            activeFarmerId = profileData.farmer.id;
          }
        }

        const prodRes = await fetch(
          `/api/products?farmerId=${encodeURIComponent(activeFarmerId)}&limit=50`
        );
        if (cancelled) return;

        if (prodRes.ok) {
          const prodData = await prodRes.json();
          const list = Array.isArray(prodData.products) ? prodData.products : [];
          setProducts(
            list.map((p: StockProduct) => ({
              id: p.id,
              name: p.name,
              category: p.category,
              price: Number(p.price),
              quantity: Number(p.quantity),
              unit: p.unit,
              image: p.image,
              status: p.status,
              harvestDate: p.harvestDate,
            }))
          );
        } else {
          toast.error("Failed to load stock");
        }
      } catch {
        if (cancelled) return;
        if (fallbackId === "demo-farmer-1") {
          setProducts(
            DEMO_PRODUCTS.filter((p) => p.farmerId === fallbackId).map((p) => ({
              id: p.id,
              name: p.name,
              category: p.category,
              price: p.price,
              quantity: p.quantity,
              unit: p.unit,
              image: p.image,
              status: p.status as "AVAILABLE" | "LIMITED" | "UNAVAILABLE",
              harvestDate: p.harvestDate,
            }))
          );
        } else {
          toast.error("Network error while loading stock");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadStock();
    return () => {
      cancelled = true;
    };
  }, [user?.farmerId]);

  function handleProductUpdated(updated: StockProduct) {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  const filtered = products.filter((p) => {
    const matchesQuery =
      !query ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase());

    const matchesTab = activeTab === "ALL" ? true : p.status === activeTab;
    return matchesQuery && matchesTab;
  });

  const availableCount = products.filter((p) => p.status === "AVAILABLE").length;
  const limitedCount = products.filter((p) => p.status === "LIMITED").length;
  const outCount = products.filter((p) => p.status === "UNAVAILABLE").length;

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark tracking-tight">Stock Management</h1>
          <p className="text-xs text-brand-muted mt-0.5">
            Tap + and − to adjust live inventory and prevent overselling
          </p>
        </div>
        <Link
          href="/farmer/products/add"
          className={cn(
            buttonVariants({ size: "sm" }),
            "gap-1.5 bg-brand-green hover:bg-brand-dark text-white font-semibold rounded-xl h-9"
          )}
        >
          <Plus className="w-4 h-4" />
          Add New Crop
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar mb-4 pb-1">
        <button
          type="button"
          aria-pressed={activeTab === "ALL"}
          onClick={() => setActiveTab("ALL")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === "ALL"
              ? "bg-brand-dark text-white shadow-sm"
              : "bg-white text-brand-muted hover:bg-brand-light border border-brand-border"
          }`}
        >
          All ({products.length})
        </button>

        <button
          type="button"
          aria-pressed={activeTab === "AVAILABLE"}
          onClick={() => setActiveTab("AVAILABLE")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === "AVAILABLE"
              ? "bg-brand-green text-white shadow-sm"
              : "bg-white text-brand-muted hover:bg-brand-light border border-brand-border"
          }`}
        >
          In Stock ({availableCount})
        </button>

        <button
          type="button"
          aria-pressed={activeTab === "LIMITED"}
          onClick={() => setActiveTab("LIMITED")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === "LIMITED"
              ? "bg-amber-600 text-white shadow-sm"
              : "bg-white text-brand-muted hover:bg-brand-light border border-brand-border"
          }`}
        >
          Low Stock ({limitedCount})
        </button>

        <button
          type="button"
          aria-pressed={activeTab === "UNAVAILABLE"}
          onClick={() => setActiveTab("UNAVAILABLE")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === "UNAVAILABLE"
              ? "bg-brand-error text-white shadow-sm"
              : "bg-white text-brand-muted hover:bg-brand-light border border-brand-border"
          }`}
        >
          Sold Out ({outCount})
        </button>
      </div>

      {/* Search Input */}
      <div className="mb-5">
        <Input
          placeholder="Search crop name or category..."
          aria-label="Search crop name or category"
          leftIcon={<Search className="w-4 h-4 text-brand-muted" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-white border-brand-border rounded-xl"
        />
      </div>

      {/* Stock Cards List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Layers className="w-8 h-8 text-brand-muted" />}
          title="No matching crops found"
          description={query ? "Try adjusting your search query." : "No items in this stock filter."}
          action={
            query
              ? { label: "Clear Search", onClick: () => setQuery("") }
              : { label: "Add Produce", href: "/farmer/products/add" }
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((product) => (
            <StockStepper key={product.id} product={product} onUpdate={handleProductUpdated} />
          ))}
        </div>
      )}
    </div>
  );
}
