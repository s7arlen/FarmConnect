"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Leaf, Minus, Plus } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { useMounted } from "@/lib/useMounted";
import { FARM_EASE, VIEWPORT_ONCE } from "@/components/motion/MotionPrimitives";
import type { Product } from "@/types/product";

interface ShopFirstProductCardProps {
  product: Product;
  index?: number;
}

export default function ShopFirstProductCard({
  product,
  index = 0,
}: ShopFirstProductCardProps) {
  const mounted = useMounted();
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const itemQty = useCartStore(
    (s) => s.items.find((item) => item.product.id === product.id)?.quantity ?? 0
  );
  const [imgError, setImgError] = useState(false);

  const qty = mounted ? itemQty : 0;
  const isAvailable = product.status !== "UNAVAILABLE" && product.quantity > 0;
  const distanceLabel =
    typeof product.distanceKm === "number"
      ? `${product.distanceKm.toFixed(1)} km`
      : "1.5 km";
  const farmLabel = product.farmName || product.farmerName || "Local Farm";
  const packLabel =
    product.packSize || (product.unit ? `1 ${product.unit}` : "1 kg");

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: 0.28,
        delay: Math.min(index, 7) * 0.03,
        ease: FARM_EASE,
      }}
      className="group flex flex-col h-full rounded-2xl bg-white border border-[#E5ECE7] p-2.5 sm:p-3 shadow-[0_1px_2px_rgba(16,24,40,0.03)] hover:shadow-md transition-shadow duration-200"
    >
      {/* Top Product Image + Distance / Farm Pill */}
      <Link
        href={`/buyer/products/${product.id}`}
        className="relative block aspect-[4/3] w-full rounded-xl overflow-hidden bg-white mb-2.5"
      >
        {product.image && !imgError ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 50vw, 25vw"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#E8F3EA] text-[#1B5E20]">
            <Leaf className="w-7 h-7 opacity-70 mb-1" aria-hidden="true" />
            <span className="text-[11px] font-semibold">Fresh Produce</span>
          </div>
        )}

        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center pointer-events-none">
          <span className="inline-flex items-center max-w-full truncate rounded-full bg-[#E8F3EA]/95 backdrop-blur-sm border border-[#1B5E20]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1B5E20] shadow-xs">
            {distanceLabel} • {farmLabel}
          </span>
        </div>
      </Link>

      {/* Product Title & Pack Size */}
      <div className="min-w-0">
        <Link href={`/buyer/products/${product.id}`} className="block">
          <h3 className="text-[13px] sm:text-sm font-semibold text-gray-900 line-clamp-1 group-hover:text-[#1B5E20] transition-colors">
            {product.name}
          </h3>
        </Link>
        <p className="text-xs text-[#6B7280] mt-0.5 truncate">{packLabel}</p>
      </div>

      {/* Price & Add / Stepper Row */}
      <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-sm sm:text-[15px] font-bold text-gray-900">
            ₹{product.price}
          </span>
          {typeof product.mrp === "number" && product.mrp > product.price && (
            <span className="text-[11px] sm:text-xs text-gray-400 line-through">
              ₹{product.mrp}
            </span>
          )}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {qty === 0 ? (
            <motion.button
              key="add"
              type="button"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.15 }}
              whileTap={{ scale: 0.94 }}
              disabled={!isAvailable}
              onClick={() => addItem(product, 1)}
              aria-label={`Add ${product.name} to cart`}
              className="h-7 px-2.5 sm:px-3 rounded-lg bg-[#388E3C] hover:bg-[#2E7D32] disabled:bg-gray-200 disabled:text-gray-500 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors flex-shrink-0 cursor-pointer"
            >
              {isAvailable ? (
                <>
                  <Plus className="w-3.5 h-3.5 stroke-[2.4]" aria-hidden="true" />
                  <span>Add</span>
                </>
              ) : (
                <span>Out</span>
              )}
            </motion.button>
          ) : (
            <motion.div
              key="stepper"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.15 }}
              className="h-7 inline-flex items-center rounded-lg bg-[#E8F3EA] border border-[#388E3C]/30 overflow-hidden flex-shrink-0"
            >
              <button
                type="button"
                onClick={() => updateQuantity(product.id, qty - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="h-full px-2 text-[#1B5E20] hover:bg-[#1B5E20]/10 transition-colors flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                className="px-1.5 text-xs font-bold text-[#1B5E20] tabular-nums min-w-[20px] text-center"
              >
                {qty}
              </span>
              <button
                type="button"
                disabled={qty >= product.quantity}
                onClick={() => updateQuantity(product.id, qty + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                className="h-full px-2 text-[#1B5E20] hover:bg-[#1B5E20]/10 disabled:opacity-40 transition-colors flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}
