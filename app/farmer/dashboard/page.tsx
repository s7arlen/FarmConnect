"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Package,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import FarmHeroCard from "@/components/farmer/FarmHeroCard";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { useAuthStore } from "@/store/authStore";
import { DEMO_PRODUCTS, DEMO_ORDERS, DEMO_FARMERS } from "@/data/demo";
import {
  cn,
  formatCurrency,
  getOrderStatusLabel,
  getOrderStatusColor,
  formatRelativeTime,
} from "@/lib/utils";
import type { Product } from "@/types/product";
import type { Order } from "@/types/order";

interface DashboardFarmer {
  id: string;
  ownerName?: string;
  farmName: string;
  address: string;
  verified: boolean;
  profileImage?: string;
  coverImage?: string;
}

export default function FarmerDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [farmerInfo, setFarmerInfo] = useState<DashboardFarmer | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [brokenImgIds, setBrokenImgIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      const fallbackId = user?.farmerId || "demo-farmer-1";
      const demoFarmer = DEMO_FARMERS.find((f) => f.id === fallbackId) || DEMO_FARMERS[0];

      try {
        const profileRes = await fetch("/api/farmers/profile");
        let resolvedFarmer: DashboardFarmer = {
          ...demoFarmer,
          ownerName: user?.name || demoFarmer.ownerName,
        };
        let activeFarmerId = fallbackId;

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData.farmer) {
            resolvedFarmer = {
              id: profileData.farmer.id,
              ownerName: profileData.farmer.user?.name || user?.name || demoFarmer.ownerName,
              farmName: profileData.farmer.farmName,
              address: profileData.farmer.address || demoFarmer.address,
              verified: Boolean(profileData.farmer.verified),
              profileImage: profileData.farmer.profileImage || user?.avatar || undefined,
              coverImage: profileData.farmer.coverImage || demoFarmer.coverImage,
            };
            activeFarmerId = profileData.farmer.id;
          }
        }

        const [prodRes, ordRes] = await Promise.all([
          fetch(`/api/products?farmerId=${encodeURIComponent(activeFarmerId)}&limit=50`),
          fetch("/api/orders"),
        ]);

        if (cancelled) return;

        setFarmerInfo(resolvedFarmer);

        if (prodRes.ok) {
          const prodData = await prodRes.json();
          if (Array.isArray(prodData.products)) {
            setProducts(prodData.products);
          }
        } else if (activeFarmerId === "demo-farmer-1") {
          setProducts(DEMO_PRODUCTS.filter((p) => p.farmerId === activeFarmerId));
        }

        if (ordRes.ok) {
          const ordData = await ordRes.json();
          if (Array.isArray(ordData.orders)) {
            setOrders(ordData.orders);
          }
        } else if (activeFarmerId === "demo-farmer-1") {
          setOrders(DEMO_ORDERS.filter((o) => o.farmerId === activeFarmerId));
        }
      } catch {
        if (cancelled) return;
        setFarmerInfo({
          ...demoFarmer,
          ownerName: user?.name || demoFarmer.ownerName,
        });
        setProducts(DEMO_PRODUCTS.filter((p) => p.farmerId === fallbackId));
        setOrders(DEMO_ORDERS.filter((o) => o.farmerId === fallbackId));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [user?.farmerId, user?.name, user?.avatar]);

  if (loading || !farmerInfo) {
    return <PageLoader />;
  }

  const pendingOrders = orders.filter(
    (o) => o.status === "REQUESTED" || o.status === "ACCEPTED" || o.status === "PREPARING"
  );
  const completedOrders = orders.filter((o) => o.status === "COMPLETED");
  const totalSales = completedOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const totalStockUnits = products.reduce((sum, p) => sum + Number(p.quantity || 0), 0);

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      {/* Farm Hero Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <FarmHeroCard
          farmerName={user?.name || farmerInfo.ownerName || "Farm Owner"}
          farmName={farmerInfo.farmName}
          location={farmerInfo.address || "Dakshina Kannada"}
          verified={farmerInfo.verified}
          avatarUrl={farmerInfo.profileImage}
          coverImageUrl={farmerInfo.coverImage}
          activeProductsCount={products.length}
          totalStockUnits={totalStockUnits}
          pendingOrdersCount={pendingOrders.length}
          completedOrdersCount={completedOrders.length}
          totalRevenue={totalSales}
        />
      </motion.div>

      {/* Main Dashboard Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders Section */}
        <section className="bg-white rounded-2xl border border-brand-border p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-base font-extrabold text-brand-dark">Active & Recent Orders</h2>
              <p className="text-xs text-brand-muted">Incoming buyer purchase requests</p>
            </div>
            <Link
              href="/farmer/orders"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "gap-1 text-brand-green font-semibold text-xs h-8"
              )}
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="py-8 text-center text-brand-muted text-xs bg-brand-cream/40 rounded-xl">
              No orders received yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {orders.slice(0, 4).map((order) => (
                <Link key={order.id} href={`/farmer/orders/${order.id}`} className="block">
                  <div className="p-3 rounded-xl border border-brand-border/70 hover:border-brand-green/40 hover:bg-brand-cream/30 transition-all flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-brand-dark truncate">
                        {order.buyerName || "Buyer"}
                      </p>
                      <p className="text-xs text-brand-muted mt-0.5">
                        {order.items?.length || 0} items • {formatRelativeTime(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 text-right">
                      <div>
                        <p className="font-extrabold text-sm text-brand-dark">
                          {formatCurrency(order.totalAmount)}
                        </p>
                        <Badge
                          className={`${getOrderStatusColor(order.status)} text-[10px] py-0 px-2`}
                          variant="secondary"
                        >
                          {getOrderStatusLabel(order.status)}
                        </Badge>
                      </div>
                      <ChevronRight className="w-4 h-4 text-brand-muted" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Live Produce & Quick Stock Section */}
        <section className="bg-white rounded-2xl border border-brand-border p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-base font-extrabold text-brand-dark">Farm Harvest Stock</h2>
              <p className="text-xs text-brand-muted">Quick inventory overview</p>
            </div>
            <Link
              href="/farmer/stock"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "gap-1 text-brand-green font-semibold text-xs h-8"
              )}
            >
              Manage Stock <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="py-8 text-center text-brand-muted text-xs bg-brand-cream/40 rounded-xl">
              No produce listed.{" "}
              <Link href="/farmer/products/add" className="text-brand-green font-bold underline ml-1">
                Add your first crop
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {products.slice(0, 4).map((product) => {
                const isOut = product.quantity === 0;
                const isLow = product.quantity > 0 && product.quantity < 30;
                const hasImage = Boolean(product.image && !brokenImgIds[product.id]);

                return (
                  <Link
                    key={product.id}
                    href={`/farmer/products/${product.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-brand-border/70 hover:border-brand-green/40 hover:bg-brand-cream/30 transition-all bg-white"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-brand-cream border border-brand-border overflow-hidden flex-shrink-0 flex items-center justify-center">
                        {hasImage ? (
                          <Image
                            src={product.image!}
                            alt={product.name}
                            width={40}
                            height={40}
                            className="w-full h-full object-cover"
                            onError={() =>
                              setBrokenImgIds((prev) => ({ ...prev, [product.id]: true }))
                            }
                          />
                        ) : (
                          <Package className="w-5 h-5 text-brand-muted" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-brand-dark truncate">{product.name}</p>
                        <p className="text-xs text-brand-muted mt-0.5 capitalize">
                          {formatCurrency(product.price)}/{product.unit} • {product.category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 text-right">
                      <div>
                        <span className="font-bold text-sm text-brand-dark tabular-nums">
                          {product.quantity}
                        </span>
                        <span className="text-[10px] text-brand-muted ml-0.5">{product.unit}</span>
                      </div>
                      <Badge
                        variant="secondary"
                        className={
                          isOut
                            ? "bg-red-50 text-brand-error text-[10px]"
                            : isLow
                            ? "bg-amber-50 text-amber-700 text-[10px]"
                            : "bg-brand-light text-brand-green text-[10px]"
                        }
                      >
                        {isOut ? "Out" : isLow ? "Low" : "Ready"}
                      </Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
