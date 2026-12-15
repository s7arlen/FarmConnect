"use client";

import React, { useEffect, useState } from "react";
import { ShoppingBag, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_ORDERS } from "@/data/demo";
import {
  formatCurrency,
  formatRelativeTime,
  getOrderStatusLabel,
  getOrderStatusColor,
} from "@/lib/utils";
import type { Order } from "@/types/order";

const ORDER_FILTERS = ["ALL", "PENDING", "ACTIVE", "COMPLETED"] as const;
type OrderFilter = (typeof ORDER_FILTERS)[number];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<OrderFilter>("ALL");

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      try {
        const res = await fetch("/api/orders");
        if (cancelled) return;

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.orders)) {
            setOrders(data.orders);
            return;
          }
        }
      } catch {
        // Fallback below
      }

      if (!cancelled) {
        setOrders(DEMO_ORDERS as Order[]);
      }
    }

    loadOrders().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = orders.filter((o) => {
    const matchesQuery =
      !query ||
      (o.farmName || "").toLowerCase().includes(query.toLowerCase()) ||
      (o.buyerName || "").toLowerCase().includes(query.toLowerCase()) ||
      o.id.toLowerCase().includes(query.toLowerCase());

    const matchesStatus =
      filter === "ALL" ||
      (filter === "PENDING" && o.status === "REQUESTED") ||
      (filter === "ACTIVE" && ["ACCEPTED", "PREPARING", "READY"].includes(o.status)) ||
      (filter === "COMPLETED" && ["COMPLETED", "REJECTED", "CANCELLED"].includes(o.status));

    return matchesQuery && matchesStatus;
  });

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">Orders</h1>
          <p className="text-brand-muted text-sm">{orders.length} platform orders</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {ORDER_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                filter === f
                  ? "bg-brand-green text-white border-brand-green"
                  : "bg-white border-brand-border text-brand-muted hover:border-brand-green"
              }`}
            >
              {f === "ALL" ? "All" : f === "PENDING" ? "Pending" : f === "ACTIVE" ? "In Progress" : "Closed"}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 max-w-md">
        <Input
          placeholder="Search by farm, buyer, or order ID..."
          aria-label="Search orders"
          leftIcon={<Search className="w-4 h-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-8 h-8" />}
          title="No orders match"
          description="Try adjusting your search or order status filter."
          action={
            query || filter !== "ALL"
              ? {
                  label: "Reset Filters",
                  onClick: () => {
                    setQuery("");
                    setFilter("ALL");
                  },
                }
              : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-brand-text text-sm">
                      {order.farmName || "Farm"}
                    </p>
                    <span className="text-xs text-brand-muted">
                      → {order.buyerName || "Buyer"}
                    </span>
                    <Badge className={getOrderStatusColor(order.status)} variant="secondary">
                      {getOrderStatusLabel(order.status)}
                    </Badge>
                  </div>
                  <p className="text-xs text-brand-muted mt-0.5">
                    #{order.id.slice(0, 10).toUpperCase()} · {formatRelativeTime(order.createdAt)}
                  </p>
                </div>
                <p className="font-bold text-brand-text text-sm flex-shrink-0">
                  {formatCurrency(order.totalAmount)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
