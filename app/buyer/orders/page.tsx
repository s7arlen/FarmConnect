"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import {
  formatCurrency,
  formatRelativeTime,
  getOrderStatusColor,
} from "@/lib/utils";
import { useTranslation, translateOrderStatus } from "@/store/languageStore";
import type { Order } from "@/types/order";

const STATUS_TABS = [
  { id: "All", labelKey: "allTab" as const },
  { id: "Active", labelKey: "activeTab" as const },
  { id: "Completed", labelKey: "completedTab" as const },
  { id: "Cancelled", labelKey: "cancelledTab" as const },
];

export default function OrdersPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("All");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadOrders(showSpinner = true) {
    if (showSpinner) setLoading(true);
    setError(null);

    let localOrders: Order[] = [];
    try {
      const recent = localStorage.getItem("recent_orders");
      if (recent) localOrders = JSON.parse(recent);
    } catch {
      // Ignore invalid localStorage
    }

    try {
      const res = await fetch("/api/orders?limit=50");
      if (!res.ok) {
        if (localOrders.length > 0) {
          setOrders(localOrders);
          return;
        }
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Unable to load your orders.");
        return;
      }

      const data = await res.json();
      const remote: Order[] = Array.isArray(data?.orders) ? data.orders : [];
      const map = new Map<string, Order>();
      // Prefer authoritative remote order state over stale local cache
      remote.forEach((o) => {
        if (o?.id) map.set(o.id, o);
      });
      localOrders.forEach((o) => {
        if (o?.id && !map.has(o.id) && o.id.startsWith("demo-order-")) {
          map.set(o.id, o);
        }
      });
      setOrders(Array.from(map.values()));
    } catch {
      if (localOrders.length > 0) {
        setOrders(localOrders);
      } else {
        setError("Network error while loading orders.");
      }
    } finally {
      if (showSpinner) setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders(true);
  }, []);

  useEffect(() => {
    const hasActive = orders.some((o) =>
      ["REQUESTED", "ACCEPTED", "PREPARING", "READY"].includes(o.status)
    );
    if (!hasActive) return;

    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void loadOrders(false);
      }
    }, 12000);
    return () => clearInterval(timer);
  }, [orders]);

  const filtered = orders.filter((order) => {
    if (activeTab === "All") return true;
    if (activeTab === "Active")
      return ["REQUESTED", "ACCEPTED", "PREPARING", "READY"].includes(order.status);
    if (activeTab === "Completed") return order.status === "COMPLETED";
    if (activeTab === "Cancelled")
      return order.status === "CANCELLED" || order.status === "REJECTED";
    return true;
  });

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-brand-text mb-6">{t("myOrders")}</h1>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              activeTab === tab.id
                ? "bg-brand-green text-white border-brand-green"
                : "bg-white border-brand-border text-brand-muted hover:border-brand-green"
            }`}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState description={error} onRetry={() => loadOrders(true)} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-8 h-8" />}
          title={t("noOrdersYet")}
          description={t("ordersAppearHere")}
          action={{ label: t("exploreProduce"), href: "/buyer/explore" }}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <Link key={order.id} href={`/buyer/orders/${order.id}`} className="block">
              <Card className="hover:border-brand-green/50 transition-colors cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <p className="font-semibold text-brand-text">
                          {order.farmName || t("localFarm")}
                        </p>
                        <Badge className={getOrderStatusColor(order.status)} variant="secondary">
                          {translateOrderStatus(order.status, t)}
                        </Badge>
                        <Badge variant="outline" className="text-xs text-brand-muted">
                          {order.paymentMethod === "UPI" ? "UPI (0% fee)" : "Cash on Delivery"}
                        </Badge>
                      </div>
                      <p className="text-sm text-brand-muted">
                        {order.items?.length || 0} item(s) · {formatRelativeTime(order.createdAt)}
                      </p>
                      {order.items && order.items.length > 0 && (
                        <p className="text-xs text-brand-muted mt-1 truncate">
                          {order.items.map((i) => i.productName).filter(Boolean).join(", ")}
                        </p>
                      )}
                      {order.status === "REQUESTED" && (
                        <p className="text-xs font-medium text-amber-700 mt-1">
                          Waiting for farmer approval before confirmation
                        </p>
                      )}
                      {order.status === "ACCEPTED" && (
                        <p className="text-xs font-medium text-emerald-700 mt-1">
                          Confirmed by farm — harvest packing starting soon
                        </p>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0 flex items-center gap-2">
                      <p className="font-bold text-brand-text">
                        {formatCurrency(Number(order.totalAmount))}
                      </p>
                      <ArrowRight className="w-4 h-4 text-brand-muted" aria-hidden="true" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
