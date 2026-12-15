"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Layers, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

export interface StockProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  unit: string;
  image?: string;
  status: "AVAILABLE" | "LIMITED" | "UNAVAILABLE";
  harvestDate?: string | Date;
}

interface StockStepperProps {
  product: StockProduct;
  onUpdate?: (updated: StockProduct) => void;
}

export default function StockStepper({ product, onUpdate }: StockStepperProps) {
  const [currentQty, setCurrentQty] = useState(product.quantity);
  const [isUpdating, setIsUpdating] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setCurrentQty(product.quantity);
  }, [product.quantity]);

  const isUnavailable = currentQty === 0;
  const isLimited = currentQty > 0 && currentQty < 30;
  const parsedHarvestDate = product.harvestDate ? new Date(product.harvestDate) : null;
  const hasValidHarvestDate = Boolean(
    parsedHarvestDate && !Number.isNaN(parsedHarvestDate.getTime())
  );

  async function handleAdjust(delta: number) {
    const prevQty = currentQty;
    const targetQty = Math.max(0, prevQty + delta);
    if (targetQty === prevQty) return;

    setCurrentQty(targetQty);
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: targetQty }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "Failed to update stock");
        setCurrentQty(prevQty); // revert
        return;
      }

      const updatedProduct: StockProduct = {
        ...product,
        quantity: targetQty,
        status: targetQty === 0 ? "UNAVAILABLE" : targetQty < 30 ? "LIMITED" : "AVAILABLE",
      };

      onUpdate?.(updatedProduct);
      toast.success(`${product.name}: stock adjusted to ${targetQty} ${product.unit}`);
    } catch {
      toast.error("Network error while adjusting stock");
      setCurrentQty(prevQty);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-brand-border p-4 shadow-sm flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap transition-all hover:border-brand-green/40">
      {/* Product Image & Meta */}
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="relative w-16 h-16 rounded-xl bg-brand-cream border border-brand-border overflow-hidden flex-shrink-0 flex items-center justify-center">
          {product.image && !imgError ? (
            <Image
              src={product.image}
              alt={product.name}
              width={64}
              height={64}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <Layers className="w-6 h-6 text-brand-muted" />
          )}

          {isUpdating && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center backdrop-blur-sm">
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-base text-brand-dark truncate">{product.name}</h3>
            <Badge
              variant="secondary"
              className={
                isUnavailable
                  ? "bg-red-50 text-brand-error border-red-100 text-[10px]"
                  : isLimited
                  ? "bg-amber-50 text-amber-700 border-amber-100 text-[10px]"
                  : "bg-brand-light text-brand-green border-brand-green/20 text-[10px]"
              }
            >
              {isUnavailable ? "Sold Out" : isLimited ? "Low Stock" : "In Stock"}
            </Badge>
          </div>

          <p className="text-xs text-brand-muted mt-0.5">
            <span className="font-semibold text-brand-dark">{formatCurrency(product.price)}</span>
            <span> / {product.unit}</span>
            <span> • {product.category}</span>
          </p>

          {hasValidHarvestDate && parsedHarvestDate && (
            <p className="text-[11px] text-brand-muted/80 mt-0.5">
              Harvested: {parsedHarvestDate.toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
            </p>
          )}
        </div>
      </div>

      {/* Stepper Controls */}
      <div className="flex items-center gap-2 ml-auto sm:ml-0">
        <div className="flex items-center gap-1 bg-brand-cream border border-brand-border rounded-xl p-1 shadow-sm select-none">
          <button
            type="button"
            onClick={() => handleAdjust(-10)}
            disabled={currentQty <= 0 || isUpdating}
            className="px-2.5 h-10 rounded-lg bg-white border border-brand-border/60 text-brand-dark font-bold text-xs flex items-center justify-center hover:bg-brand-light active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all"
            aria-label={`Decrease ${product.name} stock by 10 ${product.unit}`}
          >
            −10
          </button>
          <button
            type="button"
            onClick={() => handleAdjust(-1)}
            disabled={currentQty <= 0 || isUpdating}
            className="w-9 h-10 rounded-lg bg-white border border-brand-border/60 text-brand-dark font-extrabold text-base flex items-center justify-center hover:bg-brand-light active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all"
            aria-label={`Decrease ${product.name} stock by 1 ${product.unit}`}
          >
            −
          </button>

          <div className="px-2.5 min-w-[68px] text-center">
            <span className="text-base font-extrabold text-brand-dark tabular-nums">
              {currentQty}
            </span>
            <span className="text-[10px] text-brand-muted ml-1 font-semibold block sm:inline">
              {product.unit}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleAdjust(1)}
            disabled={isUpdating}
            className="w-9 h-10 rounded-lg bg-white border border-brand-border/60 text-brand-dark font-extrabold text-base flex items-center justify-center hover:bg-brand-light active:scale-95 disabled:opacity-30 transition-all"
            aria-label={`Increase ${product.name} stock by 1 ${product.unit}`}
          >
            +
          </button>
          <button
            type="button"
            onClick={() => handleAdjust(10)}
            disabled={isUpdating}
            className="px-2.5 h-10 rounded-lg bg-white border border-brand-border/60 text-brand-dark font-bold text-xs flex items-center justify-center hover:bg-brand-light active:scale-95 disabled:opacity-30 transition-all"
            aria-label={`Increase ${product.name} stock by 10 ${product.unit}`}
          >
            +10
          </button>
        </div>
      </div>
    </div>
  );
}
