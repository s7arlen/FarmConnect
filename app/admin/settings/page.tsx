"use client";

import React, { useEffect, useState } from "react";
import { Shield, Sliders, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { toast } from "sonner";

export default function AdminSettingsPage() {
  const [platformFee, setPlatformFee] = useState("0");
  const [maxRadius, setMaxRadius] = useState("50");
  const [autoVerifyMinRating, setAutoVerifyMinRating] = useState("4.5");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.settings) return;
        setPlatformFee(String(data.settings.platformFeePercent ?? 0));
        setMaxRadius(String(data.settings.maxDiscoveryRadiusKm ?? 50));
        setAutoVerifyMinRating(String(data.settings.autoVerifyMinRating ?? 4.5));
        setMaintenanceMode(Boolean(data.settings.maintenanceMode));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const feeVal = Number(platformFee);
    const radiusVal = Math.round(Number(maxRadius));
    const ratingVal = Number(autoVerifyMinRating);

    if (!Number.isFinite(feeVal) || feeVal < 0 || feeVal > 100) {
      toast.error("Platform fee must be between 0% and 100%");
      return;
    }
    if (!Number.isFinite(radiusVal) || radiusVal < 1) {
      toast.error("Discovery radius must be at least 1 km");
      return;
    }
    if (!Number.isFinite(ratingVal) || ratingVal < 1 || ratingVal > 5) {
      toast.error("Minimum farmer rating must be between 1.0 and 5.0");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platformFeePercent: feeVal,
          maxDiscoveryRadiusKm: radiusVal,
          autoVerifyMinRating: ratingVal,
          maintenanceMode,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Could not save platform settings.");
        return;
      }
      toast.success("Platform settings saved!");
    } catch {
      toast.error("Network error while saving platform settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-text mb-1">Platform Settings</h1>
        <p className="text-brand-muted text-sm">
          System-wide marketplace parameters and operational flags
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold text-brand-text flex items-center gap-2">
              <Sliders className="w-4 h-4 text-brand-green" />
              Marketplace Economics
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Platform Transaction Fee (%)"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={platformFee}
                onChange={(e) => setPlatformFee(e.target.value)}
              />
              <Input
                label="Maximum Discovery Radius (km)"
                type="number"
                min="1"
                value={maxRadius}
                onChange={(e) => setMaxRadius(e.target.value)}
              />
            </div>

            <Input
              label="Minimum Farmer Rating for Auto-Verification"
              type="number"
              min="1"
              max="5"
              step="0.1"
              value={autoVerifyMinRating}
              onChange={(e) => setAutoVerifyMinRating(e.target.value)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold text-brand-text flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand-green" />
              Platform Maintenance &amp; Safety
            </h2>

            <div className="flex items-center justify-between gap-4 py-2 border-b border-brand-border">
              <label htmlFor="maintenance-mode" className="cursor-pointer flex-1">
                <span className="block font-medium text-sm text-brand-text">
                  Platform Maintenance Mode
                </span>
                <span className="block text-xs text-brand-muted">
                  Temporarily disable new order placements and checkouts across the app.
                </span>
              </label>
              <input
                id="maintenance-mode"
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="w-4 h-4 accent-brand-green rounded cursor-pointer flex-shrink-0"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={saving} className="gap-2">
            <Save className="w-4 h-4" />
            Save Platform Configuration
          </Button>
        </div>
      </form>
    </div>
  );
}
