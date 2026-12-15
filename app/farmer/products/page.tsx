"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search, Edit, Trash2, Package, Leaf } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { useAuthStore } from "@/store/authStore";
import { DEMO_PRODUCTS } from "@/data/demo";
import { cn, formatCurrency, formatHarvestDate } from "@/lib/utils";
import { toast } from "sonner";
import type { Product } from "@/types/product";

export default function FarmerProductsPage() {
  const user = useAuthStore((s) => s.user);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [brokenImgIds, setBrokenImgIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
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
          setProducts(Array.isArray(prodData.products) ? prodData.products : []);
        } else {
          toast.error("Failed to load products");
        }
      } catch {
        if (cancelled) return;
        if (fallbackId === "demo-farmer-1") {
          setProducts(DEMO_PRODUCTS.filter((p) => p.farmerId === fallbackId));
        } else {
          toast.error("Network error while loading products");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [user?.farmerId]);

  const filtered = products.filter(
    (p) =>
      !query ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Failed to delete product");
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Product deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Network error while deleting product");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-brand-text">My Products</h1>
        <Link href="/farmer/products/add" className={cn(buttonVariants(), "gap-2")}>
          <Plus className="w-4 h-4" />
          Add Product
        </Link>
      </div>

      <div className="mb-5">
        <Input
          placeholder="Search products..."
          aria-label="Search products"
          leftIcon={<Search className="w-4 h-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="w-8 h-8" />}
          title={query ? "No matching products" : "No products listed"}
          description={
            query
              ? "Try clearing your search or checking a different category."
              : "Add your first product to start receiving orders."
          }
          action={
            query
              ? { label: "Clear Search", onClick: () => setQuery("") }
              : { label: "Add Product", href: "/farmer/products/add" }
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((product) => {
            const hasImage = Boolean(product.image && !brokenImgIds[product.id]);
            return (
              <Card key={product.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-brand-light overflow-hidden flex items-center justify-center flex-shrink-0">
                    {hasImage ? (
                      <Image
                        src={product.image!}
                        alt={product.name}
                        width={48}
                        height={48}
                        className="w-full h-full object-cover"
                        onError={() =>
                          setBrokenImgIds((prev) => ({ ...prev, [product.id]: true }))
                        }
                      />
                    ) : (
                      <Leaf className="w-5 h-5 text-brand-green/70 stroke-[2]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-brand-text truncate">{product.name}</p>
                    <p className="text-xs text-brand-muted capitalize">{product.category}</p>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className="text-sm font-semibold text-brand-green">
                        {formatCurrency(product.price)}/{product.unit}
                      </span>
                      <span className="text-xs text-brand-muted">
                        Stock: {product.quantity} {product.unit}
                      </span>
                      {product.harvestDate && (
                        <span className="text-xs text-brand-muted">
                          {formatHarvestDate(product.harvestDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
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
                    <Link
                      href={`/farmer/products/${product.id}`}
                      aria-label={`Edit ${product.name}`}
                      className="p-2 rounded-lg hover:bg-brand-light text-brand-muted hover:text-brand-green transition-colors inline-flex items-center justify-center"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      aria-label={`Delete ${product.name}`}
                      className="p-2 rounded-lg hover:bg-red-50 text-brand-muted hover:text-brand-error transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{" "}
              <span className="font-semibold text-brand-text">{deleteTarget?.name}</span>? This
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={Boolean(deletingId)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              loading={Boolean(deletingId)}
            >
              Delete Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
