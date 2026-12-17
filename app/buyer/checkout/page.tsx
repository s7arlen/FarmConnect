"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  Check,
  Clock,
  Copy,
  CreditCard,
  HeartHandshake,
  Leaf,
  Loader2,
  MapPin,
  QrCode,
  Sprout,
  Tractor,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import TopographicEmeraldHeader from "@/components/home/TopographicEmeraldHeader";
import { useCartStore } from "@/store/cartStore";
import { useAuthStore } from "@/store/authStore";
import { FARM_CLUSTER_LOCATIONS, useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";
import { buildUPIPaymentUrl, DEFAULT_UPI_ID } from "@/lib/upi";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type DeliverySlot = "DAWN" | "EVENING";
type PaymentChoice = "UPI" | "COD" | "CARD";

interface PlacedOrderSnapshot {
  orderIds: string[];
  displayCode: string;
  totalPayable: number;
  savings: number;
  paymentLabel: string;
  slot: DeliverySlot;
  addressShort: string;
  farmNames: string[];
  itemNames: string[];
  totalUnits: number;
}

const FREE_DELIVERY_THRESHOLD = 120;
const EXPRESS_DELIVERY_FEE = 25;

export default function CheckoutPage() {
  const router = useRouter();
  const mounted = useMounted();
  const items = useCartStore((s) => s.items);
  const clearFarmerItems = useCartStore((s) => s.clearFarmerItems);
  const reconcileCatalog = useCartStore((s) => s.reconcileCatalog);
  const user = useAuthStore((s) => s.user);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const setLocation = useLocationStore((s) => s.setLocation);

  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>("DAWN");
  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>("UPI");
  const [editingAddress, setEditingAddress] = useState(false);
  const [customAddress, setCustomAddress] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [showUpiQr, setShowUpiQr] = useState(false);
  const [loading, setLoading] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedSnapshot, setPlacedSnapshot] =
    useState<PlacedOrderSnapshot | null>(null);
  const [farmerUpiMap, setFarmerUpiMap] = useState<
    Record<string, { upiId?: string; farmName?: string }>
  >({});

  const activeItems = useMemo(() => (mounted ? items : []), [mounted, items]);
  const activeLocation = mounted ? selectedLocation : FARM_CLUSTER_LOCATIONS[0];

  const subtotal = activeItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const totalUnits = activeItems.reduce((sum, item) => sum + item.quantity, 0);
  const uniqueFarmerIds = useMemo(
    () => Array.from(new Set(activeItems.map((i) => i.product.farmerId))),
    [activeItems]
  );
  const farmCount = uniqueFarmerIds.length;
  const deliveryFee =
    activeItems.length === 0 || subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : EXPRESS_DELIVERY_FEE;
  const toPay = Math.round(subtotal + deliveryFee);

  const totalSavings = useMemo(() => {
    return activeItems.reduce((sum, item) => {
      const mrp = item.product.mrp;
      if (typeof mrp === "number" && mrp > item.product.price) {
        return sum + Math.round((mrp - item.product.price) * item.quantity);
      }
      return sum + Math.max(2, Math.round(item.product.price * 0.16)) * item.quantity;
    }, 0);
  }, [activeItems]);

  // Pre-fill saved default delivery address & check maintenance mode
  useEffect(() => {
    if (!mounted) return;
    try {
      const savedPrefs = localStorage.getItem("farmconnect-buyer-prefs");
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        if (typeof parsed.address === "string" && parsed.address.trim()) {
          setCustomAddress(parsed.address);
        }
      }
    } catch {
      // Ignore storage parse failure
    }

    fetch("/api/settings/public")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.maintenanceMode) setMaintenanceMode(true);
      })
      .catch(() => {});

    fetch("/api/users/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          typeof data?.user?.defaultAddress === "string" &&
          data.user.defaultAddress.trim()
        ) {
          setCustomAddress(data.user.defaultAddress);
        }
      })
      .catch(() => {});

    // Automatically upgrade any stale cached demo product IDs to live DB IDs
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

  // Redirect back to cart if opened empty (unless confirmation just succeeded)
  useEffect(() => {
    if (mounted && items.length === 0 && !orderPlaced) {
      router.replace("/buyer/cart");
    }
  }, [mounted, items.length, orderPlaced, router]);

  // Fetch farmer UPI details for direct UPI QR helper
  useEffect(() => {
    if (!mounted || uniqueFarmerIds.length === 0) return;
    let cancelled = false;
    Promise.all(
      uniqueFarmerIds.map(async (fid) => {
        try {
          const res = await fetch(`/api/farmers/${encodeURIComponent(fid)}`);
          if (!res.ok) return [fid, {}] as const;
          const data = await res.json();
          return [
            fid,
            {
              upiId: data?.farmer?.upiId || undefined,
              farmName: data?.farmer?.farmName || undefined,
            },
          ] as const;
        } catch {
          return [fid, {}] as const;
        }
      })
    ).then((entries) => {
      if (!cancelled) {
        setFarmerUpiMap(Object.fromEntries(entries));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mounted, uniqueFarmerIds]);

  const primaryFarmerId = activeItems[0]?.product?.farmerId;
  const primaryFarmerMeta = primaryFarmerId
    ? farmerUpiMap[primaryFarmerId]
    : undefined;
  const upiId = primaryFarmerMeta?.upiId || DEFAULT_UPI_ID;
  const upiUrl = buildUPIPaymentUrl({
    upiId,
    payeeName:
      primaryFarmerMeta?.farmName ||
      activeItems[0]?.product?.farmName ||
      "FarmConnect Farmers",
    amount: toPay,
    transactionNote: `Express order for ${totalUnits} item(s)`,
  });

  const displayAddress = customAddress.trim()
    ? customAddress.trim()
    : `${activeLocation.name} • ${activeLocation.distance} from farms`;

  async function handlePlaceOrder() {
    if (activeItems.length === 0 || loading) return;

    if (!user) {
      toast.info("Please log in to complete your express order.");
      router.push("/login?from=%2Fbuyer%2Fcheckout");
      return;
    }

    setLoading(true);
    const createdIds: string[] = [];
    const apiPaymentMethod: "COD" | "UPI" =
      paymentChoice === "COD" ? "COD" : "UPI";

    // Resolve any stale demo cart IDs against live catalog right before submitting
    let workingItems = activeItems;
    if (workingItems.some((i) => i.product.id.startsWith("demo-"))) {
      try {
        const catRes = await fetch("/api/products?limit=50");
        if (catRes.ok) {
          const catData = await catRes.json();
          if (Array.isArray(catData?.products) && catData.products.length > 0) {
            workingItems = reconcileCatalog(catData.products);
          }
        }
      } catch {
        // Proceed with existing items if catalog refresh fails
      }
    }

    // Snapshot cart details before clearFarmerItems empties the store
    const snapshotFarmNames = Array.from(
      new Set(
        workingItems.map(
          (i) => i.product.farmName || i.product.farmerName || "Local Farm"
        )
      )
    );
    const snapshotItemNames = workingItems.map((i) => i.product.name);
    const snapshotTotalUnits = workingItems.reduce((sum, item) => sum + item.quantity, 0);
    const workingSubtotal = workingItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
    const workingDeliveryFee =
      workingItems.length === 0 || workingSubtotal >= FREE_DELIVERY_THRESHOLD
        ? 0
        : EXPRESS_DELIVERY_FEE;
    const snapshotTotalPayable = Math.round(workingSubtotal + workingDeliveryFee);
    const snapshotSavings = workingItems.reduce((sum, item) => {
      const mrp = item.product.mrp;
      if (typeof mrp === "number" && mrp > item.product.price) {
        return sum + Math.round((mrp - item.product.price) * item.quantity);
      }
      return sum + Math.max(2, Math.round(item.product.price * 0.16)) * item.quantity;
    }, 0);
    const snapshotAddressShort = activeLocation.shortName;
    const snapshotSlot = deliverySlot;
    const snapshotPaymentLabel =
      paymentChoice === "COD" ? "COD" : paymentChoice === "CARD" ? "Card" : "UPI";

    try {
      const farmerGroups: Record<string, typeof workingItems> = {};
      for (const item of workingItems) {
        const fid = item.product.farmerId;
        if (!farmerGroups[fid]) farmerGroups[fid] = [];
        farmerGroups[fid].push(item);
      }

      const slotDescription =
        deliverySlot === "DAWN"
          ? "Express Dawn Delivery (Today, 7:30 AM – 9:00 AM)"
          : "Evening Harvest Slot (5:00 PM – 7:00 PM)";

      const combinedNotes = [
        `Delivery Address: ${displayAddress}`,
        `Delivery Slot: ${slotDescription}`,
        paymentChoice === "CARD" ? "Payment Preference: Credit / Debit Card" : "",
      ]
        .filter(Boolean)
        .join("\n")
        .slice(0, 1000);

      for (const [farmerId, farmerItems] of Object.entries(farmerGroups)) {
        const farmerTotal = farmerItems.reduce(
          (sum, i) => sum + i.product.price * i.quantity,
          0
        );

        const response = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            farmerId,
            fulfillmentMethod: "LOCAL_DELIVERY",
            paymentMethod: apiPaymentMethod,
            paymentReference: paymentReference.trim() || undefined,
            notes: combinedNotes,
            items: farmerItems.map((i) => ({
              productId: i.product.id,
              quantity: i.quantity,
            })),
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          toast.error(
            errData.error || "Unable to place order. Please review your cart."
          );
          if (createdIds.length > 0) {
            toast.info(
              `${createdIds.length} order(s) placed; remaining items stayed in your cart.`
            );
          }
          setLoading(false);
          return;
        }

        const result = await response.json();
        const currentOrderId: string = result.order.id;
        createdIds.push(currentOrderId);
        clearFarmerItems(farmerId);

        try {
          const cachedOrder = {
            id: currentOrderId,
            buyerId: user.id || "",
            farmerId,
            totalAmount: farmerTotal,
            fulfillmentMethod: "LOCAL_DELIVERY",
            status: "REQUESTED",
            paymentMethod: apiPaymentMethod,
            paymentStatus: "PENDING",
            paymentReference: paymentReference.trim() || null,
            notes: combinedNotes,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            buyerName: user.name || "Buyer",
            farmerName: farmerItems[0]?.product?.farmerName || "Local Farmer",
            farmName: farmerItems[0]?.product?.farmName || "Local Farm",
            items: farmerItems.map((i) => ({
              id: `item-${i.product.id}`,
              orderId: currentOrderId,
              productId: i.product.id,
              productName: i.product.name,
              productImage: i.product.image,
              quantity: i.quantity,
              unitPrice: i.product.price,
              subtotal: i.product.price * i.quantity,
            })),
          };
          localStorage.setItem(
            `order_${currentOrderId}`,
            JSON.stringify(cachedOrder)
          );
          const recent = JSON.parse(
            localStorage.getItem("recent_orders") || "[]"
          );
          localStorage.setItem(
            "recent_orders",
            JSON.stringify([
              cachedOrder,
              ...recent.filter(
                (o: { id?: string }) => o.id !== currentOrderId
              ),
            ])
          );
        } catch {
          // Ignore storage cache failures
        }
      }

      const shortSuffix = createdIds[0]
        ? createdIds[0].slice(-4).toUpperCase()
        : "8492";
      setPlacedSnapshot({
        orderIds: createdIds,
        displayCode: `FC-${shortSuffix}`,
        totalPayable: snapshotTotalPayable,
        savings: snapshotSavings,
        paymentLabel: snapshotPaymentLabel,
        slot: snapshotSlot,
        addressShort: snapshotAddressShort,
        farmNames: snapshotFarmNames,
        itemNames: snapshotItemNames,
        totalUnits: snapshotTotalUnits,
      });
      setOrderPlaced(true);
      toast.success(
        createdIds.length > 1
          ? `${createdIds.length} farm order requests sent! Waiting for approval.`
          : "Order request sent! Waiting for farmer approval."
      );
    } catch {
      toast.error("Network error while placing order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (orderPlaced && placedSnapshot) {
    const {
      orderIds,
      displayCode,
      totalPayable,
      savings,
      paymentLabel,
      slot,
      addressShort,
      farmNames,
      itemNames,
      totalUnits: placedUnits,
    } = placedSnapshot;
    const primaryOrderId = orderIds[0] || "";
    const formattedItems =
      itemNames.length <= 2
        ? itemNames.join(" & ")
        : `${itemNames.slice(0, -1).join(", ")} & ${itemNames[itemNames.length - 1]}`;
    const formattedFarms =
      farmNames.length <= 2
        ? farmNames.join(" & ")
        : `${farmNames.slice(0, -1).join(", ")} & ${farmNames[farmNames.length - 1]}`;

    return (
      <div className="w-full max-w-[440px] mx-auto min-h-dvh lg:min-h-0 bg-[#F8FAF8] lg:my-6 lg:rounded-[28px] lg:border lg:border-[#E5ECE7] lg:shadow-sm lg:overflow-hidden flex flex-col pb-8">
        {/* Topographic Deep-Emerald Header */}
        <header className="relative h-[136px] w-full bg-[#1B5E20] overflow-hidden px-4 pt-[max(env(safe-area-inset-top),1rem)]">
          <svg
            viewBox="0 0 440 136"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            className="pointer-events-none select-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <rect width="440" height="136" fill="#1B5E20" />
            <g stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.15">
              <path d="M-20 38C36 20 82 54 140 34C192 16 238 44 290 26" />
              <path d="M-24 68C38 48 88 82 146 60C202 40 248 66 300 50" />
              <circle cx="48" cy="14" r="34" />
              <circle cx="48" cy="14" r="56" />
              <circle cx="48" cy="14" r="80" />
            </g>
            <g
              stroke="#FFFFFF"
              strokeOpacity="0.28"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M160 120C166 96 178 80 194 68" />
              <path d="M170 102C160 92 160 80 170 74C178 80 180 92 170 102Z" />
              <path d="M182 88C194 88 202 80 206 70C194 68 184 78 182 88Z" />
              <path d="M432 96C404 78 378 66 346 58" />
              <path d="M396 76C406 64 402 50 390 46C382 56 384 68 396 76Z" />
              <path d="M370 68C360 56 356 44 364 34C374 40 378 54 370 68Z" />
            </g>
          </svg>

          <div className="relative z-10 flex items-center justify-between">
            <Link
              href={user ? "/buyer/dashboard" : "/?guest=1"}
              aria-label="Back to marketplace"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </Link>

            <Link
              href="/?guest=1"
              aria-label="FarmConnect Home"
              className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center p-1 overflow-hidden"
            >
              <Image
                src="/icons/leaf-pin-white.png"
                alt="FarmConnect"
                width={36}
                height={36}
                priority
                className="w-full h-full object-contain"
              />
            </Link>
          </div>
        </header>

        {/* Elevated White Celebration Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: FARM_EASE }}
          className="mx-4 -mt-12 bg-white rounded-3xl border border-[#E5ECE7] p-6 text-center shadow-md relative z-10"
        >
          {/* Celebration Checkmark with Harvest-Gold Sparkles */}
          <div className="relative w-28 h-24 mx-auto flex items-center justify-center">
            <svg
              viewBox="0 0 120 96"
              fill="none"
              className="pointer-events-none select-none absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              {/* Gold radiating lines */}
              <g stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" opacity="0.75">
                <line x1="22" y1="22" x2="31" y2="30" />
                <line x1="98" y1="22" x2="89" y2="30" />
                <line x1="18" y1="68" x2="29" y2="62" />
                <line x1="102" y1="68" x2="91" y2="62" />
                <line x1="60" y1="6" x2="60" y2="14" />
              </g>
              {/* 4-point sparkles */}
              <path
                d="M28 14L30 20L36 22L30 24L28 30L26 24L20 22L26 20L28 14Z"
                fill="#F59E0B"
              />
              <path
                d="M94 64L95.5 68.5L100 70L95.5 71.5L94 76L92.5 71.5L88 70L92.5 68.5L94 64Z"
                fill="#F59E0B"
              />
              <circle cx="96" cy="18" r="2.2" fill="#FBBF24" />
              <circle cx="24" cy="74" r="2" fill="#FBBF24" />
            </svg>
            <div className="w-16 h-16 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shadow-sm relative z-10">
              <Clock className="w-8 h-8 stroke-[2.5]" aria-hidden="true" />
            </div>
          </div>

          <h1 className="text-2xl font-bold text-[#122B1D] tracking-tight mt-2">
            Order Request Sent!
          </h1>
          <p className="text-[13px] text-[#526358] mt-1 leading-relaxed">
            Sent to {farmNames.length} local{" "}
            {farmNames.length === 1 ? "farm" : "farms"}. You will receive confirmation once the farmer approves your request.
          </p>

          <div className="mt-3.5">
            <span className="inline-block bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-semibold px-3.5 py-1.5 rounded-full">
              Request #{displayCode} • ₹{totalPayable} ({paymentLabel}) • Awaiting Farm Approval
            </span>
          </div>

          {/* Participating Farms Row */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-[#122B1D]">
            {farmNames.map((farm, idx) => (
              <React.Fragment key={farm}>
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[#94A3B8]">
                    •
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  {idx % 2 === 0 ? (
                    <Sprout
                      className="w-3.5 h-3.5 text-[#1B5E20]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Tractor
                      className="w-3.5 h-3.5 text-[#1B5E20]"
                      aria-hidden="true"
                    />
                  )}
                  <span>{farm}</span>
                </span>
              </React.Fragment>
            ))}
          </div>
        </motion.div>

        {/* Requested Delivery Card */}
        <section
          aria-label="Requested Delivery Window"
          className="mx-4 mt-4 bg-white rounded-2xl border border-[#E5ECE7] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#122B1D]">
              <Clock className="w-4 h-4 text-[#122B1D]" aria-hidden="true" />
              <span>Requested Delivery Slot</span>
            </span>
            <span className="rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 flex-shrink-0">
              PENDING APPROVAL
            </span>
          </div>

          <p className="text-lg font-bold text-[#122B1D] mt-2">
            {slot === "DAWN"
              ? "Today, 7:30 AM – 9:00 AM"
              : "Today, 5:00 PM – 7:00 PM"}
          </p>
          <p className="text-xs text-[#526358] mt-0.5">
            {slot === "DAWN" ? "Express Dawn Delivery" : "Evening Harvest Slot"} •{" "}
            Delivering to Home, {addressShort}
          </p>
          <p className="text-xs font-medium text-[#92400E] mt-2.5">
            Request Sent ✓ → Waiting for Farmer Approval → Harvest &amp; Delivery
          </p>
        </section>

        {/* Direct Farmer Impact Card */}
        <section
          aria-label="Direct Farmer Impact"
          className="mx-4 mt-3.5 rounded-2xl bg-[#E8F3EA] border border-[#CDE3D1] p-4 space-y-1.5"
        >
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#122B1D]">
            <HeartHandshake
              className="w-4 h-4 text-[#1B5E20]"
              aria-hidden="true"
            />
            <span>Direct Farmer Impact</span>
          </div>
          <p className="text-xs text-[#122B1D] leading-relaxed">
            100% of ₹{totalPayable} goes directly to {formattedFarms} •{" "}
            <strong className="font-bold text-[#1B5E20]">
              You saved ₹{savings}
            </strong>
          </p>
        </section>

        {/* Compact Summary Line */}
        <p className="text-xs text-[#526358] mt-4 text-center px-4">
          {placedUnits} {placedUnits === 1 ? "item" : "items"}: {formattedItems}{" "}
          • Packed fresh from fields
        </p>

        {/* Bottom Actions */}
        <div className="px-4 mt-3.5 space-y-3.5 text-center">
          <Link
            href={
              primaryOrderId
                ? `/buyer/orders/${primaryOrderId}`
                : "/buyer/orders"
            }
            className="w-full rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.99] text-white font-semibold text-[15px] py-4 flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <span>Track Approval &amp; Order Status</span>
            <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </Link>

          <Link
            href="/buyer/explore"
            className="inline-block text-sm font-semibold text-[#1B5E20] hover:text-[#144718] underline underline-offset-4 transition-colors"
          >
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[440px] mx-auto min-h-dvh lg:min-h-0 bg-[#F8FAF8] lg:my-6 lg:rounded-[28px] lg:border lg:border-[#E5ECE7] lg:shadow-sm lg:overflow-hidden flex flex-col justify-between">
      <div>
        {/* Topographic Deep-Emerald Header */}
        <TopographicEmeraldHeader
          title="Express Checkout"
          backHref="/buyer/cart"
          backLabel="Back to My Cart"
          centered
        />

        <div className="px-4 pt-4 pb-6 space-y-4">
          {maintenanceMode && (
            <div
              role="alert"
              className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs font-medium text-amber-900"
            >
              Marketplace checkout is temporarily paused for maintenance.
            </div>
          )}

          {/* 1. Delivery Address Card */}
          <section
            aria-label="Delivery Address"
            className="bg-white rounded-2xl border border-[#E5ECE7] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#526358]">
                <MapPin className="w-3.5 h-3.5 text-[#526358]" aria-hidden="true" />
                <span>Delivery Address</span>
              </span>
              <button
                type="button"
                onClick={() => setEditingAddress((prev) => !prev)}
                className="text-xs font-semibold text-[#1B5E20] underline underline-offset-4 hover:text-[#144718] cursor-pointer"
              >
                {editingAddress ? "Done" : "Change"}
              </button>
            </div>

            <p className="text-[15px] font-bold text-[#122B1D] mt-1.5">Home</p>
            <p className="text-xs text-[#526358] mt-0.5 leading-relaxed">
              {displayAddress}
            </p>

            {editingAddress && (
              <div className="mt-3 pt-3 border-t border-[#EDF2EE] space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {FARM_CLUSTER_LOCATIONS.map((loc) => {
                    const active = loc.name === activeLocation.name;
                    return (
                      <button
                        key={loc.name}
                        type="button"
                        onClick={() => setLocation(loc)}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer",
                          active
                            ? "bg-[#1B5E20] text-white border-[#1B5E20]"
                            : "bg-[#F8FAF8] text-[#122B1D] border-[#DCE5DF]"
                        )}
                      >
                        {loc.shortName}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={customAddress}
                  onChange={(e) => setCustomAddress(e.target.value)}
                  placeholder="Optional street / landmark details"
                  aria-label="Custom delivery address"
                  className="w-full h-10 px-3 rounded-xl border border-[#DCE5DF] text-xs text-[#122B1D] focus:outline-none focus:border-[#1B5E20]"
                />
              </div>
            )}
          </section>

          {/* 2. Interactive Delivery Speed Selector */}
          <section aria-label="Delivery Speed">
            <h2 className="text-[15px] font-bold text-[#122B1D] mb-2.5">
              Delivery Speed
            </h2>
            <div className="space-y-2.5" role="radiogroup" aria-label="Delivery speed">
              {/* Express Dawn Slot */}
              <button
                type="button"
                role="radio"
                aria-checked={deliverySlot === "DAWN"}
                onClick={() => setDeliverySlot("DAWN")}
                className={cn(
                  "w-full text-left rounded-2xl p-4 flex items-center justify-between gap-3 transition-all cursor-pointer",
                  deliverySlot === "DAWN"
                    ? "border-2 border-[#1B5E20] bg-[#F3F9F4] shadow-xs"
                    : "border border-[#E5ECE7] bg-white hover:border-[#1B5E20]/35"
                )}
              >
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-[#F59E0B] text-white text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 mb-1.5">
                    {deliveryFee === 0
                      ? "EXPRESS DAWN DELIVERY • FREE"
                      : `EXPRESS DAWN DELIVERY • ₹${deliveryFee}`}
                  </span>
                  <p className="text-[15px] font-bold text-[#122B1D] leading-snug">
                    Today, 7:30 AM – 9:00 AM
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#526358]">
                    <Leaf
                      className="w-3.5 h-3.5 text-[#1B5E20] flex-shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Picked at 6:00 AM • Direct from {Math.max(1, farmCount)}{" "}
                      {farmCount === 1 ? "farm" : "farms"}
                    </span>
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all",
                    deliverySlot === "DAWN"
                      ? "bg-[#1B5E20] text-white"
                      : "border-2 border-[#DCE5DF] bg-white"
                  )}
                >
                  {deliverySlot === "DAWN" && (
                    <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                  )}
                </span>
              </button>

              {/* Evening Harvest Slot */}
              <button
                type="button"
                role="radio"
                aria-checked={deliverySlot === "EVENING"}
                onClick={() => setDeliverySlot("EVENING")}
                className={cn(
                  "w-full text-left rounded-2xl p-4 flex items-center justify-between gap-3 transition-all cursor-pointer",
                  deliverySlot === "EVENING"
                    ? "border-2 border-[#1B5E20] bg-[#F3F9F4] shadow-xs"
                    : "border border-[#E5ECE7] bg-white hover:border-[#1B5E20]/35"
                )}
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#122B1D] leading-snug">
                    Evening Harvest Slot • 5:00 PM – 7:00 PM
                  </p>
                  <p className="text-xs text-[#526358] mt-1">
                    Picked at 2:30 PM • Direct from farms
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all",
                    deliverySlot === "EVENING"
                      ? "bg-[#1B5E20] text-white"
                      : "border-2 border-[#DCE5DF] bg-white"
                  )}
                >
                  {deliverySlot === "EVENING" && (
                    <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                  )}
                </span>
              </button>
            </div>
          </section>

          {/* 3. Payment Method Card */}
          <section aria-label="Payment Method">
            <h2 className="text-[15px] font-bold text-[#122B1D] mb-2.5">
              Payment Method
            </h2>
            <div
              className="bg-white rounded-2xl border border-[#E5ECE7] divide-y divide-[#EDF2EE] overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
              role="radiogroup"
              aria-label="Payment method"
            >
              {/* UPI Row */}
              <div>
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentChoice === "UPI"}
                  onClick={() => setPaymentChoice("UPI")}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFDFB] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0",
                        paymentChoice === "UPI"
                          ? "border-[#1B5E20]"
                          : "border-[#CBD5CE]"
                      )}
                    >
                      {paymentChoice === "UPI" && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1B5E20]" />
                      )}
                    </span>
                    <span className="text-sm font-medium text-[#122B1D] truncate">
                      UPI • GPay / PhonePe
                    </span>
                  </div>

                  {/* Mini Payment Badges */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-[9px] font-extrabold text-[#122B1D] tracking-tight">
                      UPI
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-5 h-5 rounded bg-blue-50 border border-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-600"
                    >
                      G
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-5 h-5 rounded bg-[#5F259F] text-white flex items-center justify-center text-[10px] font-bold"
                    >
                      पे
                    </span>
                  </div>
                </button>

                {paymentChoice === "UPI" && (
                  <div className="px-4 pb-3 pt-0.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowUpiQr((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B5E20] hover:underline cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {showUpiQr ? "Hide UPI QR" : "Show farmer UPI QR & UTR"}
                      </span>
                    </button>

                    {showUpiQr && (
                      <div className="p-3 rounded-xl bg-[#F3F9F4] border border-[#DCE5DF] space-y-2.5">
                        <div className="flex items-center gap-3">
                          <div className="bg-white p-1.5 rounded-lg border border-[#DCE5DF] flex-shrink-0">
                            <QRCodeSVG value={upiUrl} size={76} level="M" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1 text-[11px]">
                            <p className="font-semibold text-[#122B1D]">
                              Pay ₹{toPay} directly
                            </p>
                            <div className="flex items-center gap-1.5">
                              <code className="text-[11px] text-[#526358] truncate">
                                {upiId}
                              </code>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(upiId);
                                  toast.success("UPI ID copied");
                                }}
                                aria-label="Copy UPI ID"
                                className="text-[#1B5E20] hover:opacity-80 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="Optional UPI / UTR reference"
                          aria-label="UPI transaction reference"
                          className="w-full h-9 px-3 rounded-lg bg-white border border-[#DCE5DF] text-xs text-[#122B1D] focus:outline-none focus:border-[#1B5E20]"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Cash on Delivery Row */}
              <button
                type="button"
                role="radio"
                aria-checked={paymentChoice === "COD"}
                onClick={() => setPaymentChoice("COD")}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFDFB] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0",
                      paymentChoice === "COD"
                        ? "border-[#1B5E20]"
                        : "border-[#CBD5CE]"
                    )}
                  >
                    {paymentChoice === "COD" && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1B5E20]" />
                    )}
                  </span>
                  <span className="text-sm font-medium text-[#122B1D] truncate">
                    Cash on Delivery
                  </span>
                </div>
                <Banknote
                  className="w-5 h-5 text-[#526358] flex-shrink-0"
                  aria-hidden="true"
                />
              </button>

              {/* Credit / Debit Card Row */}
              <button
                type="button"
                role="radio"
                aria-checked={paymentChoice === "CARD"}
                onClick={() => setPaymentChoice("CARD")}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFDFB] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0",
                      paymentChoice === "CARD"
                        ? "border-[#1B5E20]"
                        : "border-[#CBD5CE]"
                    )}
                  >
                    {paymentChoice === "CARD" && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1B5E20]" />
                    )}
                  </span>
                  <span className="text-sm font-medium text-[#122B1D] truncate">
                    Credit / Debit Card
                  </span>
                </div>
                <CreditCard
                  className="w-5 h-5 text-[#526358] flex-shrink-0"
                  aria-hidden="true"
                />
              </button>
            </div>
          </section>

          {/* 4. Order Summary Card */}
          <section aria-label="Order Summary">
            <h2 className="text-[15px] font-bold text-[#122B1D] mb-2.5">
              Order Summary
            </h2>
            <div className="bg-white rounded-2xl border border-[#E5ECE7] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#122B1D]">
                  {totalUnits} Item{totalUnits === 1 ? "" : "s"} from{" "}
                  {Math.max(1, farmCount)} Local Farm
                  {farmCount === 1 ? "" : "s"}
                </span>
                <span className="text-sm font-bold text-[#122B1D] tabular-nums">
                  ₹{toPay}
                </span>
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F3EA] text-[#1B5E20] text-xs font-semibold px-2.5 py-1">
                  <Leaf className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                  <span>Saved ₹{totalSavings} directly from farmers</span>
                </span>
              </div>

              <p className="text-xs text-[#526358] leading-relaxed">
                {activeItems
                  .map(
                    (i) =>
                      `${i.product.name} (${
                        i.product.packSize || `1 ${i.product.unit}`
                      })`
                  )
                  .join(" • ")}
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Sticky Bottom Place Order Bar */}
      <div className="sticky bottom-0 z-20 bg-white border-t border-gray-200 px-4 py-3.5 pb-[max(env(safe-area-inset-bottom),0.875rem)] flex items-center justify-between gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
        <div>
          <p className="text-lg font-bold text-[#122B1D] leading-none tabular-nums">
            ₹{toPay}
          </p>
          <p className="text-[11px] font-medium text-[#526358] mt-1">
            Total Payable
          </p>
        </div>

        <button
          type="button"
          disabled={loading || maintenanceMode}
          onClick={handlePlaceOrder}
          className="rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.985] text-white font-semibold text-sm px-7 py-3.5 inline-flex items-center gap-2 shadow-sm transition-all disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Placing Order...</span>
            </>
          ) : (
            <>
              <span>Place Order</span>
              <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
