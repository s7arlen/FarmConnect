"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, FileText, Calendar, Package } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { formatCurrency, formatDate } from "@/lib/utils";

interface RequirementRow {
  id: string;
  productName: string;
  quantity: number;
  unit: string;
  maxPrice: number | string;
  requiredDate: string | Date;
  status: string;
  matchCount?: number;
}

export default function RequirementsPage() {
  const [requirements, setRequirements] = useState<RequirementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadRequirements() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/bulk-requests?limit=50");
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Unable to load bulk requirements.");
        return;
      }
      const data = await res.json();
      setRequirements(Array.isArray(data.requests) ? data.requests : []);
    } catch {
      setError("Network error while loading requirements.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequirements();
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-brand-text">My Requirements</h1>
        <Link href="/bulk-buyer/requirements/create" className={buttonVariants({ className: "gap-2" })}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Requirement
        </Link>
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState description={error} onRetry={loadRequirements} />
      ) : requirements.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-8 h-8" />}
          title="No requirements yet"
          description="Create your first bulk requirement to find matching farmers."
          action={{ label: "Create Requirement", href: "/bulk-buyer/requirements/create" }}
        />
      ) : (
        <div className="space-y-4">
          {requirements.map((req) => (
            <Card key={req.id} className="hover:border-brand-green/50 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h2 className="font-semibold text-brand-text text-base">{req.productName}</h2>
                    <div className="flex items-center gap-3 mt-1 text-xs text-brand-muted flex-wrap">
                      <span className="flex items-center gap-1">
                        <Package className="w-3.5 h-3.5" aria-hidden="true" />
                        {req.quantity} {req.unit}
                      </span>
                      <span>Max: {formatCurrency(Number(req.maxPrice))}/{req.unit}</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        By {formatDate(req.requiredDate)}
                      </span>
                    </div>
                  </div>
                  <Badge variant={req.status === "MATCHED" ? "verified" : "default"}>
                    {req.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-brand-muted">
                    {typeof req.matchCount === "number"
                      ? `${req.matchCount} farmer${req.matchCount !== 1 ? "s" : ""} matched`
                      : "View compatible farms"}
                  </p>
                  <Link
                    href={`/bulk-buyer/requirements/${req.id}`}
                    className={buttonVariants({ size: "sm", variant: "outline" })}
                  >
                    View Matches
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
