"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { TrendingUp, MapPin, ArrowRight, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import StarRating from "@/components/shared/StarRating";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_FARMERS, DEMO_PRODUCTS } from "@/data/demo";
import { computeMatchScore } from "@/lib/matching";
import { calculateDistance } from "@/lib/utils";
import { useLocationStore } from "@/store/locationStore";
import { toast } from "sonner";
import type { BulkRequest } from "@/types/bulkRequest";
import type { Farmer } from "@/types/farmer";
import type { Product } from "@/types/product";

export default function BulkMatchesPage() {
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const [activeTab, setActiveTab] = useState<"all" | "high">("all");
  const [farmers, setFarmers] = useState<Farmer[]>(DEMO_FARMERS);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [activeReq, setActiveReq] = useState<BulkRequest | null>(null);
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [reqRes, farmRes, prodRes] = await Promise.all([
          fetch("/api/bulk-requests?limit=10"),
          fetch("/api/farmers?limit=50"),
          fetch("/api/products?limit=50"),
        ]);
        if (!active) return;
        if (reqRes.ok) {
          const data = await reqRes.json();
          const first = Array.isArray(data.requests) ? data.requests[0] : null;
          if (first) {
            setActiveReq({
              ...first,
              maxPrice: Number(first.maxPrice),
              requiredDate: new Date(first.requiredDate),
              createdAt: new Date(first.createdAt),
              updatedAt: new Date(first.updatedAt || first.createdAt),
            });
          }
        }
        if (farmRes.ok) {
          const data = await farmRes.json();
          if (Array.isArray(data.farmers) && data.farmers.length > 0) {
            setFarmers(data.farmers);
          }
        }
        if (prodRes.ok) {
          const data = await prodRes.json();
          if (Array.isArray(data.products) && data.products.length > 0) {
            setProducts(
              data.products.map((p: Product) => ({ ...p, price: Number(p.price) }))
            );
          }
        }
      } catch {
        // Keep demo baseline on transient errors
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const targetReq: BulkRequest = activeReq || {
    id: "default-match",
    buyerId: "bulk-buyer",
    productName: "Fresh Produce",
    quantity: 100,
    unit: "kg",
    maxPrice: 50,
    requiredDate: new Date(),
    status: "OPEN",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const allMatches = farmers
    .map((farmer) => {
      const farmerProds = products.filter((p) => p.farmerId === farmer.id);
      const distanceKm =
        typeof farmer.latitude === "number" && typeof farmer.longitude === "number"
          ? calculateDistance(
              selectedLocation.latitude,
              selectedLocation.longitude,
              farmer.latitude,
              farmer.longitude
            )
          : undefined;
      const result = computeMatchScore(
        targetReq,
        { ...farmer, distanceKm } as Parameters<typeof computeMatchScore>[1],
        farmerProds
      );
      return { farmer, result };
    })
    .sort((a, b) => b.result.matchScore - a.result.matchScore);

  const matches = allMatches.filter(
    (m) => activeTab === "all" || m.result.matchScore >= 70
  );

  async function handleOrderRequest(farmer: Farmer) {
    if (activeReq?.id) {
      try {
        const res = await fetch(`/api/bulk-requests/${encodeURIComponent(activeReq.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "REQUEST_QUOTE", farmerId: farmer.id }),
        });
        if (!res.ok) {
          toast.error("Unable to send procurement request.");
          return;
        }
      } catch {
        toast.error("Network error sending procurement request.");
        return;
      }
    }
    setRequestedIds((prev) => [...prev, farmer.id]);
    toast.success(`Procurement quote request sent to ${farmer.farmName}!`);
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">Farmer Matches</h1>
          <p className="text-brand-muted text-sm">
            {activeReq
              ? `Ranked against "${activeReq.productName}" (${activeReq.quantity} ${activeReq.unit})`
              : "Top ranked farms compatible with bulk procurement"}
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeTab === "all" ? "default" : "outline"}
            onClick={() => setActiveTab("all")}
          >
            All Matches ({allMatches.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === "high" ? "default" : "outline"}
            onClick={() => setActiveTab("high")}
          >
            High Compatibility (&ge;70%)
          </Button>
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="w-8 h-8" />}
          title="No matches found"
          description="Adjust your requirement criteria to broaden matching."
          action={{ label: "Create Requirement", href: "/bulk-buyer/requirements/create" }}
        />
      ) : (
        <div className="space-y-4">
          {matches.map(({ farmer, result }) => {
            const score = result.matchScore;
            const scoreColor =
              score >= 80
                ? "text-green-600 bg-green-50 border-green-200"
                : score >= 60
                ? "text-amber-600 bg-amber-50 border-amber-200"
                : "text-gray-600 bg-gray-50 border-gray-200";
            const requested = requestedIds.includes(farmer.id);

            return (
              <Card key={farmer.id} className="hover:border-brand-green/50 transition-all shadow-sm">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <h2 className="font-bold text-brand-text text-lg">{farmer.farmName}</h2>
                        {farmer.verified && (
                          <Badge variant="verified" className="gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            Verified Farm
                          </Badge>
                        )}
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${scoreColor}`}>
                          {score}% Match Score
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-brand-muted mb-3 flex-wrap">
                        <StarRating rating={Number(farmer.rating)} showValue reviewCount={farmer.reviewCount} />
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-brand-muted" aria-hidden="true" />
                          {farmer.address}
                        </span>
                      </div>

                      {farmer.description && (
                        <p className="text-sm text-brand-muted mb-4 line-clamp-2">
                          {farmer.description}
                        </p>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-brand-light/60 p-3 rounded-lg text-xs">
                        <div>
                          <span className="text-brand-muted block">Product Fit:</span>
                          <span className="font-semibold text-brand-text">
                            {result.breakdown.productCompatibility}%
                          </span>
                        </div>
                        <div>
                          <span className="text-brand-muted block">Quantity Fit:</span>
                          <span className="font-semibold text-brand-text">
                            {result.breakdown.quantityCompatibility}%
                          </span>
                        </div>
                        <div>
                          <span className="text-brand-muted block">Distance:</span>
                          <span className="font-semibold text-brand-text">
                            {result.breakdown.distance}%
                          </span>
                        </div>
                        <div>
                          <span className="text-brand-muted block">Price Fit:</span>
                          <span className="font-semibold text-brand-text">
                            {result.breakdown.price}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 w-full sm:w-auto flex-shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        disabled={requested}
                        onClick={() => handleOrderRequest(farmer)}
                        className="gap-2"
                      >
                        {requested ? "Request Noted" : "Request Order"}
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Button>
                      <Link
                        href={`/buyer/farmers/${farmer.id}`}
                        className={buttonVariants({ size: "sm", variant: "outline", className: "w-full" })}
                      >
                        View Farm Profile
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
