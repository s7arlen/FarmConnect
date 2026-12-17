"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Leaf, Minus, Plus, Sparkles } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useTranslation } from "@/store/languageStore";
import { useMounted } from "@/lib/useMounted";
import { FARM_EASE, VIEWPORT_ONCE } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";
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
  const { t } = useTranslation();
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const itemQty = useCartStore(
    (s) => s.items.find((item) => item.product.id === product.id)?.quantity ?? 0
  );
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const [imgError, setImgError] = useState(false);

  const qty = mounted ? itemQty : 0;
  const wishlisted = mounted ? wishlistItems.some((item) => item.id === product.id) : false;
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
      className="group flex flex-col justify-between h-full rounded-2xl bg-white border border-[#E5ECE7] p-3.5 shadow-sm hover:shadow-md transition-shadow duration-200"
    >
      {/* Top Product Image + Overlaid Farm Pill + Wishlist Heart */}
      <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#E8F3EA]">
        <Link href={`/buyer/products/${product.id}`} className="block w-full h-full">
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
              <span className="text-[11px] font-semibold">{t("freshProduceLabel")}</span>
            </div>
          )}
        </Link>

        {product.category === "value-added" && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#FEF3C7]/95 backdrop-blur-sm border border-[#FDE68A] px-2.5 py-0.5 text-[10.5px] font-bold text-[#78350F] shadow-xs pointer-events-none">
            <Sparkles className="w-3 h-3 text-[#D97706]" aria-hidden="true" />
            <span>{t("farmCraftedBadge")}</span>
          </span>
        )}

        <div className="absolute bottom-2 left-2 right-12 flex items-center pointer-events-none">
          <span className="inline-flex items-center max-w-full truncate rounded-full bg-white/95 backdrop-blur-sm border border-[#E5ECE7] px-2.5 py-1 text-[11px] font-medium text-[#122B1D] shadow-xs">
            {distanceLabel} • {farmLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center transition-colors cursor-pointer"
        >
          <Heart
            className={cn(
              "w-4 h-4 transition-colors",
              wishlisted ? "fill-red-500 text-red-500" : "text-[#526358]"
            )}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Product Title & Pack Size */}
      <div className="mt-3 min-w-0">
        <Link href={`/buyer/products/${product.id}`} className="block">
          <h3 className="text-sm sm:text-[15px] font-bold text-[#122B1D] line-clamp-1 group-hover:text-[#1B5E20] transition-colors">
            {product.name}
          </h3>
        </Link>
        <p className="text-xs text-[#526358] mt-0.5 truncate">{packLabel}</p>
      </div>

      {/* Price & Add / Stepper Row */}
      <div className="mt-3 pt-1 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-base font-extrabold text-[#122B1D]">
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
              className="rounded-full bg-[#388E3C] hover:bg-[#2E7D32] disabled:bg-gray-200 disabled:text-gray-500 text-white text-xs font-semibold px-4 py-2 inline-flex items-center gap-1 transition-colors flex-shrink-0 cursor-pointer"
            >
              {isAvailable ? (
                <>
                  <Plus className="w-3.5 h-3.5 stroke-[2.4]" aria-hidden="true" />
                  <span>{t("addShort")}</span>
                </>
              ) : (
                <span>{t("outShort")}</span>
              )}
            </motion.button>
          ) : (
            <motion.div
              key="stepper"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center rounded-full bg-[#388E3C] text-white px-2.5 py-1.5 shadow-xs flex-shrink-0"
            >
              <button
                type="button"
                onClick={() => (qty <= 1 ? removeItem(product.id) : updateQuantity(product.id, qty - 1))}
                aria-label={`Decrease quantity of ${product.name}`}
                className="w-5 h-5 rounded-full hover:bg-white/20 transition-colors flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                className="px-2 text-xs font-bold text-white tabular-nums min-w-[20px] text-center"
              >
                {qty}
              </span>
              <button
                type="button"
                disabled={qty >= product.quantity}
                onClick={() => updateQuantity(product.id, qty + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                className="w-5 h-5 rounded-full hover:bg-white/20 disabled:opacity-40 transition-colors flex items-center justify-center cursor-pointer"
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
