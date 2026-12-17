"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Leaf,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Sun,
  Tractor,
} from "lucide-react";
import TopographicEmeraldHeader from "@/components/home/TopographicEmeraldHeader";
import { useCartStore } from "@/store/cartStore";
import { FARM_CLUSTER_LOCATIONS, useLocationStore } from "@/store/locationStore";
import { useTranslation } from "@/store/languageStore";
import { calculateDistance } from "@/lib/utils";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";

const FREE_DELIVERY_THRESHOLD = 120;
const EXPRESS_DELIVERY_FEE = 25;

function CartThumbnail({ src, alt }: { src?: string; alt: string }) {
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div className="w-[68px] h-[68px] rounded-xl bg-[#E8F3EA] text-[#1B5E20] flex items-center justify-center flex-shrink-0">
        <Leaf className="w-6 h-6" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="relative w-[68px] h-[68px] rounded-xl overflow-hidden bg-[#F8FAF8] flex-shrink-0 border border-[#E5ECE7]">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="68px"
        className="object-cover"
        onError={() => setError(true)}
      />
    </div>
  );
}

export default function CartPage() {
  const { t, mounted } = useTranslation();
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const reconcileCatalog = useCartStore((s) => s.reconcileCatalog);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);

  React.useEffect(() => {
    if (!mounted) return;
    if (useCartStore.getState().items.some((i) => i.product.id.startsWith("demo-"))) {
      fetch("/api/products?limit=50")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (Array.isArray(data?.products) && data.products.length > 0) {
            reconcileCatalog(data.products);
          }
        })
        .catch(() => {});
    }
  }, [mounted, reconcileCatalog]);

  const activeItems = mounted ? items : [];
  const activeLocation = mounted ? selectedLocation : FARM_CLUSTER_LOCATIONS[0];

  const subtotal = activeItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const freeDeliveryUnlocked = subtotal >= FREE_DELIVERY_THRESHOLD;
  const deliveryFee =
    activeItems.length === 0 || freeDeliveryUnlocked ? 0 : EXPRESS_DELIVERY_FEE;
  const toPay = subtotal + deliveryFee;
  const amountRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  return (
    <div className="w-full max-w-[440px] mx-auto min-h-[calc(100dvh-4rem)] lg:min-h-0 bg-[#F8FAF8] lg:my-6 lg:rounded-[28px] lg:border lg:border-[#E5ECE7] lg:shadow-sm lg:overflow-hidden pb-8">
      {/* Topographic Deep-Emerald Header */}
      <TopographicEmeraldHeader
        title={`${t("myCart")} (${activeItems.length})`}
        backHref="/?guest=1"
        backLabel="Back to home"
        subtitleNode={
          <span className="inline-flex items-center gap-1 bg-white/15 border border-white/25 text-white text-[11px] font-medium rounded-full px-2.5 py-0.5">
            <MapPin className="w-3 h-3 text-white/90" aria-hidden="true" />
            <span>
              {activeLocation.shortName} • {activeLocation.distance}
            </span>
          </span>
        }
      />

      {activeItems.length === 0 ? (
        <div className="px-4 pt-8">
          <div className="bg-white rounded-2xl border border-[#E5ECE7] p-8 text-center shadow-xs space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#E8F3EA] text-[#1B5E20] flex items-center justify-center mx-auto">
              <ShoppingCart className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#122B1D]">
                {t("cartEmptyTitle")}
              </h2>
              <p className="text-xs text-[#526358] mt-1 leading-relaxed">
                {t("cartEmptyDesc")} {activeLocation.shortName}.
              </p>
            </div>
            <Link
              href="/buyer/explore"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1B5E20] hover:bg-[#144718] text-white text-sm font-semibold px-6 py-3 transition-colors"
            >
              <span>{t("exploreProduce")}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="px-4 pt-4 space-y-3.5">
          {/* Express Dawn Delivery Unlock Banner */}
          <div
            role="status"
            className="rounded-xl bg-[#FEF9EC] border border-[#F59E0B] px-3.5 py-2.5 flex items-center gap-2.5"
          >
            <Sun
              className="w-4 h-4 text-[#F59E0B] flex-shrink-0"
              aria-hidden="true"
            />
            <p className="text-xs font-medium text-[#122B1D] leading-snug">
              {freeDeliveryUnlocked ? (
                <>
                  <strong className="font-bold">
                    {t("freeDeliveryUnlocked")}
                  </strong>{" "}
                  • {t("freeDeliveryThresholdPrefix")} ₹{FREE_DELIVERY_THRESHOLD}
                </>
              ) : (
                <>
                  {t("addMorePrefix")} <strong className="font-bold">₹{amountRemaining}</strong>{" "}
                  {t("unlockFreeDeliverySuffix")} (₹
                  {EXPRESS_DELIVERY_FEE} &lt; ₹{FREE_DELIVERY_THRESHOLD})
                </>
              )}
            </p>
          </div>

          {/* Cart Item Cards */}
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {activeItems.map((item) => {
                const { product, quantity } = item;
                const packLabel =
                  product.packSize ||
                  (product.unit ? `1 ${product.unit}` : "1 kg");
                const distanceKm =
                  mounted &&
                  typeof product.farmerLat === "number" &&
                  typeof product.farmerLng === "number"
                    ? calculateDistance(
                        activeLocation.latitude,
                        activeLocation.longitude,
                        product.farmerLat,
                        product.farmerLng
                      )
                    : product.distanceKm ?? 1.2;
                const farmLabel =
                  product.farmName || product.farmerName || "Local Farm";
                const lineTotal = Math.round(product.price * quantity);

                return (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, height: 0 }}
                    transition={{ duration: 0.2, ease: FARM_EASE }}
                    className="bg-white rounded-2xl border border-[#E5ECE7] p-3.5 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
                  >
                    <CartThumbnail src={product.image} alt={product.name} />

                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/buyer/products/${product.id}`}
                        className="block text-[14px] font-bold text-[#122B1D] leading-snug line-clamp-1 hover:text-[#1B5E20] transition-colors"
                      >
                        {product.name} ({packLabel})
                      </Link>

                      <span className="mt-1 inline-flex items-center gap-1 bg-[#E8F3EA] text-[#1B5E20] text-[11px] font-medium px-2 py-0.5 rounded-md max-w-full truncate">
                        <Tractor
                          className="w-3 h-3 flex-shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {distanceKm.toFixed(1)} km • {farmLabel}
                        </span>
                      </span>

                      <p className="mt-1.5 text-[15px] font-bold text-[#122B1D]">
                        ₹{lineTotal}
                      </p>
                    </div>

                    {/* Interactive Pill Quantity Stepper */}
                    <div className="bg-[#388E3C] text-white rounded-full h-8 px-2.5 inline-flex items-center gap-2.5 text-sm font-semibold flex-shrink-0 shadow-xs">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        aria-label={`Decrease quantity of ${product.name}`}
                        className="w-4 h-full flex items-center justify-center hover:opacity-80 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                      </button>
                      <span
                        aria-live="polite"
                        className="min-w-[12px] text-center tabular-nums text-[13px] font-bold"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={quantity >= product.quantity}
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        aria-label={`Increase quantity of ${product.name}`}
                        className="w-4 h-full flex items-center justify-center hover:opacity-80 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Bill Summary Card */}
          <section
            aria-label="Bill Summary"
            className="bg-white rounded-2xl border border-[#E5ECE7] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
          >
            <h2 className="text-[15px] font-bold text-[#122B1D] mb-3">
              {t("billSummary")}
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#526358]">
                <span>{t("itemTotal")}</span>
                <span className="font-semibold text-[#122B1D] tabular-nums">
                  ₹{Math.round(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#526358]">
                <span>{t("expressDawnDelivery")}</span>
                <span
                  className={
                    deliveryFee === 0
                      ? "font-bold text-[#1B5E20]"
                      : "font-semibold text-[#122B1D] tabular-nums"
                  }
                >
                  {deliveryFee === 0 ? t("freeLabel") : `₹${deliveryFee}`}
                </span>
              </div>
            </div>

            <div className="border-t border-dashed border-[#DCE5DF] my-3" />

            <div className="flex items-center justify-between">
              <span className="text-[15px] font-bold text-[#122B1D]">
                {t("toPay")}
              </span>
              <span className="text-base font-bold text-[#1B5E20] tabular-nums">
                ₹{Math.round(toPay)}
              </span>
            </div>
          </section>

          {/* Proceed to Checkout Pill CTA */}
          <div className="pt-1">
            <Link
              href="/buyer/checkout"
              className="w-full rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.99] text-white font-semibold text-[15px] py-4 flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <span>{t("proceedToCheckout")} • ₹{Math.round(toPay)}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
