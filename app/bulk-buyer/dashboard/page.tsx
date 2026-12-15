"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FileText, TrendingUp, ClipboardList, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/lib/useMounted";

export default function BulkBuyerDashboardPage() {
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const [reqCount, setReqCount] = useState<number>(0);
  const [orderCount, setOrderCount] = useState<number>(0);
  const [farmerCount, setFarmerCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [reqRes, ordRes, farmRes] = await Promise.all([
          fetch("/api/bulk-requests?limit=50"),
          fetch("/api/orders?limit=50"),
          fetch("/api/farmers?limit=50"),
        ]);
        if (!active) return;
        if (reqRes.ok) {
          const data = await reqRes.json();
          setReqCount(Array.isArray(data.requests) ? data.requests.length : 0);
        }
        if (ordRes.ok) {
          const data = await ordRes.json();
          const activeOrders = (data.orders || []).filter(
            (o: { status: string }) => !["COMPLETED", "CANCELLED", "REJECTED"].includes(o.status)
          );
          setOrderCount(activeOrders.length);
        }
        if (farmRes.ok) {
          const data = await farmRes.json();
          setFarmerCount(Array.isArray(data.farmers) ? data.farmers.length : 0);
        }
      } catch {
        // Ignore transient network errors
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const name = mounted && user?.name ? user.name.split(" ")[0] : "there";

  const stats = [
    {
      label: "Active Requirements",
      value: String(reqCount),
      icon: FileText,
      color: "text-blue-600 bg-blue-50",
      href: "/bulk-buyer/requirements",
    },
    {
      label: "Available Farms",
      value: String(farmerCount),
      icon: TrendingUp,
      color: "text-brand-green bg-brand-light",
      href: "/bulk-buyer/matches",
    },
    {
      label: "Active Orders",
      value: String(orderCount),
      icon: ClipboardList,
      color: "text-amber-600 bg-amber-50",
      href: "/bulk-buyer/orders",
    },
  ];

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold text-brand-text">Welcome, {name}</h1>
        <p className="text-brand-muted mt-1">Manage bulk procurement from local farms.</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
            >
              <Link href={stat.href} className="block">
                <Card className="hover:border-brand-green/50 transition-colors cursor-pointer">
                  <CardContent className="p-5 flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color}`}>
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-brand-text">{stat.value}</p>
                      <p className="text-xs text-brand-muted">{stat.label}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* CTA */}
      <Card className="bg-brand-dark text-white border-0">
        <CardContent className="p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-bold mb-1">Need fresh produce in bulk?</h2>
            <p className="text-white/80 text-sm">
              Post a requirement and let our matching system find the best farmers.
            </p>
          </div>
          <Link
            href="/bulk-buyer/requirements/create"
            className={buttonVariants({ className: "gap-2 bg-brand-green hover:bg-green-600" })}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Requirement
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
