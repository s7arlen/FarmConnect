"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, Package, Calendar, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import {
  formatCurrency,
  formatDate,
  getOrderStatusLabel,
  getOrderStatusColor,
} from "@/lib/utils";
import type { Order } from "@/types/order";

export default function BulkOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadOrders() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/orders?limit=50");
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Unable to load bulk orders.");
        return;
      }
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setError("Network error while loading orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">Bulk Orders</h1>
          <p className="text-brand-muted text-sm">
            Track wholesale shipments and fulfillment status
          </p>
        </div>
        <Link
          href="/bulk-buyer/requirements/create"
          className={buttonVariants({ size: "sm", className: "gap-2" })}
        >
          New Requirement
        </Link>
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState description={error} onRetry={loadOrders} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-8 h-8" />}
          title="No bulk orders yet"
          description="Orders placed from your account will appear here."
          action={{ label: "Create Requirement", href: "/bulk-buyer/requirements/create" }}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const firstItemName = ord.items?.[0]?.productName || ord.farmName || "Wholesale Order";
            return (
              <Card key={ord.id} className="hover:border-brand-green/50 transition-colors shadow-sm">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h2 className="font-bold text-brand-text text-base">{firstItemName}</h2>
                        <Badge className={getOrderStatusColor(ord.status)}>
                          {getOrderStatusLabel(ord.status)}
                        </Badge>
                      </div>

                      <p className="text-sm font-medium text-brand-text/80">
                        Supplied by: <span className="text-brand-green">{ord.farmName || "Local Farm"}</span>
                      </p>

                      <div className="flex items-center gap-4 text-xs text-brand-muted pt-1 flex-wrap">
                        <span className="flex items-center gap-1 font-semibold text-brand-text">
                          <Package className="w-3.5 h-3.5 text-brand-green" aria-hidden="true" />
                          {ord.items?.length || 0} item(s)
                        </span>
                        <span>Total: {formatCurrency(Number(ord.totalAmount))}</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          Placed: {formatDate(ord.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href={`/buyer/orders/${ord.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5" })}
                      >
                        View Details
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
