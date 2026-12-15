"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { useAuthStore } from "@/store/authStore";
import { DEMO_ORDERS } from "@/data/demo";
import {
  formatCurrency,
  formatRelativeTime,
  getOrderStatusLabel,
  getOrderStatusColor,
} from "@/lib/utils";
import { toast } from "sonner";
import type { Order } from "@/types/order";

const TABS = ["All", "Pending", "Active", "Completed"] as const;

export default function FarmerOrdersPage() {
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("All");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fallbackId = user?.farmerId || "demo-farmer-1";

    async function loadOrders() {
      try {
        const res = await fetch("/api/orders");
        if (cancelled) return;

        if (res.ok) {
          const data = await res.json();
          setOrders(Array.isArray(data.orders) ? data.orders : []);
        } else {
          toast.error("Failed to load orders");
        }
      } catch {
        if (cancelled) return;
        if (fallbackId === "demo-farmer-1") {
          setOrders(DEMO_ORDERS.filter((o) => o.farmerId === fallbackId));
        } else {
          toast.error("Network error while loading orders");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, [user?.farmerId]);

  const filtered = orders.filter((order) => {
    if (activeTab === "All") return true;
    if (activeTab === "Pending") return order.status === "REQUESTED";
    if (activeTab === "Active") return ["ACCEPTED", "PREPARING", "READY"].includes(order.status);
    if (activeTab === "Completed") return ["COMPLETED", "REJECTED", "CANCELLED"].includes(order.status);
    return true;
  });

  const requestedCount = orders.filter((o) => o.status === "REQUESTED").length;

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-brand-text mb-6">Orders</h1>

      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              activeTab === tab
                ? "bg-brand-green text-white border-brand-green"
                : "bg-white border-brand-border text-brand-muted hover:border-brand-green"
            }`}
          >
            {tab}
            {tab === "Pending" && requestedCount > 0 && (
              <span className="ml-1.5 w-4 h-4 inline-flex items-center justify-center rounded-full bg-amber-500 text-white text-[9px] font-bold">
                {requestedCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-8 h-8" />}
          title="No orders here"
          description="Orders from buyers will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <Link key={order.id} href={`/farmer/orders/${order.id}`} className="block">
              <Card className="hover:border-brand-green/50 transition-colors">
                <CardContent className="p-4 flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-semibold text-brand-text">{order.buyerName || "Buyer"}</p>
                      <Badge className={getOrderStatusColor(order.status)} variant="secondary">
                        {getOrderStatusLabel(order.status)}
                      </Badge>
                      <Badge variant="outline" className="text-xs text-brand-muted">
                        {order.paymentMethod === "UPI" ? "UPI" : "COD"}
                      </Badge>
                    </div>
                    <p className="text-xs text-brand-muted">
                      {order.items?.length || 0} item(s) · {formatRelativeTime(order.createdAt)}
                    </p>
                    {order.items && order.items.length > 0 && (
                      <p className="text-xs text-brand-muted mt-0.5 truncate">
                        {order.items.map((i) => i.productName).join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex items-center gap-2 flex-shrink-0">
                    <p className="font-bold text-brand-text">{formatCurrency(order.totalAmount)}</p>
                    <ArrowRight className="w-4 h-4 text-brand-muted" />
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
