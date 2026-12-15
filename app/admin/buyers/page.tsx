"use client";

import React, { useEffect, useState } from "react";
import { Users, Search, Mail, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { formatCurrency, formatDate } from "@/lib/utils";

interface AdminBuyerItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: "BUYER" | "BULK_BUYER";
  ordersCount: number;
  totalSpent: string;
  status: string;
  joinedDate: Date | string;
}

const DEMO_BUYERS: AdminBuyerItem[] = [
  {
    id: "buyer-1",
    name: "Demo Buyer",
    email: "buyer@demo.com",
    phone: "+91 98765 43210",
    role: "BUYER",
    ordersCount: 4,
    totalSpent: "₹1,450",
    status: "ACTIVE",
    joinedDate: new Date("2024-01-15"),
  },
  {
    id: "buyer-2",
    name: "Grand Hotel & Resorts",
    email: "bulk@demo.com",
    phone: "+91 98888 12345",
    role: "BULK_BUYER",
    ordersCount: 12,
    totalSpent: "₹48,200",
    status: "ACTIVE",
    joinedDate: new Date("2024-02-05"),
  },
  {
    id: "buyer-3",
    name: "Spice Garden Restaurant",
    email: "spicegarden@demo.com",
    phone: "+91 97777 65432",
    role: "BULK_BUYER",
    ordersCount: 7,
    totalSpent: "₹26,800",
    status: "ACTIVE",
    joinedDate: new Date("2024-03-12"),
  },
  {
    id: "buyer-4",
    name: "Anita Rao",
    email: "anita.rao@example.com",
    phone: "+91 99999 00000",
    role: "BUYER",
    ordersCount: 2,
    totalSpent: "₹650",
    status: "ACTIVE",
    joinedDate: new Date("2024-04-01"),
  },
];

export default function AdminBuyersPage() {
  const [buyers, setBuyers] = useState<AdminBuyerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "BUYER" | "BULK_BUYER">("ALL");

  useEffect(() => {
    let cancelled = false;

    async function loadBuyers() {
      try {
        const [usersRes, ordersRes] = await Promise.all([
          fetch("/api/admin/users?limit=50"),
          fetch("/api/orders"),
        ]);
        if (cancelled) return;

        if (usersRes.ok) {
          const uData = await usersRes.json();
          const allUsers = Array.isArray(uData.users) ? uData.users : [];
          const oData = ordersRes.ok ? await ordersRes.json() : { orders: [] };
          const allOrders = Array.isArray(oData.orders) ? oData.orders : [];

          const mapped: AdminBuyerItem[] = allUsers
            .filter((u: { role: string }) => u.role === "BUYER" || u.role === "BULK_BUYER")
            .map(
              (u: {
                id: string;
                name: string;
                email: string;
                phone?: string | null;
                role: "BUYER" | "BULK_BUYER";
                status: string;
                createdAt: string | Date;
              }) => {
                const userOrders = allOrders.filter(
                  (o: { buyerId?: string }) => o.buyerId === u.id
                );
                const total = userOrders.reduce(
                  (sum: number, o: { totalAmount: number | string }) =>
                    sum + Number(o.totalAmount || 0),
                  0
                );
                return {
                  id: u.id,
                  name: u.name,
                  email: u.email,
                  phone: u.phone,
                  role: u.role,
                  ordersCount: userOrders.length,
                  totalSpent: formatCurrency(total),
                  status: u.status,
                  joinedDate: u.createdAt,
                };
              }
            );

          setBuyers(mapped);
          return;
        }
      } catch {
        // Fallback below
      }

      if (!cancelled) {
        setBuyers(DEMO_BUYERS);
      }
    }

    loadBuyers().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = buyers.filter((b) => {
    const matchesQuery =
      b.name.toLowerCase().includes(query.toLowerCase()) ||
      b.email.toLowerCase().includes(query.toLowerCase());
    const matchesRole = roleFilter === "ALL" || b.role === roleFilter;
    return matchesQuery && matchesRole;
  });

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">Buyer Management</h1>
          <p className="text-brand-muted text-sm">
            Overview of regular consumers and institutional bulk buyers
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "BUYER", "BULK_BUYER"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={roleFilter === r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                roleFilter === r
                  ? "bg-brand-green text-white border-brand-green"
                  : "bg-white border-brand-border text-brand-muted hover:border-brand-green"
              }`}
            >
              {r === "ALL" ? "All Buyers" : r === "BULK_BUYER" ? "Bulk Buyers" : "Retail Buyers"}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6 max-w-md">
        <Input
          placeholder="Search buyers by name or email..."
          aria-label="Search buyers"
          leftIcon={<Search className="w-4 h-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-8 h-8" />}
          title="No buyers found"
          description="Try clearing your search or buyer role filter."
          action={
            query || roleFilter !== "ALL"
              ? {
                  label: "Reset Filters",
                  onClick: () => {
                    setQuery("");
                    setRoleFilter("ALL");
                  },
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((b) => (
            <Card key={b.id} className="hover:border-brand-green/50 transition-colors shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-brand-text text-base truncate">{b.name}</h3>
                    <div className="flex items-center gap-3 text-xs text-brand-muted mt-1 flex-wrap">
                      <span className="flex items-center gap-1 min-w-0 truncate">
                        <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{b.email}</span>
                      </span>
                      {b.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                          {b.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <Badge
                    variant={b.role === "BULK_BUYER" ? "default" : "secondary"}
                    className="flex-shrink-0"
                  >
                    {b.role === "BULK_BUYER" ? "Bulk Institutional" : "Consumer"}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-brand-light/50 p-2.5 rounded-lg text-xs mt-4">
                  <div>
                    <span className="text-brand-muted block">Orders:</span>
                    <span className="font-semibold text-brand-text">{b.ordersCount}</span>
                  </div>
                  <div>
                    <span className="text-brand-muted block">Total Spent:</span>
                    <span className="font-semibold text-brand-green">{b.totalSpent}</span>
                  </div>
                  <div>
                    <span className="text-brand-muted block">Joined:</span>
                    <span className="font-semibold text-brand-text">{formatDate(b.joinedDate)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
