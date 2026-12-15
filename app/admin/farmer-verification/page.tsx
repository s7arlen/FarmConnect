"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle, XCircle, MessageSquare, MapPin, Calendar, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { DEMO_FARMERS } from "@/data/demo";
import { getInitials } from "@/lib/utils";
import { toast } from "sonner";

type VerifStatus = "PENDING" | "VERIFIED" | "REJECTED" | "MORE_INFO_REQUESTED";
type FilterTab = "ALL" | VerifStatus;

interface VerificationFarmer {
  id: string;
  farmName: string;
  ownerName: string;
  address: string;
  description?: string;
  profileImage?: string;
  establishedYear?: number;
  verified: boolean;
  verificationStatus: VerifStatus;
}

export default function FarmerVerificationPage() {
  const [farmers, setFarmers] = useState<VerificationFarmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [brokenImgIds, setBrokenImgIds] = useState<Record<string, boolean>>({});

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
                description?: string;
                profileImage?: string;
                establishedYear?: number;
                verified?: boolean;
                verificationStatus?: VerifStatus;
              }) => ({
                id: f.id,
                farmName: f.farmName,
                ownerName: f.ownerName || f.user?.name || "Farm Owner",
                address: f.address || "Location not specified",
                description: f.description,
                profileImage: f.profileImage,
                establishedYear: f.establishedYear,
                verified: Boolean(f.verified),
                verificationStatus:
                  f.verificationStatus || (f.verified ? "VERIFIED" : "PENDING"),
              })
            )
          );
          return;
        }
      } catch {
        // Fallback below
      }

      if (cancelled) return;
      setFarmers(
        DEMO_FARMERS.map((f) => ({
          id: f.id,
          farmName: f.farmName,
          ownerName: f.ownerName || "Farm Owner",
          address: f.address,
          description: f.description,
          profileImage: f.profileImage,
          establishedYear: f.establishedYear,
          verified: f.verified,
          verificationStatus: f.verified ? "VERIFIED" : "PENDING",
        }))
      );
    }

    loadFarmers().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function updateStatus(id: string, status: VerifStatus) {
    const previous = farmers.find((f) => f.id === id);
    if (!previous) return;

    const isVerified = status === "VERIFIED";
    setSavingId(id);

    setFarmers((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, verificationStatus: status, verified: isVerified } : f
      )
    );

    const labels: Record<VerifStatus, string> = {
      VERIFIED: "Farmer verified!",
      REJECTED: "Application rejected",
      MORE_INFO_REQUESTED: "More info requested",
      PENDING: "Reset to pending",
    };

    try {
      const res = await fetch(`/api/admin/farmers/${id}/verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verified: isVerified, verificationStatus: status }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update verification status");
      }

      toast.success(labels[status]);
    } catch (err) {
      setFarmers((prev) => prev.map((f) => (f.id === id ? previous : f)));
      toast.error(err instanceof Error ? err.message : "Network error updating status");
    } finally {
      setSavingId(null);
    }
  }

  const pending = farmers.filter((f) => f.verificationStatus === "PENDING");
  const moreInfo = farmers.filter((f) => f.verificationStatus === "MORE_INFO_REQUESTED");
  const verified = farmers.filter((f) => f.verificationStatus === "VERIFIED");
  const rejected = farmers.filter((f) => f.verificationStatus === "REJECTED");

  const filtered =
    activeTab === "ALL"
      ? farmers
      : farmers.filter((f) => f.verificationStatus === activeTab);

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-text mb-1">Farmer Verification</h1>
        <p className="text-brand-muted text-sm">Review and approve farmer applications</p>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {(
          [
            {
              key: "ALL" as FilterTab,
              label: "All",
              count: farmers.length,
              activeClass: "bg-brand-dark text-white border-brand-dark",
              idleClass: "bg-white text-brand-text border-brand-border hover:border-brand-dark",
            },
            {
              key: "PENDING" as FilterTab,
              label: "Pending",
              count: pending.length,
              activeClass: "bg-amber-600 text-white border-amber-600",
              idleClass: "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100",
            },
            {
              key: "MORE_INFO_REQUESTED" as FilterTab,
              label: "Info Requested",
              count: moreInfo.length,
              activeClass: "bg-orange-600 text-white border-orange-600",
              idleClass: "bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100",
            },
            {
              key: "VERIFIED" as FilterTab,
              label: "Verified",
              count: verified.length,
              activeClass: "bg-brand-green text-white border-brand-green",
              idleClass: "bg-brand-light text-brand-green border-brand-green/20 hover:bg-brand-light/80",
            },
            {
              key: "REJECTED" as FilterTab,
              label: "Rejected",
              count: rejected.length,
              activeClass: "bg-brand-error text-white border-brand-error",
              idleClass: "bg-red-50 text-brand-error border-red-200 hover:bg-red-100",
            },
          ]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
              activeTab === tab.key ? tab.activeClass : tab.idleClass
            }`}
          >
            {tab.label}: {tab.count}
          </button>
        ))}
      </div>

      {/* Applications */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckCircle className="w-8 h-8" />}
          title="No farmers in this category"
          description="Select another status tab to review other farm profiles."
          action={
            activeTab !== "ALL"
              ? { label: "Show All Farmers", onClick: () => setActiveTab("ALL") }
              : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((farmer) => {
            const hasImage = Boolean(farmer.profileImage && !brokenImgIds[farmer.id]);
            const isBusy = savingId === farmer.id;

            return (
              <Card
                key={farmer.id}
                className={farmer.verificationStatus === "VERIFIED" ? "border-brand-green/30" : ""}
              >
                <CardContent className="p-5">
                  <div className="flex items-start gap-4 flex-wrap md:flex-nowrap">
                    {/* Avatar */}
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-brand-light flex-shrink-0">
                      {hasImage ? (
                        <Image
                          src={farmer.profileImage!}
                          alt={farmer.farmName}
                          width={56}
                          height={56}
                          className="w-full h-full object-cover"
                          onError={() =>
                            setBrokenImgIds((prev) => ({ ...prev, [farmer.id]: true }))
                          }
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-brand-green font-bold text-xl">
                          {getInitials(farmer.farmName)}
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold text-brand-text">{farmer.farmName}</h3>
                        <Badge
                          variant={
                            farmer.verificationStatus === "VERIFIED"
                              ? "verified"
                              : farmer.verificationStatus === "REJECTED"
                              ? "error"
                              : farmer.verificationStatus === "MORE_INFO_REQUESTED"
                              ? "warning"
                              : "secondary"
                          }
                        >
                          {farmer.verificationStatus.replaceAll("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-sm text-brand-muted">{farmer.ownerName}</p>

                      <div className="flex items-center gap-4 mt-2 flex-wrap text-xs text-brand-muted">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {farmer.address}
                        </span>
                        {farmer.establishedYear && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            Est. {farmer.establishedYear}
                          </span>
                        )}
                      </div>

                      {farmer.description && (
                        <p className="text-xs text-brand-muted mt-2 line-clamp-2">
                          {farmer.description}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 flex-shrink-0 w-full md:w-auto">
                      {farmer.verificationStatus !== "VERIFIED" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          className="gap-1.5 w-full md:w-auto"
                          onClick={() => updateStatus(farmer.id, "VERIFIED")}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Approve
                        </Button>
                      )}
                      {farmer.verificationStatus !== "MORE_INFO_REQUESTED" &&
                        farmer.verificationStatus !== "VERIFIED" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            className="gap-1.5 w-full md:w-auto"
                            onClick={() => updateStatus(farmer.id, "MORE_INFO_REQUESTED")}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Request Info
                          </Button>
                        )}
                      {farmer.verificationStatus !== "REJECTED" && (
                        <Button
                          type="button"
                          size="sm"
                          variant={farmer.verificationStatus === "VERIFIED" ? "outline" : "destructive"}
                          disabled={isBusy}
                          className={
                            farmer.verificationStatus === "VERIFIED"
                              ? "gap-1.5 w-full md:w-auto text-brand-error border-red-200 hover:bg-red-50"
                              : "gap-1.5 w-full md:w-auto"
                          }
                          onClick={() => updateStatus(farmer.id, "REJECTED")}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {farmer.verificationStatus === "VERIFIED" ? "Revoke" : "Reject"}
                        </Button>
                      )}
                      {farmer.verificationStatus === "REJECTED" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          className="gap-1.5 w-full md:w-auto"
                          onClick={() => updateStatus(farmer.id, "PENDING")}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reopen
                        </Button>
                      )}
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
