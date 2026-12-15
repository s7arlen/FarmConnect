"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Users, UserCheck, Package, ShoppingBag, TrendingUp, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { DEMO_FARMERS, DEMO_PRODUCTS, DEMO_ORDERS } from "@/data/demo";
import {
  formatCurrency,
  getOrderStatusLabel,
  getOrderStatusColor,
  formatRelativeTime,
} from "@/lib/utils";
import type { Order } from "@/types/order";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const GROWTH_DATA = MONTHS.map((month, i) => ({
  month,
  users: 28 + i * 19 + ((i * 11) % 17),
  orders: 9 + i * 8 + ((i * 7) % 13),
  farmers: 3 + i * 2 + (i % 3),
}));

export default function AdminDashboardPage() {
  const [totalUsers, setTotalUsers] = useState(0);
  const [usersList, setUsersList] = useState<Array<{ createdAt?: string | Date }>>([]);
  const [farmersCount, setFarmersCount] = useState(DEMO_FARMERS.length);
  const [verifiedFarmersCount, setVerifiedFarmersCount] = useState(
    DEMO_FARMERS.filter((f) => f.verified).length
  );
  const [pendingVerifCount, setPendingVerifCount] = useState(
    DEMO_FARMERS.filter((f) => !f.verified).length
  );
  const [activeProductsCount, setActiveProductsCount] = useState(
    DEMO_PRODUCTS.filter((p) => p.status === "AVAILABLE").length
  );
  const [totalProductsCount, setTotalProductsCount] = useState(DEMO_PRODUCTS.length);
  const [orders, setOrders] = useState<Order[]>(DEMO_ORDERS as Order[]);

  useEffect(() => {
    let cancelled = false;

    async function loadSummary() {
      try {
        const [usersRes, farmersRes, productsRes, ordersRes] = await Promise.all([
          fetch("/api/admin/users?limit=50"),
          fetch("/api/farmers?limit=50"),
          fetch("/api/products?limit=50"),
          fetch("/api/orders"),
        ]);

        if (cancelled) return;

        if (usersRes.ok) {
          const uData = await usersRes.json();
          if (Array.isArray(uData.users)) {
            setUsersList(uData.users);
            setTotalUsers(uData.users.length);
          }
        }

        if (farmersRes.ok) {
          const fData = await farmersRes.json();
          if (Array.isArray(fData.farmers)) {
            const list = fData.farmers;
            setFarmersCount(list.length);
            setVerifiedFarmersCount(list.filter((f: { verified: boolean }) => f.verified).length);
            setPendingVerifCount(list.filter((f: { verified: boolean }) => !f.verified).length);
          }
        }

        if (productsRes.ok) {
          const pData = await productsRes.json();
          if (Array.isArray(pData.products)) {
            const list = pData.products;
            setTotalProductsCount(list.length);
            setActiveProductsCount(
              list.filter((p: { status: string }) => p.status === "AVAILABLE").length
            );
          }
        }

        if (ordersRes.ok) {
          const oData = await ordersRes.json();
          if (Array.isArray(oData.orders)) {
            setOrders(oData.orders);
          }
        }
      } catch {
        // Keep demo baseline counts when offline
      }
    }

    loadSummary();
    return () => {
      cancelled = true;
    };
  }, []);

  const gmv = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const chartSeries = MONTHS.map((month, idx) => {
    if (usersList.length === 0 && orders.length === 0) {
      return GROWTH_DATA[idx];
    }
    const monthUsers = usersList.filter((u) => {
      if (!u.createdAt) return false;
      return new Date(u.createdAt).getMonth() === idx;
    }).length;
    const monthOrders = orders.filter((o) => {
      if (!o.createdAt) return false;
      return new Date(o.createdAt).getMonth() === idx;
    }).length;
    return {
      month,
      users: monthUsers,
      orders: monthOrders,
    };
  });

  const stats = [
    {
      label: "Total Users",
      value: String(totalUsers),
      icon: Users,
      change: "Registered accounts",
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Verified Farmers",
      value: String(verifiedFarmersCount),
      icon: UserCheck,
      change: `${farmersCount} total farms`,
      color: "text-brand-green bg-brand-light",
    },
    {
      label: "Active Products",
      value: String(activeProductsCount),
      icon: Package,
      change: `${totalProductsCount} total listings`,
      color: "text-purple-600 bg-purple-50",
    },
    {
      label: "Total Orders",
      value: String(orders.length),
      icon: ShoppingBag,
      change: "Across platform",
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Platform GMV",
      value: formatCurrency(gmv),
      icon: TrendingUp,
      change: "Order volume",
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Pending Verification",
      value: String(pendingVerifCount),
      icon: AlertCircle,
      change: pendingVerifCount > 0 ? "Needs review" : "All caught up",
      color: "text-red-600 bg-red-50",
    },
  ];

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-brand-text">Admin Dashboard</h1>
        <p className="text-brand-muted text-sm mt-1">Platform overview and management</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-brand-text">{stat.value}</p>
                  <p className="text-sm font-medium text-brand-text mt-0.5">{stat.label}</p>
                  <p className="text-xs text-brand-muted mt-0.5">{stat.change}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">User Growth</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartSeries}>
                <defs>
                  <linearGradient id="usersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#163A24" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#163A24" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E6DF" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#6B756E" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#6B756E" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #E1E6DF", fontSize: "12px" }} />
                <Area type="monotone" dataKey="users" stroke="#163A24" strokeWidth={2} fill="url(#usersGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Monthly Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E6DF" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#6B756E" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#6B756E" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #E1E6DF", fontSize: "12px" }} />
                <Bar dataKey="orders" fill="#2F6B3F" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Orders</CardTitle>
          <Link href="/admin/orders" className="text-xs font-semibold text-brand-green hover:underline">
            View All Orders
          </Link>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-sm text-brand-muted py-4 text-center">No platform orders yet.</p>
          ) : (
            <div className="space-y-1">
              {orders.slice(0, 6).map((order) => (
                <Link
                  key={order.id}
                  href="/admin/orders"
                  className="flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-brand-cream/50 transition-colors border-b border-brand-border/50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium text-brand-text">
                      {order.farmName || "Farm Order"}
                    </p>
                    <p className="text-xs text-brand-muted">
                      {order.buyerName ? `${order.buyerName} · ` : ""}
                      {formatRelativeTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={getOrderStatusColor(order.status)} variant="secondary">
                      {getOrderStatusLabel(order.status)}
                    </Badge>
                    <span className="font-semibold text-brand-text text-sm">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
