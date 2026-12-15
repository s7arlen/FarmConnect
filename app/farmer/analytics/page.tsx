"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Package, ShoppingBag, IndianRupee, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { useAuthStore } from "@/store/authStore";
import { formatCurrency } from "@/lib/utils";
import type { Order } from "@/types/order";
import type { Product } from "@/types/product";

const TIME_FILTERS = ["7 Days", "30 Days", "3 Months", "1 Year"] as const;
type TimeFilter = (typeof TIME_FILTERS)[number];

const SALES_DATA_7D = [
  { day: "Mon", sales: 1200, orders: 3 },
  { day: "Tue", sales: 800, orders: 2 },
  { day: "Wed", sales: 2100, orders: 5 },
  { day: "Thu", sales: 1500, orders: 4 },
  { day: "Fri", sales: 3200, orders: 8 },
  { day: "Sat", sales: 2800, orders: 7 },
  { day: "Sun", sales: 1900, orders: 5 },
];

const SALES_DATA_30D = Array.from({ length: 30 }, (_, i) => ({
  day: `D${i + 1}`,
  sales: 950 + ((i * 370) % 2400),
  orders: 2 + ((i * 3) % 7),
}));

const SALES_DATA_3M = [
  { day: "W1", sales: 9200, orders: 19 },
  { day: "W2", sales: 10800, orders: 23 },
  { day: "W3", sales: 8600, orders: 18 },
  { day: "W4", sales: 12400, orders: 27 },
  { day: "W5", sales: 11200, orders: 24 },
  { day: "W6", sales: 14100, orders: 31 },
  { day: "W7", sales: 13500, orders: 29 },
  { day: "W8", sales: 15800, orders: 34 },
  { day: "W9", sales: 12900, orders: 26 },
  { day: "W10", sales: 16200, orders: 36 },
  { day: "W11", sales: 14900, orders: 32 },
  { day: "W12", sales: 17400, orders: 38 },
];

const SALES_DATA_1Y = [
  { day: "Jan", sales: 38200, orders: 84 },
  { day: "Feb", sales: 41500, orders: 91 },
  { day: "Mar", sales: 46800, orders: 103 },
  { day: "Apr", sales: 43200, orders: 95 },
  { day: "May", sales: 49100, orders: 112 },
  { day: "Jun", sales: 52400, orders: 119 },
  { day: "Jul", sales: 47900, orders: 106 },
  { day: "Aug", sales: 55300, orders: 124 },
  { day: "Sep", sales: 58900, orders: 131 },
  { day: "Oct", sales: 61200, orders: 138 },
  { day: "Nov", sales: 64500, orders: 145 },
  { day: "Dec", sales: 68100, orders: 154 },
];

const DEFAULT_TOP_PRODUCTS = [
  { name: "Fresh Tomatoes", sold: 142, unit: "kg", revenue: 4970 },
  { name: "Red Onions", sold: 98, unit: "kg", revenue: 2744 },
  { name: "Spinach", sold: 63, unit: "kg", revenue: 2835 },
  { name: "French Beans", sold: 45, unit: "kg", revenue: 2700 },
];

