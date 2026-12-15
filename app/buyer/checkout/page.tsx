"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  MapPin,
  Package,
  Calendar,
  FileText,
  ArrowLeft,
  CheckCircle,
  Banknote,
  QrCode,
  Smartphone,
  ShieldCheck,
  Copy,
  Leaf,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/store/cartStore";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/lib/useMounted";
import { formatCurrency } from "@/lib/utils";
import { buildUPIPaymentUrl, DEFAULT_UPI_ID } from "@/lib/upi";
import { toast } from "sonner";
import Link from "next/link";
import Image from "next/image";

const checkoutSchema = z
  .object({
    fulfillmentMethod: z.enum(["PICKUP", "LOCAL_DELIVERY"]),
    paymentMethod: z.enum(["COD", "UPI"]).default("COD"),
    paymentReference: z.string().max(100).optional(),
    preferredDate: z.string().optional(),
    address: z.string().max(300).optional(),
    notes: z.string().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.fulfillmentMethod === "LOCAL_DELIVERY" &&
      (!data.address || data.address.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a delivery address (at least 5 characters).",
        path: ["address"],
      });
    }
  });

type CheckoutFormData = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  const router = useRouter();
  const mounted = useMounted();
  const { items, getTotalAmount, clearFarmerItems } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [createdOrderIds, setCreatedOrderIds] = useState<string[]>([]);
  const [placedPaymentMethod, setPlacedPaymentMethod] = useState<"COD" | "UPI">("COD");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [farmerUpiMap, setFarmerUpiMap] = useState<Record<string, { upiId?: string; farmName?: string }>>({});

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { fulfillmentMethod: "PICKUP", paymentMethod: "COD" },
  });

  const method = watch("fulfillmentMethod");
  const paymentMethod = watch("paymentMethod");
  const activeItems = useMemo(() => (mounted ? items : []), [mounted, items]);
  const total = mounted ? getTotalAmount() : 0;

  // Pre-fill saved default delivery address from DB profile (falling back to localStorage)
  useEffect(() => {
    if (!mounted) return;
    try {
      const savedPrefs = localStorage.getItem("farmconnect-buyer-prefs");
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        if (typeof parsed.address === "string" && parsed.address.trim()) {
          setValue("address", parsed.address);
        }
      }
    } catch {
      // Ignore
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
        if (typeof data?.user?.defaultAddress === "string" && data.user.defaultAddress.trim()) {
          setValue("address", data.user.defaultAddress);
        }
      })
      .catch(() => {});
  }, [mounted, setValue]);

  useEffect(() => {
    if (mounted && items.length === 0 && !orderPlaced) {
      router.replace("/buyer/cart");
    }
  }, [mounted, items.length, orderPlaced, router]);

  useEffect(() => {
    if (!mounted || activeItems.length === 0) return;
    const uniqueFarmerIds = Array.from(new Set(activeItems.map((i) => i.product.farmerId)));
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
  }, [mounted, activeItems]);

  const primaryFarmerId = activeItems[0]?.product?.farmerId;
  const primaryFarmerMeta = primaryFarmerId ? farmerUpiMap[primaryFarmerId] : undefined;
  const upiId = primaryFarmerMeta?.upiId || DEFAULT_UPI_ID;
  const upiUrl = buildUPIPaymentUrl({
    upiId,
    payeeName: primaryFarmerMeta?.farmName || activeItems[0]?.product?.farmName || "FarmConnect Farmers",
    amount: total,
    transactionNote: `Order payment for ${activeItems.length} item(s)`,
  });

  const copyUpiId = () => {
    navigator.clipboard.writeText(upiId);
    toast.success("UPI ID copied to clipboard!");
  };

  async function onSubmit(data: CheckoutFormData) {
    if (activeItems.length === 0) return;
    setLoading(true);
    const createdIds: string[] = [];

    try {
      const farmerGroups: Record<string, typeof activeItems> = {};
      for (const item of activeItems) {
        const fid = item.product.farmerId;
        if (!farmerGroups[fid]) farmerGroups[fid] = [];
        farmerGroups[fid].push(item);
      }

      const combinedNotes = [
        data.fulfillmentMethod === "LOCAL_DELIVERY" && data.address?.trim()
          ? `Delivery Address: ${data.address.trim()}`
          : "",
        data.notes?.trim() || "",
      ]
        .filter(Boolean)
        .join("\n");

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
            fulfillmentMethod: data.fulfillmentMethod,
            paymentMethod: data.paymentMethod,
            paymentReference: data.paymentReference?.trim() || undefined,
            preferredDate: data.preferredDate || undefined,
            notes: combinedNotes || undefined,
            items: farmerItems.map((i) => ({
              productId: i.product.id,
              quantity: i.quantity,
            })),
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          toast.error(errData.error || "Unable to place order. Please review your cart.");
          if (createdIds.length > 0) {
            toast.info(
              `${createdIds.length} order(s) were placed before this error. Remaining items are still in your cart.`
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
            buyerId: user?.id || "",
            farmerId,
            totalAmount: farmerTotal,
            fulfillmentMethod: data.fulfillmentMethod,
            preferredDate: data.preferredDate,
            status: "REQUESTED",
            paymentMethod: data.paymentMethod,
            paymentStatus: "PENDING",
            paymentReference: data.paymentReference || null,
            notes: combinedNotes || undefined,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            buyerName: user?.name || "Buyer",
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
          localStorage.setItem(`order_${currentOrderId}`, JSON.stringify(cachedOrder));
          const recent = JSON.parse(localStorage.getItem("recent_orders") || "[]");
          localStorage.setItem(
            "recent_orders",
            JSON.stringify([
              cachedOrder,
              ...recent.filter((o: { id?: string }) => o.id !== currentOrderId),
            ])
          );
        } catch {
          // Ignore local cache failures
        }
      }

      setPlacedPaymentMethod(data.paymentMethod);
      setCreatedOrderIds(createdIds);
      setOrderPlaced(true);
      toast.success(
        createdIds.length > 1
          ? `${createdIds.length} farm orders requested!`
          : "Order request sent!"
      );
    } catch {
      toast.error("Network error while placing order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (orderPlaced) {
    return (
      <div className="p-4 md:p-8 max-w-lg mx-auto">
        <div className="text-center py-12">
          <div className="w-20 h-20 rounded-full bg-brand-light flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-brand-green" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-brand-text mb-2">
            Order{createdOrderIds.length > 1 ? "s" : ""} Requested!
          </h1>
          <p className="text-brand-muted mb-6">
            Your order request{createdOrderIds.length > 1 ? "s have" : " has"} been sent to the farmer{createdOrderIds.length > 1 ? "s" : ""}. You&apos;ll be notified once accepted.
          </p>

          <div className="bg-brand-light/50 border border-brand-green/20 rounded-xl p-4 mb-6 text-left">
            <div className="flex justify-between items-center text-sm mb-1.5">
              <span className="text-brand-muted">Payment Method:</span>
              <span className="font-semibold text-brand-text">
                {placedPaymentMethod === "UPI" ? "Direct UPI Transfer" : "Cash on Delivery / Pickup"}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-brand-muted">Platform Fee:</span>
              <span className="font-semibold text-brand-green">₹0 (100% Free)</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {createdOrderIds.map((id, idx) => (
              <Link
                key={id}
                href={`/buyer/orders/${id}`}
                className={buttonVariants({ className: "w-full" })}
              >
                {createdOrderIds.length > 1 ? `Track Order #${idx + 1}` : "Track Your Order"}
              </Link>
            ))}
            <Link
              href="/buyer/explore"
              className={buttonVariants({ variant: "outline", className: "w-full" })}
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <Link
        href="/buyer/cart"
        className="inline-flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-green mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Cart
      </Link>

      <h1 className="text-2xl font-bold text-brand-text mb-6">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
            {/* Fulfillment Method */}
            <Card>
              <CardContent className="p-5">
                <h2 className="font-semibold text-brand-text mb-4 flex items-center gap-2 text-base">
                  <Package className="w-4 h-4 text-brand-green" aria-hidden="true" />
                  Fulfillment Method
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "PICKUP", label: "Farm Pickup", desc: "Collect directly from farm" },
                    { value: "LOCAL_DELIVERY", label: "Local Delivery", desc: "Delivered to your address" },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex flex-col gap-1 p-3 rounded-xl border cursor-pointer transition-colors ${
                        method === opt.value
                          ? "border-brand-green bg-brand-light"
                          : "border-brand-border hover:border-brand-green/50"
                      }`}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        className="sr-only"
                        {...register("fulfillmentMethod")}
                        onChange={() =>
                          setValue("fulfillmentMethod", opt.value as "PICKUP" | "LOCAL_DELIVERY", {
                            shouldValidate: true,
                          })
                        }
                        checked={method === opt.value}
                      />
                      <span className="text-sm font-semibold text-brand-text">{opt.label}</span>
                      <span className="text-xs text-brand-muted">{opt.desc}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Preferred Date */}
            <Card>
              <CardContent className="p-5">
                <h2 className="font-semibold text-brand-text mb-4 flex items-center gap-2 text-base">
                  <Calendar className="w-4 h-4 text-brand-green" aria-hidden="true" />
                  Preferred Date
                </h2>
                <Input
                  type="date"
                  aria-label="Preferred pickup or delivery date"
                  min={mounted ? new Date().toISOString().split("T")[0] : undefined}
                  error={errors.preferredDate?.message}
                  {...register("preferredDate")}
                />
              </CardContent>
            </Card>

            {/* Delivery Address */}
            {method === "LOCAL_DELIVERY" && (
              <Card>
                <CardContent className="p-5">
                  <h2 className="font-semibold text-brand-text mb-4 flex items-center gap-2 text-base">
                    <MapPin className="w-4 h-4 text-brand-green" aria-hidden="true" />
                    Delivery Address *
                  </h2>
                  <Textarea
                    aria-label="Delivery address"
                    placeholder="Enter your complete delivery address and landmark"
                    rows={3}
                    error={errors.address?.message}
                    {...register("address")}
                  />
                </CardContent>
              </Card>
            )}

            {/* Payment Method */}
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
                  <h2 className="font-semibold text-brand-text flex items-center gap-2 text-base">
                    <Banknote className="w-4 h-4 text-brand-green" aria-hidden="true" />
                    Payment Method
                  </h2>
                  <Badge variant="outline" className="text-brand-green border-brand-green/30 text-xs">
                    0% Fee • Zero Extra Charges
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <label
                    className={`flex flex-col gap-1 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      paymentMethod === "COD"
                        ? "border-brand-green bg-brand-light"
                        : "border-brand-border hover:border-brand-green/50"
                    }`}
                  >
                    <input
                      type="radio"
                      value="COD"
                      className="sr-only"
                      {...register("paymentMethod")}
                      onChange={() => setValue("paymentMethod", "COD")}
                      checked={paymentMethod === "COD"}
                    />
                    <div className="flex items-center gap-2">
                      <Banknote className="w-4 h-4 text-brand-green" aria-hidden="true" />
                      <span className="text-sm font-semibold text-brand-text">Cash on Delivery</span>
                    </div>
                    <span className="text-xs text-brand-muted">Pay in cash upon pickup or delivery</span>
                  </label>

                  <label
                    className={`flex flex-col gap-1 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      paymentMethod === "UPI"
                        ? "border-brand-green bg-brand-light"
                        : "border-brand-border hover:border-brand-green/50"
                    }`}
                  >
                    <input
                      type="radio"
                      value="UPI"
                      className="sr-only"
                      {...register("paymentMethod")}
                      onChange={() => setValue("paymentMethod", "UPI")}
                      checked={paymentMethod === "UPI"}
                    />
                    <div className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-brand-green" aria-hidden="true" />
                      <span className="text-sm font-semibold text-brand-text">Pay via UPI QR</span>
                    </div>
                    <span className="text-xs text-brand-muted">GPay, PhonePe, Paytm, BHIM (Zero fee)</span>
                  </label>
                </div>

                {paymentMethod === "UPI" && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 flex-shrink-0">
                        <QRCodeSVG value={upiUrl} size={130} level="M" includeMargin={false} />
                      </div>
                      <div className="flex-1 space-y-2 text-center sm:text-left">
                        <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-emerald-600 font-medium">
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          Direct Transfer (0% Fee)
                        </div>
                        <p className="text-sm text-brand-text">
                          Scan with <strong>Google Pay</strong>, <strong>PhonePe</strong>, <strong>Paytm</strong>, or any UPI app.
                        </p>
                        <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-brand-muted">
                          <span>
                            UPI ID: <strong className="text-brand-text">{upiId}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={copyUpiId}
                            className="p-1 hover:text-brand-green rounded"
                            aria-label="Copy UPI ID"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="pt-1">
                          <a
                            href={upiUrl}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-brand-green hover:bg-brand-green/90 px-3 py-1.5 rounded-lg shadow-sm"
                          >
                            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                            Pay with UPI App
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200">
                      <Input
                        label="UPI Reference / UTR Number (Optional)"
                        placeholder="e.g. 12-digit UTR from payment receipt"
                        error={errors.paymentReference?.message}
                        {...register("paymentReference")}
                        className="text-xs"
                      />
                      <p className="text-[11px] text-brand-muted mt-1">
                        Enter your 12-digit transaction ID after paying to speed up order confirmation.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Notes */}
            <Card>
              <CardContent className="p-5">
                <h2 className="font-semibold text-brand-text mb-4 flex items-center gap-2 text-base">
                  <FileText className="w-4 h-4 text-brand-green" aria-hidden="true" />
                  Order Notes (Optional)
                </h2>
                <Textarea
                  aria-label="Order notes"
                  placeholder="Any special instructions for the farmer..."
                  rows={3}
                  error={errors.notes?.message}
                  {...register("notes")}
                />
              </CardContent>
            </Card>

            {maintenanceMode && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                Marketplace checkout is temporarily paused for maintenance. Please try placing your order again shortly.
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" loading={loading} disabled={maintenanceMode}>
              Send Order Request
            </Button>

            <p className="text-xs text-brand-muted text-center">
              No payment required now. This is an order request — the farmer will confirm.
            </p>
          </form>
        </div>

        {/* Summary */}
        <div>
          <Card className="sticky top-4">
            <CardContent className="p-5">
              <h2 className="font-semibold text-brand-text mb-4 text-base">Summary</h2>
              <div className="space-y-3 mb-4">
                {activeItems.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-brand-light flex-shrink-0 flex items-center justify-center">
                      {item.product.image ? (
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          width={40}
                          height={40}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Leaf className="w-4 h-4 text-brand-green" aria-hidden="true" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-brand-text truncate">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-brand-muted">
                        {item.quantity} {item.product.unit}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-brand-text flex-shrink-0">
                      {formatCurrency(item.product.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>
              <Separator className="my-3" />
              <div className="flex justify-between font-bold text-brand-text">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
