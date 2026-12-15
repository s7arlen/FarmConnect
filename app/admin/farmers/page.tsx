"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle, MapPin, Search, Sprout } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StarRating from "@/components/shared/StarRating";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_FARMERS } from "@/data/demo";
import { cn, getInitials } from "@/lib/utils";

interface AdminFarmerItem {
  id: string;
  farmName: string;
  ownerName: string;
  address: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
}

export default function AdminFarmersPage() {
  const [farmers, setFarmers] = useState<AdminFarmerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadFarmers() {
      try {
        const res = await fetch("/api/farmers?limit=50");
        if (cancelled) return;

        if (res.ok) {
          const data = await res.json();
          const rows = Array.isArray(data.farmers) ? data.farmers : [];
          setFarmers(
            rows.map(
              (f: {
                id: string;
                farmName: string;
                ownerName?: string;
                user?: { name?: string };
                address?: string;
                verified?: boolean;
                rating?: number | string;
                reviewCount?: number;
              }) => ({
                id: f.id,
                farmName: f.farmName,
                ownerName: f.ownerName || f.user?.name || "Farm Owner",
                address: f.address || "Location not specified",
                verified: Boolean(f.verified),
                rating: Number(f.rating || 0),
                reviewCount: Number(f.reviewCount || 0),
              })
            )
          );
          return;
        }
      } catch {
        // Fallback below
      }

      if (!cancelled) {
        setFarmers(
          DEMO_FARMERS.map((f) => ({
            id: f.id,
            farmName: f.farmName,
            ownerName: f.ownerName || "Farm Owner",
            address: f.address,
            verified: f.verified,
            rating: Number(f.rating),
            reviewCount: f.reviewCount,
          }))
        );
      }
    }

    loadFarmers().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = farmers.filter(
    (f) =>
      !query ||
      f.farmName.toLowerCase().includes(query.toLowerCase()) ||
      f.ownerName.toLowerCase().includes(query.toLowerCase()) ||
      f.address.toLowerCase().includes(query.toLowerCase())
  );

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-text mb-1">Farmers</h1>
        <p className="text-brand-muted text-sm">{farmers.length} registered farms</p>
      </div>

      <div className="mb-5 max-w-md">
        <Input
          placeholder="Search farms by name or location..."
          aria-label="Search farms"
          leftIcon={<Search className="w-4 h-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Sprout className="w-8 h-8" />}
          title="No farmers found"
          description={query ? "Try adjusting your search query." : "No farms registered yet."}
          action={query ? { label: "Clear Search", onClick: () => setQuery("") } : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((farmer) => (
            <Card key={farmer.id}>
              <CardContent className="p-4 flex items-start gap-4 flex-wrap sm:flex-nowrap">
                <div className="w-12 h-12 rounded-xl bg-brand-light flex items-center justify-center text-brand-green font-bold text-lg flex-shrink-0">
                  {getInitials(farmer.farmName)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-brand-text">{farmer.farmName}</p>
                    {farmer.verified ? (
                      <Badge variant="verified" className="gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="warning">Unverified</Badge>
                    )}
                  </div>
                  <p className="text-sm text-brand-muted">{farmer.ownerName}</p>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <StarRating
                      rating={farmer.rating}
                      showValue
                      reviewCount={farmer.reviewCount}
                    />
                    <span className="text-xs text-brand-muted flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {farmer.address.split(",")[0]}
                    </span>
                  </div>
                </div>
                <Link
                  href="/admin/farmer-verification"
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }), "flex-shrink-0")}
                >
                  Manage
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
