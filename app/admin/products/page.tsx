"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Search, Eye, EyeOff, Leaf, Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_PRODUCTS } from "@/data/demo";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface AdminProductItem {
  id: string;
  name: string;
  farmName?: string;
  price: number;
  unit: string;
  quantity: number;
  image?: string;
  status: "AVAILABLE" | "LIMITED" | "UNAVAILABLE";
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [brokenImgIds, setBrokenImgIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        const res = await fetch("/api/products?limit=50");
        if (cancelled) return;

        if (res.ok) {
          const data = await res.json();
          const rows = Array.isArray(data.products) ? data.products : [];
          setProducts(
            rows.map(
              (p: {
                id: string;
                name: string;
                farmName?: string;
                price: number | string;
                unit: string;
                quantity: number;
                image?: string;
                status: "AVAILABLE" | "LIMITED" | "UNAVAILABLE";
              }) => ({
                id: p.id,
                name: p.name,
                farmName: p.farmName || "Local Farm",
                price: Number(p.price),
                unit: p.unit,
                quantity: Number(p.quantity),
                image: p.image,
                status: p.status,
              })
            )
          );
          return;
        }
      } catch {
        // Fallback below
      }

      if (!cancelled) {
        setProducts(
          DEMO_PRODUCTS.map((p) => ({
            id: p.id,
            name: p.name,
            farmName: p.farmName,
            price: p.price,
            unit: p.unit,
            quantity: p.quantity,
            image: p.image,
            status: p.status as "AVAILABLE" | "LIMITED" | "UNAVAILABLE",
          }))
        );
      }
    }

    loadProducts().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = products.filter(
    (p) =>
      !query ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      (p.farmName || "").toLowerCase().includes(query.toLowerCase())
  );

  async function toggleVisibility(id: string) {
    const product = products.find((x) => x.id === id);
    if (!product) return;

    const prevStatus = product.status;
    const nextStatus: "AVAILABLE" | "LIMITED" | "UNAVAILABLE" =
      prevStatus === "UNAVAILABLE"
        ? product.quantity > 0 && product.quantity < 30
          ? "LIMITED"
          : "AVAILABLE"
        : "UNAVAILABLE";

    setUpdatingId(id);
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
    );

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update listing visibility");
      }

      toast.success(
        `${product.name} ${nextStatus === "UNAVAILABLE" ? "hidden" : "visible"}`
      );
    } catch (err) {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: prevStatus } : p))
      );
      toast.error(err instanceof Error ? err.message : "Network error updating product");
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-text mb-1">Products</h1>
        <p className="text-brand-muted text-sm">{products.length} total listings</p>
      </div>

      <div className="mb-4 max-w-md">
        <Input
          placeholder="Search products or farms..."
          aria-label="Search products"
          leftIcon={<Search className="w-4 h-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="w-8 h-8" />}
          title="No products found"
          description={query ? "Try clearing your search query." : "No products listed yet."}
          action={query ? { label: "Clear Search", onClick: () => setQuery("") } : undefined}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((product) => {
            const hasImage = Boolean(product.image && !brokenImgIds[product.id]);
            return (
              <Card key={product.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-brand-light overflow-hidden flex items-center justify-center flex-shrink-0">
                    {hasImage ? (
                      <Image
                        src={product.image!}
                        alt={product.name}
                        width={40}
                        height={40}
                        className="w-full h-full object-cover"
                        onError={() =>
                          setBrokenImgIds((prev) => ({ ...prev, [product.id]: true }))
                        }
                      />
                    ) : (
                      <Leaf className="w-4 h-4 text-brand-green/70 stroke-[2]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-brand-text text-sm truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-brand-muted truncate">
                      {product.farmName} · {formatCurrency(product.price)}/{product.unit} ·{" "}
                      {product.quantity} {product.unit} stock
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge
                      variant={
                        product.status === "AVAILABLE"
                          ? "default"
                          : product.status === "LIMITED"
                          ? "limited"
                          : "unavailable"
                      }
                    >
                      {product.status}
                    </Badge>
                    <button
                      type="button"
                      disabled={updatingId === product.id}
                      onClick={() => toggleVisibility(product.id)}
                      aria-label={
                        product.status === "UNAVAILABLE"
                          ? `Show ${product.name} listing`
                          : `Hide ${product.name} listing`
                      }
                      className="p-2 rounded-lg hover:bg-brand-light text-brand-muted hover:text-brand-green transition-colors disabled:opacity-40"
                      title={product.status === "UNAVAILABLE" ? "Show listing" : "Hide listing"}
                    >
                      {product.status === "UNAVAILABLE" ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
