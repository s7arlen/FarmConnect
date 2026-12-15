"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle, ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface Report {
  id: string;
  type: "QUALITY_ISSUE" | "DELIVERY_DELAY" | "INCORRECT_QUANTITY" | "OTHER";
  submittedBy: string | null;
  targetFarm: string | null;
  orderId: string | null;
  details: string;
  status: "OPEN" | "UNDER_REVIEW" | "RESOLVED";
  createdAt: Date | string;
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "OPEN" | "RESOLVED">("ALL");

  useEffect(() => {
    let active = true;
    async function loadReports() {
      try {
        const res = await fetch("/api/reports");
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setReports(Array.isArray(data.reports) ? data.reports : []);
        }
      } catch {
        // leave empty on network error
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReports();
    return () => {
      active = false;
    };
  }, []);

  async function handleResolve(id: string) {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: id, status: "RESOLVED" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Unable to update report.");
        return;
      }
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "RESOLVED" } : r))
      );
      toast.success("Dispute marked as resolved");
    } catch {
      toast.error("Network error while updating report.");
    } finally {
      setUpdatingId(null);
    }
  }

  const filtered = reports.filter(
    (r) =>
      filter === "ALL" ||
      (filter === "OPEN" ? r.status !== "RESOLVED" : r.status === "RESOLVED")
  );

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">Disputes &amp; Incident Reports</h1>
          <p className="text-brand-muted text-sm">
            Monitor complaints, fulfillment issues, and quality disputes
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "OPEN", "RESOLVED"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={filter === tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                filter === tab
                  ? "bg-brand-green text-white border-brand-green"
                  : "bg-white border-brand-border text-brand-muted hover:border-brand-green"
              }`}
            >
              {tab === "ALL" ? "All Reports" : tab === "OPEN" ? "Pending Resolution" : "Resolved"}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="w-8 h-8" />}
          title="No reports in this view"
          description={
            reports.length === 0
              ? "No customer disputes or incident reports have been filed yet."
              : "Try switching to All Reports to view historical incidents."
          }
          action={
            filter !== "ALL"
              ? { label: "Show All Reports", onClick: () => setFilter("ALL") }
              : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((rep) => (
            <Card key={rep.id} className="hover:border-brand-green/50 transition-colors shadow-sm">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Badge
                        variant={
                          rep.status === "RESOLVED"
                            ? "verified"
                            : rep.status === "UNDER_REVIEW"
                            ? "warning"
                            : "error"
                        }
                      >
                        {rep.status.replaceAll("_", " ")}
                      </Badge>
                      <span className="text-xs font-bold text-brand-muted uppercase tracking-wider">
                        {rep.type.replaceAll("_", " ")}
                      </span>
                      <span className="text-xs text-brand-muted">
                        Report #{rep.id.slice(0, 8)} · {formatDate(rep.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-brand-text">
                      Buyer: <span className="font-normal text-brand-muted">{rep.submittedBy || "Buyer"}</span> ·
                      Against Farm: <span className="text-brand-green">{rep.targetFarm || "Farm"}</span>
                    </p>

                    <p className="text-sm text-brand-text bg-gray-50 p-3 rounded-lg border border-gray-100">
                      &ldquo;{rep.details}&rdquo;
                    </p>

                    {rep.orderId && (
                      <p className="text-xs text-brand-muted">
                        Referenced Order: #{rep.orderId}
                      </p>
                    )}
                  </div>

                  {rep.status !== "RESOLVED" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={updatingId === rep.id}
                      onClick={() => handleResolve(rep.id)}
                      className="gap-1.5 bg-brand-green hover:bg-green-700 flex-shrink-0"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Mark Resolved
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