export default function FarmerAnalyticsPage() {
  const user = useAuthStore((s) => s.user);
  const [activeFilter, setActiveFilter] = useState<TimeFilter>("7 Days");
  const [liveProducts, setLiveProducts] = useState<Product[] | null>(null);
  const [liveOrders, setLiveOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadLiveMetrics() {
      try {
        let farmerId = user?.farmerId || "demo-farmer-1";
        const profRes = await fetch("/api/farmers/profile");
        if (profRes.ok) {
          const prof = await profRes.json();
          if (prof.farmer?.id) farmerId = prof.farmer.id;
        }
        const [prodRes, ordRes] = await Promise.all([
          fetch(`/api/products?farmerId=${encodeURIComponent(farmerId)}&limit=50`),
          fetch("/api/orders"),
        ]);
        if (cancelled) return;
        if (prodRes.ok) {
          const pData = await prodRes.json();
          if (Array.isArray(pData.products)) setLiveProducts(pData.products);
        }
        if (ordRes.ok) {
          const oData = await ordRes.json();
          if (Array.isArray(oData.orders)) setLiveOrders(oData.orders);
        }
      } catch {
        // Retain deterministic baseline series offline
      }
    }
    loadLiveMetrics();
    return () => {
      cancelled = true;
    };
  }, [user?.farmerId]);

  const chartData = useMemo(() => {
    if (liveOrders === null) {
      switch (activeFilter) {
        case "7 Days":
          return SALES_DATA_7D;
        case "30 Days":
          return SALES_DATA_30D;
        case "3 Months":
          return SALES_DATA_3M;
        case "1 Year":
          return SALES_DATA_1Y;
      }
    }

    const validOrders = liveOrders.filter(
      (o) => o.status !== "REJECTED" && o.status !== "CANCELLED"
    );
    const now = new Date();

    if (activeFilter === "7 Days") {
      const days: { key: string; day: string; sales: number; orders: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString("en-IN", { weekday: "short" });
        days.push({ key, day: label, sales: 0, orders: 0 });
      }
      for (const o of validOrders) {
        const key = new Date(o.createdAt).toISOString().slice(0, 10);
        const bucket = days.find((d) => d.key === key);
        if (bucket) {
          bucket.sales += Number(o.totalAmount || 0);
          bucket.orders += 1;
        }
      }
      return days.map(({ day, sales, orders }) => ({ day, sales, orders }));
    }

    if (activeFilter === "30 Days") {
      const days: { key: string; day: string; sales: number; orders: number }[] = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        days.push({
          key: d.toISOString().slice(0, 10),
          day: `${d.getDate()}/${d.getMonth() + 1}`,
          sales: 0,
          orders: 0,
        });
      }
      for (const o of validOrders) {
        const key = new Date(o.createdAt).toISOString().slice(0, 10);
        const bucket = days.find((d) => d.key === key);
        if (bucket) {
          bucket.sales += Number(o.totalAmount || 0);
          bucket.orders += 1;
        }
      }
      return days.map(({ day, sales, orders }) => ({ day, sales, orders }));
    }

    if (activeFilter === "3 Months") {
      const weeks = Array.from({ length: 12 }, (_, idx) => ({
        day: `W${idx + 1}`,
        sales: 0,
        orders: 0,
      }));
      const msWeek = 7 * 24 * 60 * 60 * 1000;
      for (const o of validOrders) {
        const diffWeeks = Math.floor((now.getTime() - new Date(o.createdAt).getTime()) / msWeek);
        if (diffWeeks >= 0 && diffWeeks < 12) {
          const idx = 11 - diffWeeks;
          weeks[idx].sales += Number(o.totalAmount || 0);
          weeks[idx].orders += 1;
        }
      }
      return weeks;
    }

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const yearBuckets = months.map((m) => ({ day: m, sales: 0, orders: 0 }));
    const cutoff = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    for (const o of validOrders) {
      const d = new Date(o.createdAt);
      if (d >= cutoff) {
        const mIdx = d.getMonth();
        yearBuckets[mIdx].sales += Number(o.totalAmount || 0);
        yearBuckets[mIdx].orders += 1;
      }
    }
    return yearBuckets;
  }, [activeFilter, liveOrders]);

  const topProducts = useMemo(() => {
    if (!liveOrders || liveOrders.length === 0) return DEFAULT_TOP_PRODUCTS;
    const agg: Record<string, { name: string; sold: number; unit: string; revenue: number }> = {};
    for (const o of liveOrders) {
      if (o.status === "REJECTED" || o.status === "CANCELLED") continue;
      for (const item of o.items || []) {
        const key = item.productName || item.productId;
        if (!agg[key]) {
          agg[key] = { name: item.productName || "Produce", sold: 0, unit: "units", revenue: 0 };
        }
        agg[key].sold += Number(item.quantity || 0);
        agg[key].revenue += Number(item.subtotal || 0);
      }
    }
    const sorted = Object.values(agg).sort((a, b) => b.revenue - a.revenue).slice(0, 4);
    return sorted.length > 0 ? sorted : DEFAULT_TOP_PRODUCTS;
  }, [liveOrders]);

  const totalSales = chartData.reduce((sum, d) => sum + d.sales, 0);
  const totalOrders = chartData.reduce((sum, d) => sum + d.orders, 0);
  const avgOrder = totalOrders > 0 ? totalSales / totalOrders : 0;
  const activeProductCount =
    liveProducts !== null
      ? liveProducts.filter((p) => p.status !== "UNAVAILABLE").length
      : 6;

  const stats = [
    {
      label: "Total Sales",
      value: formatCurrency(totalSales),
      icon: IndianRupee,
      change: "+12%",
      positive: true,
      color: "text-brand-green bg-brand-light",
    },
    {
      label: "Orders",
      value: totalOrders,
      icon: ShoppingBag,
      change: "+8%",
      positive: true,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Avg. Order Value",
      value: formatCurrency(avgOrder),
      icon: TrendingUp,
      change: "+4%",
      positive: true,
      color: "text-purple-600 bg-purple-50",
    },
    {
      label: "Products Active",
      value: activeProductCount,
      icon: Package,
      change: liveOrders ? "Live" : "+0%",
      positive: true,
      color: "text-amber-600 bg-amber-50",
    },
  ];

  const maxTopRevenue = Math.max(1, topProducts[0]?.revenue || 1);

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <div className="flex items-start justify-between mb-8 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">Analytics</h1>
          <p className="text-brand-muted text-sm">Track your farm performance</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {TIME_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={activeFilter === f}
              onClick={() => setActiveFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                activeFilter === f
                  ? "bg-brand-green text-white border-brand-green"
                  : "bg-white border-brand-border text-brand-muted hover:border-brand-green"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
            >
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className={`text-xs font-semibold ${stat.positive ? "text-brand-green" : "text-brand-error"}`}>
                      {stat.change}
                    </span>
                  </div>
                  <p className="text-xl font-bold text-brand-text">{stat.value}</p>
                  <p className="text-xs text-brand-muted mt-0.5">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Sales Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Sales Overview ({activeFilter})</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2F6B3F" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2F6B3F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E6DF" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#6B756E" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#6B756E" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), "Sales"]}
                  contentStyle={{ borderRadius: "8px", border: "1px solid #E1E6DF", fontSize: "12px" }}
                />
                <Area type="monotone" dataKey="sales" stroke="#2F6B3F" strokeWidth={2} fill="url(#salesGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Orders Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Orders Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData.slice(-14)} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E6DF" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#6B756E" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#6B756E" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #E1E6DF", fontSize: "12px" }} />
                <Bar dataKey="orders" fill="#2F6B3F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top Products */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand-green" />
            Top Products
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topProducts.map((product, i) => {
              const pct = Math.min(100, Math.round((product.revenue / maxTopRevenue) * 100));
              return (
                <div key={product.name} className="flex items-center gap-4">
                  <span className="text-xs font-bold text-brand-muted w-4">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-brand-text">{product.name}</p>
                      <div className="text-right">
                        <span className="text-sm font-bold text-brand-text">{formatCurrency(product.revenue)}</span>
                        <span className="text-xs text-brand-muted ml-2">
                          {product.sold} {product.unit} sold
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-brand-light rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-brand-green rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, delay: i * 0.1 }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
