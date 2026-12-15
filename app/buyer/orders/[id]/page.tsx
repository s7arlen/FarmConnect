"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle, Circle, MapPin, Calendar, Package, Star, Leaf, Phone, Flag } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_ORDERS } from "@/data/demo";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getOrderStatusLabel,
  getOrderStatusColor,
} from "@/lib/utils";
import type { Order, OrderItem, OrderStatus } from "@/types/order";
import { toast } from "sonner";

const ORDER_TIMELINE: { status: OrderStatus; label: string; description: string }[] = [
  { status: "REQUESTED", label: "Order Requested", description: "Your order request has been sent" },
  { status: "ACCEPTED", label: "Farmer Accepted", description: "The farmer has accepted your order" },
  { status: "PREPARING", label: "Preparing", description: "The farmer is preparing your produce" },
  { status: "READY", label: "Ready", description: "Your order is ready for pickup/delivery" },
  { status: "COMPLETED", label: "Completed", description: "Order successfully completed" },
];

const STATUS_ORDER: OrderStatus[] = ["REQUESTED", "ACCEPTED", "PREPARING", "READY", "COMPLETED"];

interface DetailedOrder extends Order {
  farmerAddress?: string;
  farmerPhone?: string;
}

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = typeof params?.id === "string" ? params.id : "";

  const [order, setOrder] = useState<DetailedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<"QUALITY_ISSUE" | "DELIVERY_DELAY" | "INCORRECT_QUANTITY" | "OTHER">("QUALITY_ISSUE");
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
          const recent = JSON.parse(localStorage.getItem("recent_orders") || "[]");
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

  useEffect(() => {
    if (!orderId) return;
    let active = true;

    async function loadOrder() {
      setLoading(true);
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
        if (!active) return;

        if (res.ok) {
          const data = await res.json();
          if (data?.order) {
            setOrder(data.order);
            try {
              localStorage.setItem(`order_${orderId}`, JSON.stringify(data.order));
            } catch {
              // Ignore
            }
            return;
          }
        }
      } catch {
        // Fall through to cached/demo lookup on offline error
      }

      if (!active) return;

      // Fallback to localStorage cache or static demo order
      try {
        const cached = localStorage.getItem(`order_${orderId}`);
        if (cached) {
          setOrder(JSON.parse(cached));
          return;
        }
      } catch {
        // Ignore
      }

      const staticDemo = DEMO_ORDERS.find((o) => o.id === orderId);
      if (staticDemo) {
        setOrder(staticDemo);
      }
    }

    loadOrder().finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <PageLoader />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8 max-w-md mx-auto text-center space-y-4">
        <h1 className="text-xl font-bold text-brand-text">Order Not Found</h1>
        <p className="text-sm text-brand-muted">
          We couldn&apos;t find this order. It may have expired or belongs to another account.
        </p>
        <Link href="/buyer/orders" className={buttonVariants()}>
          View All Orders
        </Link>
      </div>
    );
  }

  const currentIdx = STATUS_ORDER.indexOf((order.status || "REQUESTED") as OrderStatus);
  const isRejected = order.status === "REJECTED";
  const isCancelled = order.status === "CANCELLED";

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

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <Link
        href="/buyer/orders"
        className="inline-flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-green mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        My Orders
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-brand-text">Order Details</h1>
          <p className="text-sm text-brand-muted">#{order.id.slice(0, 12).toUpperCase()}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Badge className={getOrderStatusColor(order.status)} variant="secondary">
            {getOrderStatusLabel(order.status)}
          </Badge>
          {order.status === "REQUESTED" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
              onClick={() => setConfirmCancelOpen(true)}
            >
              Cancel Order
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setReportOpen(true)}
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            Report Issue
          </Button>
        </div>
      </div>

      {/* Timeline */}
      {!isRejected && !isCancelled && (
        <Card className="mb-6">
          <CardContent className="p-6">
            <h2 className="font-semibold text-brand-text mb-5">Order Status</h2>
            <div className="space-y-0">
              {ORDER_TIMELINE.map((step, i) => {
                const isDone = i <= currentIdx;
                const isCurrent = i === currentIdx;

                return (
                  <div key={step.status} className="flex items-start gap-4">
                    <div className="flex flex-col items-center">
                      <motion.div
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          isDone ? "bg-brand-green text-white" : "bg-brand-light text-brand-muted"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4" aria-hidden="true" />
                        )}
                      </motion.div>
                      {i < ORDER_TIMELINE.length - 1 && (
                        <div
                          className={`w-0.5 h-8 ${
                            i < currentIdx ? "bg-brand-green" : "bg-brand-border"
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-6">
                      <p
                        className={`text-sm font-semibold ${
                          isDone ? "text-brand-text" : "text-brand-muted"
                        }`}
                      >
                        {step.label}
                        {isCurrent && (
                          <span className="ml-2 text-xs font-normal text-brand-green">
                            ← Current
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-brand-muted mt-0.5">{step.description}</p>
                      {i === 0 && (
                        <p className="text-xs text-brand-muted/70 mt-0.5">
                          Placed: {formatDateTime(order.createdAt)}
                        </p>
                      )}
                      {isCurrent && i > 0 && (
                        <p className="text-xs text-brand-muted/70 mt-0.5">
                          Updated: {formatDateTime(order.updatedAt)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {(isRejected || isCancelled) && (
        <Card className="mb-6 border-brand-error/20">
          <CardContent className="p-5 text-center">
            <p className="font-semibold text-brand-error">
              {isRejected ? "Order Rejected" : "Order Cancelled"}
            </p>
            <p className="text-sm text-brand-muted mt-1">
              {isRejected
                ? "The farmer was unable to fulfill this order."
                : "This order has been cancelled."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Order Info */}
      <Card className="mb-5">
        <CardContent className="p-5 space-y-3">
          <h2 className="font-semibold text-brand-text mb-2">Order Info</h2>
          <div className="flex items-center gap-2 text-sm text-brand-muted">
            <MapPin className="w-4 h-4 text-brand-green flex-shrink-0" aria-hidden="true" />
            <span>
              {order.fulfillmentMethod === "PICKUP" ? "Farm Pickup" : "Local Delivery"}
              {order.farmerAddress ? ` · ${order.farmerAddress}` : ""}
            </span>
          </div>
          {order.farmerPhone && (
            <div className="flex items-center gap-2 text-sm text-brand-muted">
              <Phone className="w-4 h-4 text-brand-green flex-shrink-0" aria-hidden="true" />
              <span>{order.farmerPhone}</span>
            </div>
          )}
          {order.preferredDate && (
            <div className="flex items-center gap-2 text-sm text-brand-muted">
              <Calendar className="w-4 h-4 text-brand-green flex-shrink-0" aria-hidden="true" />
              <span>Preferred: {formatDate(order.preferredDate)}</span>
            </div>
          )}
          {order.notes && (
            <div className="flex items-start gap-2 text-sm text-brand-muted whitespace-pre-line">
              <Package className="w-4 h-4 text-brand-green mt-0.5 flex-shrink-0" aria-hidden="true" />
              <span>{order.notes}</span>
            </div>
          )}
          <Separator />
          <div className="flex items-center justify-between text-sm">
            <span className="text-brand-muted">Farm</span>
            <Link
              href={`/buyer/farmers/${order.farmerId}`}
              className="font-semibold text-brand-green hover:underline"
            >
              {order.farmName || "Local Farm"}
            </Link>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-brand-muted">Placed</span>
            <span className="text-brand-text">{formatDateTime(order.createdAt)}</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between text-sm">
            <span className="text-brand-muted">Payment Method</span>
            <span className="font-medium text-brand-text">
              {order.paymentMethod === "UPI" ? "Direct UPI Transfer" : "Cash on Delivery / Pickup"}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-brand-muted">Payment Status</span>
            <Badge
              variant="outline"
              className={
                order.paymentStatus === "PAID"
                  ? "text-emerald-600 border-emerald-300 bg-emerald-50"
                  : "text-amber-600 border-amber-300 bg-amber-50"
              }
            >
              {order.paymentStatus === "PAID" ? "Paid" : "Payment Pending"}
            </Badge>
          </div>
          {order.paymentReference && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-brand-muted">UPI Ref / UTR</span>
              <span className="font-mono text-xs text-brand-text">{order.paymentReference}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-xs text-brand-muted">
            <span>Processing Fee</span>
            <span className="font-semibold text-brand-green">₹0 (Zero commission)</span>
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      <Card className="mb-5">
        <CardContent className="p-5">
          <h2 className="font-semibold text-brand-text mb-4">Items</h2>
          <div className="space-y-4">
            {order.items?.map((item: OrderItem & { productUnit?: string }) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-brand-light flex-shrink-0">
                  {item.productImage ? (
                    <Image
                      src={item.productImage}
                      alt={item.productName || "Produce item"}
                      width={48}
                      height={48}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-600">
                      <Leaf className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-brand-text text-sm truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-brand-muted">
                    {item.quantity} {item.productUnit || ""} × {formatCurrency(Number(item.unitPrice))}
                  </p>
                </div>
                <p className="font-semibold text-brand-text">
                  {formatCurrency(Number(item.subtotal))}
                </p>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-bold text-brand-text">
            <span>Total</span>
            <span>{formatCurrency(Number(order.totalAmount))}</span>
          </div>
        </CardContent>
      </Card>

      {/* CTA for completed orders */}
      {order.status === "COMPLETED" && (
        <Card className="bg-brand-light border-brand-green/20">
          <CardContent className="p-5 text-center">
            {reviewSubmitted ? (
              <div className="flex flex-col items-center">
                <CheckCircle className="w-8 h-8 text-brand-green mb-1.5" aria-hidden="true" />
                <p className="font-semibold text-brand-text">Review Submitted</p>
                <p className="text-xs text-brand-muted">
                  Thank you for supporting our local farmers!
                </p>
              </div>
            ) : (
              <>
                <p className="font-semibold text-brand-text mb-1">How was your order?</p>
                <p className="text-sm text-brand-muted mb-3">
                  Share your experience with {order.farmName}
                </p>
                <Button type="button" size="sm" onClick={() => setReviewOpen(true)}>
                  Write a Review
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Write Review Dialog */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Review {order.farmName}</DialogTitle>
            <DialogDescription>
              Help other buyers know about product freshness, packaging, and fulfillment.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitReview} className="space-y-4 pt-2">
            <div>
              <span className="block text-sm font-medium text-brand-text mb-2">Rating</span>
              <div className="flex gap-2" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    onClick={() => setRating(star)}
                    className="p-1 text-2xl transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green rounded"
                  >
                    <Star
                      aria-hidden="true"
                      className={`w-7 h-7 ${
                        star <= rating ? "fill-amber-400 text-amber-400" : "text-gray-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <Textarea
              label="Your Comments"
              placeholder="Tell others about the produce quality, timely pickup, or taste..."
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
              Are you sure you want to cancel this order? Any reserved inventory will be returned to the farmer.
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
              Submit a dispute or quality concern for order #{order.id.slice(0, 10).toUpperCase()}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReport} className="space-y-4 pt-2">
            <div>
              <label htmlFor="report-type" className="block text-sm font-medium text-brand-text mb-1.5">
                Issue Type
              </label>
              <select
                id="report-type"
                value={reportType}
                onChange={(e) => setReportType(e.target.value as typeof reportType)}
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
