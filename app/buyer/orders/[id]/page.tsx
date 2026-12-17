"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Bike,
  Check,
  ChevronDown,
  Clock,
  Crosshair,
  Flag,
  Leaf,
  Minus,
  Phone,
  Plus,
  Star,
  Sun,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_ORDERS } from "@/data/demo";
import { useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";
import { cn, getOrderStatusLabel } from "@/lib/utils";
import type { Order, OrderItem, OrderStatus } from "@/types/order";
import { toast } from "sonner";

interface DetailedOrder extends Order {
  farmerAddress?: string;
  farmerPhone?: string;
}

function FarmRouteMap({
  primaryFarm,
  secondaryFarm,
  destinationShort,
  status,
  zoom,
  onZoomIn,
  onZoomOut,
  onReset,
}: {
  primaryFarm: string;
  secondaryFarm: string;
  destinationShort: string;
  status: OrderStatus;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}) {
  // Position courier marker dynamically along route
  const courierPos =
    status === "COMPLETED"
      ? { x: 295, y: 102 }
      : status === "READY"
      ? { x: 262, y: 122 }
      : { x: 246, y: 132 };

  return (
    <div className="relative h-[285px] w-full overflow-hidden bg-[#EDF3EE] select-none">
      {/* Zoomable Local Map Canvas */}
      <div
        className="w-full h-full transition-transform duration-200 origin-center"
        style={{ transform: `scale(${zoom})` }}
      >
        <svg
          viewBox="0 0 440 285"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-label="Live farm delivery route map"
        >
          {/* Base Sage Land & Parks */}
          <rect width="440" height="285" fill="#EDF3EE" />
          <path
            d="M0 155Q90 135 160 190T320 215L440 195V285H0Z"
            fill="#E3ECE5"
          />
          <path d="M18 28Q88 12 136 52T190 92L0 105Z" fill="#E4EEE6" />

          {/* Soft Netravati River Waterway */}
          <path
            d="M412 -10C374 52 384 128 338 188C296 244 270 264 236 296"
            stroke="#BDD9EA"
            strokeWidth="20"
            strokeLinecap="round"
            fill="none"
          />
          <text
            x="312"
            y="246"
            transform="rotate(-38 312 246)"
            fill="#5D8BA6"
            fontSize="12"
            fontStyle="italic"
            fontWeight="600"
          >
            Netravati
          </text>

          {/* Local White Street & Rural Road Grid */}
          <g stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M-10 42L145 78L295 36L450 56" strokeWidth="5" />
            <path d="M-10 120L128 112L265 148L450 116" strokeWidth="5.5" />
            <path d="M-10 210L165 182L340 232L450 202" strokeWidth="5" />
            <path d="M88 -10L64 115L120 295" strokeWidth="4.5" />
            <path d="M214 -10L202 140L188 295" strokeWidth="4.5" />
            <path d="M312 -10L342 128L395 295" strokeWidth="6" />
            <path d="M140 42L185 104L245 84" strokeWidth="3" />
            <path d="M28 164L96 156L138 225" strokeWidth="3" />
            <path d="M250 178L318 162L364 112" strokeWidth="3.5" />
          </g>

          {/* Glowing Active Delivery Route */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Soft Emerald Glow */}
            <path
              d="M62 88L68 124C74 134 94 130 116 122C136 114 148 138 158 154C186 174 220 156 298 102"
              stroke="#4ADE80"
              strokeOpacity="0.45"
              strokeWidth="10"
            />
            <path
              d="M124 214C140 198 148 176 158 154"
              stroke="#4ADE80"
              strokeOpacity="0.45"
              strokeWidth="9"
            />
            {/* Core #1B5E20 Route */}
            <path
              d="M62 88L68 124C74 134 94 130 116 122C136 114 148 138 158 154C186 174 220 156 298 102"
              stroke="#1B5E20"
              strokeWidth="4.5"
            />
            <path
              d="M124 214C140 198 148 176 158 154"
              stroke="#1B5E20"
              strokeWidth="4"
            />
          </g>

          {/* Town Label */}
          <text
            x="298"
            y="142"
            fill="#122B1D"
            fontSize="12"
            fontWeight="700"
          >
            {destinationShort}
          </text>

          {/* Farm Pin 1 */}
          <g transform="translate(62, 88)">
            <path
              d="M0 0C-9 -12 -14 -20 -14 -27C-14 -34.7 -7.7 -41 0 -41C7.7 -41 14 -34.7 14 -27C14 -20 9 -12 0 0Z"
              fill="#1B5E20"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <path
              d="M-4 -25C-4 -30 0 -33 5 -33C5 -28 2 -24 -4 -25Z"
              fill="#FFFFFF"
            />
          </g>

          {/* Farm Pin 2 */}
          <g transform="translate(124, 214)">
            <path
              d="M0 0C-8 -11 -13 -18 -13 -24.5C-13 -31.7 -7.2 -37.5 0 -37.5C7.2 -37.5 13 -31.7 13 -24.5C13 -18 8 -11 0 0Z"
              fill="#1B5E20"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <path
              d="M-3.5 -22.5C-3.5 -27 0 -30 4.5 -30C4.5 -25.5 2 -22 -3.5 -22.5Z"
              fill="#FFFFFF"
            />
          </g>

          {/* Destination Home Pin */}
          <g transform="translate(298, 102)">
            <path
              d="M0 0C-9 -12 -14 -20 -14 -27C-14 -34.7 -7.7 -41 0 -41C7.7 -41 14 -34.7 14 -27C14 -20 9 -12 0 0Z"
              fill="#1B5E20"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <path
              d="M-6 -26L0 -32L6 -26V-20H2V-24H-2V-20H-6V-26Z"
              fill="#FFFFFF"
            />
          </g>

          {/* Live Courier Scooter Marker */}
          <g transform={`translate(${courierPos.x}, ${courierPos.y})`}>
            <circle r="21" fill="#388E3C" fillOpacity="0.18" />
            <circle
              r="15"
              fill="#FFFFFF"
              stroke="#1B5E20"
              strokeWidth="2.5"
            />
            <circle cx="-5.5" cy="5.5" r="2.2" fill="#1B5E20" />
            <circle cx="5.5" cy="5.5" r="2.2" fill="#1B5E20" />
            <path
              d="M-6.5 3.5H4.5L2 -2.5H-1.5M1.5 -2.5L3 -6H5.5M-5.5 3.5L-3 -1.5H0.5"
              stroke="#1B5E20"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        </svg>

        {/* Callout Pill Labels Positioned Cleanly Within Map Bounds */}
        <div className="pointer-events-none absolute left-[18%] top-[18%] bg-[#1B5E20] text-white text-[10px] font-semibold px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap max-w-[165px] truncate">
          {primaryFarm} • 6:00 AM Pick
        </div>

        <div className="pointer-events-none absolute left-[32%] top-[66%] bg-white/95 text-[#122B1D] border border-[#DCE5DF] text-[10px] font-semibold px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap max-w-[135px] truncate">
          {secondaryFarm}
        </div>

        <div className="pointer-events-none absolute right-[8%] top-[12%] bg-white/95 text-[#122B1D] border border-[#DCE5DF] text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap">
          Home • {destinationShort}
        </div>
      </div>

      {/* Floating Right-Side Map Controls */}
      <div className="absolute right-3 bottom-8 z-10 flex flex-col gap-2">
        <button
          type="button"
          onClick={onReset}
          aria-label="Re-center route map"
          className="w-9 h-9 rounded-xl bg-white hover:bg-gray-50 text-[#122B1D] shadow-md border border-gray-100 flex items-center justify-center cursor-pointer transition-colors"
        >
          <Crosshair className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="bg-white rounded-xl shadow-md border border-gray-100 divide-y divide-gray-100 overflow-hidden flex flex-col">
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Zoom in map"
            className="w-9 h-8 hover:bg-gray-50 text-[#122B1D] flex items-center justify-center cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out map"
            className="w-9 h-8 hover:bg-gray-50 text-[#122B1D] flex items-center justify-center cursor-pointer transition-colors"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrderTrackingPage() {
  const params = useParams();
  const mounted = useMounted();
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const activeLocation = mounted ? selectedLocation.shortName : "Bantwal";

  const orderId = typeof params?.id === "string" ? params.id : "";

  const [order, setOrder] = useState<DetailedOrder | null>(null);
  const prevStatusRef = useRef<OrderStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapZoom, setMapZoom] = useState(1);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Dialog states preserved from original OrderDetailPage
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<
    "QUALITY_ISSUE" | "DELIVERY_DELAY" | "INCORRECT_QUANTITY" | "OTHER"
  >("QUALITY_ISSUE");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  async function handleCancelOrder() {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      if (res.ok) {
        setOrder((prev) => (prev ? { ...prev, status: "CANCELLED" } : prev));
        try {
          const cached = localStorage.getItem(`order_${order.id}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            parsed.status = "CANCELLED";
            localStorage.setItem(`order_${order.id}`, JSON.stringify(parsed));
          }
          const recent = JSON.parse(
            localStorage.getItem("recent_orders") || "[]"
          );
          const updatedRecent = recent.map((o: { id?: string }) =>
            o.id === order.id ? { ...o, status: "CANCELLED" } : o
          );
          localStorage.setItem("recent_orders", JSON.stringify(updatedRecent));
        } catch {
          // Ignore cache sync errors
        }
        toast.success("Order cancelled successfully");
        setConfirmCancelOpen(false);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Failed to cancel order");
      }
    } catch {
      toast.error("Network error while cancelling order");
    } finally {
      setCancelling(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          farmerId: order.farmerId,
          rating,
          comment,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Unable to submit review.");
        return;
      }
      toast.success("Thank you! Your review has been published.");
      setReviewSubmitted(true);
      setReviewOpen(false);
    } catch {
      toast.error("Network error while submitting review.");
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    if (reportDetails.trim().length < 10) {
      toast.error("Please enter at least 10 characters describing the issue.");
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          farmerId: order.farmerId,
          type: reportType,
          details: reportDetails.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Unable to submit report.");
        return;
      }
      toast.success("Issue reported to FarmConnect Admin.");
      setReportDetails("");
      setReportOpen(false);
    } catch {
      toast.error("Network error while submitting report.");
    } finally {
      setSubmittingReport(false);
    }
  }

  useEffect(() => {
    if (!orderId) return;
    let active = true;

    async function fetchRemoteOrder(showSpinner: boolean) {
      if (showSpinner) setLoading(true);
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
        if (!active) return false;

        if (res.ok) {
          const data = await res.json();
          if (data?.order) {
            const incomingStatus = data.order.status as OrderStatus;
            if (
              prevStatusRef.current === "REQUESTED" &&
              incomingStatus === "ACCEPTED"
            ) {
              toast.success("Good news! Your order has been confirmed by the farmer.");
            } else if (
              prevStatusRef.current &&
              prevStatusRef.current !== incomingStatus &&
              incomingStatus === "READY"
            ) {
              toast.success("Your harvest order is ready for pickup or delivery!");
            }
            prevStatusRef.current = incomingStatus;
            setOrder(data.order);
            try {
              localStorage.setItem(
                `order_${orderId}`,
                JSON.stringify(data.order)
              );
            } catch {
              // Ignore
            }
            return true;
          }
        }
      } catch {
        // Fall through to cached/demo lookup
      } finally {
        if (active && showSpinner) setLoading(false);
      }
      return false;
    }

    fetchRemoteOrder(true).then((foundRemote) => {
      if (!active || foundRemote) return;

      try {
        const cached = localStorage.getItem(`order_${orderId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          prevStatusRef.current = parsed.status || "REQUESTED";
          setOrder(parsed);
          return;
        }
      } catch {
        // Ignore
      }

      const staticDemo = DEMO_ORDERS.find((o) => o.id === orderId);
      if (staticDemo) {
        prevStatusRef.current = staticDemo.status;
        setOrder(staticDemo);
      }
    });

    // Visibility-aware polling every 10s so farmer approval reflects live on buyer screen
    const interval = setInterval(() => {
      const current = prevStatusRef.current;
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "visible" &&
        current &&
        !["COMPLETED", "CANCELLED", "REJECTED"].includes(current)
      ) {
        void fetchRemoteOrder(false);
      }
    }, 10000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="p-8 max-w-md mx-auto">
        <PageLoader />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8 max-w-md mx-auto text-center space-y-4">
        <h1 className="text-xl font-bold text-[#122B1D]">Order Not Found</h1>
        <p className="text-sm text-[#526358]">
          We couldn&apos;t find this order. It may have expired or belongs to another account.
        </p>
        <Link href="/buyer/orders" className={buttonVariants()}>
          View All Orders
        </Link>
      </div>
    );
  }

  const orderStatus = (order.status || "REQUESTED") as OrderStatus;
  const isRequested = orderStatus === "REQUESTED";
  const isAccepted = orderStatus === "ACCEPTED";
  const isPreparing = orderStatus === "PREPARING";
  const isReady = orderStatus === "READY";
  const isCompleted = orderStatus === "COMPLETED";
  const isCancelledOrRejected =
    orderStatus === "CANCELLED" || orderStatus === "REJECTED";
  const shortCode = `FC-${order.id.slice(-4).toUpperCase()}`;

  const primaryFarm = order.farmName || order.farmerName || "Joseph's Farm";
  const secondaryFarm =
    primaryFarm === "Shanti Farms" ? "Green Acres" : "Shanti Farms";
  const orderItems = order.items || [];
  const totalUnits = orderItems.reduce((sum, i) => sum + i.quantity, 0) || 1;
  const totalPaid = Math.round(Number(order.totalAmount || 0));

  const isEvening = order.notes?.includes("Evening Harvest");
  const etaHeaderText = isCompleted
    ? "Delivered"
    : isCancelledOrRejected
    ? getOrderStatusLabel(orderStatus)
    : isRequested
    ? "Awaiting Approval"
    : isAccepted
    ? "Order Confirmed"
    : isPreparing
    ? "Packing Harvest"
    : "Arriving in 18 mins";

  const headlineStatus = isCompleted
    ? "Harvest Delivered"
    : orderStatus === "REJECTED"
    ? "Request Declined"
    : orderStatus === "CANCELLED"
    ? "Order Cancelled"
    : isRequested
    ? "Waiting for Farmer Approval"
    : isAccepted
    ? "Order Confirmed!"
    : isPreparing
    ? "Preparing Your Harvest"
    : "On the Way";

  const arrivalChipText = isCompleted
    ? "Delivered"
    : isRequested
    ? "Pending Approval"
    : isAccepted
    ? "Confirmed"
    : isEvening
    ? "6:15 PM Slot"
    : "7:45 AM Arrival";

  const proximityMessage = isCancelledOrRejected
    ? orderStatus === "REJECTED"
      ? `${primaryFarm} could not fulfill this request. Reserved stock was released.`
      : "This order was cancelled and any reserved stock has been returned."
    : isRequested
    ? `Request sent to ${primaryFarm}. Your order will be confirmed as soon as the farmer approves it.`
    : isAccepted
    ? `Confirmed by ${primaryFarm}! Your order is queued for fresh harvest packing.`
    : isPreparing
    ? `${primaryFarm} is freshly harvesting and packing your items in eco-crates.`
    : isCompleted
    ? "Delivered safely by Ramesh Gowda."
    : "Ramesh is 1.4 km away, driving safely.";

  const stepState = (stepIdx: number): "done" | "active" | "pending" => {
    const rankMap: Record<OrderStatus, number> = {
      REQUESTED: 1,
      ACCEPTED: 2,
      PREPARING: 3,
      READY: 4,
      COMPLETED: 5,
      REJECTED: 0,
      CANCELLED: 0,
    };
    const currentRank = rankMap[orderStatus] ?? 1;
    if (isCompleted) return "done";
    if (stepIdx < currentRank) return "done";
    if (stepIdx === currentRank) return "active";
    return "pending";
  };

  const steps = [
    {
      title: "Order Request Sent",
      subtitle: `Submitted to ${primaryFarm} • Inventory reserved`,
      state: stepState(0),
    },
    {
      title: isRequested ? "Awaiting Farmer Approval" : "Confirmed by Farmer",
      subtitle: isRequested
        ? `${primaryFarm} is reviewing your request`
        : `${primaryFarm} approved your order request`,
      state: stepState(1),
    },
    {
      title: `Harvested & Packed at ${primaryFarm}`,
      subtitle:
        isPreparing || isReady || isCompleted
          ? "Quality checked & packed in eco-crates"
          : "Begins after farmer confirmation",
      state: stepState(2),
    },
    {
      title: "Out for Express Delivery",
      subtitle: isCompleted
        ? "Delivered safely by Ramesh Gowda"
        : isReady
        ? "Ramesh Gowda is on his way to your location"
        : "Dispatched once packing completes",
      state: stepState(3),
    },
    {
      title: `Delivered to ${activeLocation} Home`,
      subtitle: isCompleted
        ? "Completed & received"
        : isEvening
        ? "Target slot: 5:00 PM – 7:00 PM"
        : "Target slot: 7:30 AM – 9:00 AM",
      state: stepState(4),
    },
  ];

  return (
    <div className="w-full max-w-[440px] mx-auto min-h-dvh lg:min-h-0 bg-[#F8FAF8] lg:my-6 lg:rounded-[28px] lg:border lg:border-[#E5ECE7] lg:shadow-sm lg:overflow-hidden flex flex-col">
      {/* Compact Topographic Emerald Header */}
      <header className="relative bg-[#1B5E20] text-white overflow-hidden px-4 pt-[max(env(safe-area-inset-top),0.875rem)] pb-3.5">
        <svg
          viewBox="0 0 440 68"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          className="pointer-events-none select-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <rect width="440" height="68" fill="#1B5E20" />
          <g stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.1">
            <path d="M-15 24C45 8 92 38 155 20C215 4 265 32 325 18" />
            <path d="M-20 48C48 30 98 58 164 40C224 24 275 50 335 38" />
            <circle cx="40" cy="12" r="32" />
            <circle cx="40" cy="12" r="54" />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/buyer/orders"
              aria-label="Back to My Orders"
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
            </Link>
            <h1 className="text-[17px] sm:text-lg font-bold tracking-tight truncate">
              Track Order #{shortCode}
            </h1>
          </div>

          <span className="rounded-full bg-[#F59E0B] text-[#122B1D] text-[11px] font-bold px-3 py-1.5 inline-flex items-center gap-1.5 flex-shrink-0 shadow-xs whitespace-nowrap">
            <Bike className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
            <span>{etaHeaderText}</span>
          </span>
        </div>
      </header>

      {/* Interactive Local Farm Route Map (~42% viewport) */}
      <FarmRouteMap
        primaryFarm={primaryFarm}
        secondaryFarm={secondaryFarm}
        destinationShort={activeLocation}
        status={orderStatus}
        zoom={mapZoom}
        onZoomIn={() =>
          setMapZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))
        }
        onZoomOut={() =>
          setMapZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))
        }
        onReset={() => setMapZoom(1)}
      />

      {/* Floating White Bottom Sheet */}
      <div className="relative z-10 -mt-5 flex-1 bg-white rounded-t-[26px] px-5 pt-3 pb-6 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        {/* Drag Handle */}
        <div
          aria-hidden="true"
          className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3.5"
        />

        {/* ETA Header Row */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#122B1D] leading-tight">
            {headlineStatus}
          </h2>
          {!isCancelledOrRejected && (
            <span className="rounded-full bg-[#2E7D32] text-white text-xs font-semibold px-3 py-1 inline-flex items-center gap-1 flex-shrink-0">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{arrivalChipText}</span>
            </span>
          )}
        </div>

        {/* Subtitle */}
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#526358]">
          <Sun className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
          <span>
            {isEvening ? "Evening Harvest Slot" : "Express Dawn Delivery"} •{" "}
            {primaryFarm}
          </span>
        </p>

        {/* Status Callout Strip */}
        <div
          className={cn(
            "mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium",
            isRequested
              ? "bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E]"
              : isAccepted || isCompleted
              ? "bg-[#E8F3EA] border border-[#CDE3D1] text-[#1B5E20]"
              : orderStatus === "REJECTED"
              ? "bg-red-50 border border-red-200 text-red-700"
              : "bg-[#F3F6F4] text-[#122B1D]"
          )}
        >
          {proximityMessage}
        </div>

        {/* 4-Step Vertical Harvest & Delivery Timeline */}
        {!isCancelledOrRejected && (
          <div className="mt-4" aria-label="Harvest and delivery timeline">
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              return (
                <div key={step.title} className="flex items-stretch gap-3">
                  {/* Left Indicator + Connector */}
                  <div className="flex flex-col items-center">
                    {step.state === "done" ? (
                      <span className="w-5 h-5 rounded-full bg-[#1B5E20] text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                      </span>
                    ) : step.state === "active" ? (
                      <span className="relative w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="absolute inset-0 rounded-full bg-[#388E3C]/25 animate-ping" />
                        <span className="relative w-4 h-4 rounded-full bg-[#388E3C]/30 flex items-center justify-center">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#388E3C]" />
                        </span>
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-full border-2 border-dotted border-gray-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                      </span>
                    )}

                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "w-0.5 flex-1 my-1 min-h-[20px]",
                          step.state === "done"
                            ? "bg-[#1B5E20]"
                            : "bg-gray-200"
                        )}
                      />
                    )}
                  </div>

                  {/* Step Text */}
                  <div className={cn("min-w-0", !isLast ? "pb-3.5" : "pb-1")}>
                    <p
                      className={cn(
                        "text-[13px] leading-snug",
                        step.state === "pending"
                          ? "font-semibold text-gray-400"
                          : "font-bold text-[#122B1D]"
                      )}
                    >
                      {step.title}
                    </p>
                    <p
                      className={cn(
                        "text-xs mt-0.5",
                        step.state === "pending"
                          ? "text-gray-400"
                          : "text-[#526358]"
                      )}
                    >
                      {step.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Delivery Partner Card (shown once farmer confirms) OR Pending Cancel Strip */}
        {isRequested ? (
          <div className="mt-4 rounded-2xl border border-[#E5ECE7] bg-[#F8FAF8] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#122B1D]">
                Delivery Partner Assigned After Confirmation
              </p>
              <p className="text-[11px] text-[#526358] mt-0.5">
                Changed your mind before {primaryFarm} approves?
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-red-600 border-red-200 hover:bg-red-50 h-8 text-xs flex-shrink-0"
              onClick={() => setConfirmCancelOpen(true)}
            >
              Cancel Request
            </Button>
          </div>
        ) : (
          !isCancelledOrRejected && (
            <div className="mt-4 rounded-2xl border border-[#E5ECE7] bg-white p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[#1B5E20] text-white font-bold text-sm flex items-center justify-center flex-shrink-0 ring-2 ring-[#E8F3EA]">
                  RG
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#122B1D] truncate">
                    Ramesh Gowda
                  </p>
                  <p className="text-xs text-[#526358] flex items-center gap-1 flex-wrap">
                    <span>Farm Express Partner • 4.9</span>
                    <Star
                      className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] inline"
                      aria-hidden="true"
                    />
                    <span>(1,240 deliveries)</span>
                  </p>
                </div>
              </div>

              <a
                href={`tel:${order.farmerPhone || "+919448200001"}`}
                aria-label="Call delivery partner Ramesh Gowda"
                className="w-[42px] h-[42px] rounded-full bg-[#1B5E20] hover:bg-[#144718] text-white flex items-center justify-center flex-shrink-0 shadow-xs transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          )
        )}

        {/* Collapsible Order Details Bar */}
        <div className="mt-3.5 rounded-2xl border border-[#E5ECE7] bg-[#F8FAF8] overflow-hidden">
          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((prev) => !prev)}
            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#F1F5F2] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[13px] font-bold text-[#122B1D] whitespace-nowrap">
                {totalUnits} {totalUnits === 1 ? "Item" : "Items"} • ₹{totalPaid}{" "}
                {order.paymentStatus === "PAID"
                  ? "Paid"
                  : order.paymentMethod === "UPI"
                  ? "UPI"
                  : "COD"}
              </span>

              {/* Miniature Produce Thumbnails */}
              <div className="flex items-center -space-x-1 overflow-hidden">
                {orderItems.slice(0, 4).map((item: OrderItem) =>
                  item.productImage ? (
                    <Image
                      key={item.id}
                      src={item.productImage}
                      alt={item.productName || "Produce"}
                      width={20}
                      height={20}
                      className="w-5 h-5 rounded-full object-cover ring-1 ring-white"
                    />
                  ) : (
                    <span
                      key={item.id}
                      className="w-5 h-5 rounded-full bg-[#E8F3EA] text-[#1B5E20] flex items-center justify-center ring-1 ring-white"
                    >
                      <Leaf className="w-2.5 h-2.5" aria-hidden="true" />
                    </span>
                  )
                )}
              </div>
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E20] whitespace-nowrap flex-shrink-0">
              <span>View Order Details</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform duration-200",
                  detailsOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </span>
          </button>

          <AnimatePresence initial={false}>
            {detailsOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden border-t border-[#E5ECE7] bg-white"
              >
                <div className="p-4 space-y-3 text-xs">
                  <div className="space-y-2">
                    {orderItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-[#122B1D] font-medium truncate">
                          {item.productName} × {item.quantity}
                        </span>
                        <span className="font-semibold text-[#122B1D] tabular-nums">
                          ₹{Math.round(Number(item.subtotal))}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-dashed border-[#DCE5DF] pt-2.5 flex items-center justify-between text-[#526358]">
                    <span>Payment Method</span>
                    <span className="font-semibold text-[#122B1D]">
                      {order.paymentMethod === "UPI"
                        ? "UPI • GPay / PhonePe"
                        : "Cash on Delivery"}
                    </span>
                  </div>

                  {/* Secondary Order Actions (Cancel / Report / Review) */}
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    {orderStatus === "REQUESTED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-200 hover:bg-red-50 h-8 text-xs"
                        onClick={() => setConfirmCancelOpen(true)}
                      >
                        Cancel Order
                      </Button>
                    )}
                    {isCompleted && !reviewSubmitted && (
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 text-xs bg-[#1B5E20] hover:bg-[#144718]"
                        onClick={() => setReviewOpen(true)}
                      >
                        Write a Review
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1 h-8 text-xs"
                      onClick={() => setReportOpen(true)}
                    >
                      <Flag className="w-3 h-3" aria-hidden="true" />
                      Report Issue
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Write Review Dialog */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Review {primaryFarm}</DialogTitle>
            <DialogDescription>
              Help other buyers know about produce freshness and delivery.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReview} className="space-y-4 pt-2">
            <div>
              <span className="block text-sm font-medium text-brand-text mb-2">
                Rating
              </span>
              <div
                className="flex gap-2"
                role="radiogroup"
                aria-label="Star rating"
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    onClick={() => setRating(star)}
                    className="p-1 text-2xl transition-transform hover:scale-110 rounded"
                  >
                    <Star
                      aria-hidden="true"
                      className={`w-7 h-7 ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <Textarea
              label="Your Comments"
              placeholder="Tell others about produce quality and delivery..."
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReviewOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submittingReview}>
                {submittingReview ? "Submitting..." : "Submit Review"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Order Confirmation Dialog */}
      <Dialog open={confirmCancelOpen} onOpenChange={setConfirmCancelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this order? Reserved inventory will return to the farmer.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={cancelling}
              onClick={() => setConfirmCancelOpen(false)}
            >
              Keep Order
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={cancelling}
              onClick={handleCancelOrder}
            >
              {cancelling ? "Cancelling..." : "Yes, Cancel Order"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Issue Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report an Order Issue</DialogTitle>
            <DialogDescription>
              Submit a quality or delivery concern for Order #{shortCode}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReport} className="space-y-4 pt-2">
            <div>
              <label
                htmlFor="report-type"
                className="block text-sm font-medium text-brand-text mb-1.5"
              >
                Issue Type
              </label>
              <select
                id="report-type"
                value={reportType}
                onChange={(e) =>
                  setReportType(e.target.value as typeof reportType)
                }
                className="w-full h-10 rounded-lg border border-brand-border bg-white px-3 text-sm text-brand-text"
              >
                <option value="QUALITY_ISSUE">Quality Issue</option>
                <option value="DELIVERY_DELAY">Delivery Delay</option>
                <option value="INCORRECT_QUANTITY">Incorrect Quantity</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <Textarea
              label="Details"
              placeholder="Describe what went wrong (minimum 10 characters)..."
              rows={4}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReportOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submittingReport}>
                {submittingReport ? "Submitting..." : "Submit Report"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
