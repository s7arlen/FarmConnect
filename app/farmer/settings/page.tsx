"use client";

import React, { useEffect, useState } from "react";
import { Bell, Truck, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeleteAccountCard } from "@/components/shared/DeleteAccountCard";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";

export default function FarmerSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const [minOrder, setMinOrder] = useState("100");
  const [pickupHours, setPickupHours] = useState("8:00 AM - 6:00 PM");
  const [deliveryRadius, setDeliveryRadius] = useState("15");
  const [newOrderAlert, setNewOrderAlert] = useState(true);
  const [bulkRequestAlert, setBulkRequestAlert] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/farmers/profile").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/users/profile").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([farmData, userData]) => {
        if (!active) return;
        if (farmData?.farmer) {
          if (farmData.farmer.minOrderAmount !== null && farmData.farmer.minOrderAmount !== undefined) {
            setMinOrder(String(farmData.farmer.minOrderAmount));
          }
          if (farmData.farmer.pickupHours) {
            setPickupHours(farmData.farmer.pickupHours);
          }
          if (farmData.farmer.deliveryRadiusKm !== null && farmData.farmer.deliveryRadiusKm !== undefined) {
            setDeliveryRadius(String(farmData.farmer.deliveryRadiusKm));
          }
        }
        if (userData?.user?.preferences) {
          try {
            const prefs = JSON.parse(userData.user.preferences);
            if (typeof prefs.newOrderAlert === "boolean") setNewOrderAlert(prefs.newOrderAlert);
            if (typeof prefs.bulkRequestAlert === "boolean") setBulkRequestAlert(prefs.bulkRequestAlert);
          } catch {
            // ignore malformed JSON
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const minVal = Number(minOrder);
    const radiusVal = Math.round(Number(deliveryRadius));
    if (!Number.isFinite(minVal) || minVal < 0) {
      toast.error("Minimum order value must be 0 or greater");
      return;
    }
    if (!Number.isFinite(radiusVal) || radiusVal < 0) {
      toast.error("Delivery distance must be 0 or greater");
      return;
    }

    setSaving(true);
    try {
      const [farmRes, userRes] = await Promise.all([
        fetch("/api/farmers/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            minOrderAmount: minVal,
            pickupHours: pickupHours.trim() || "8:00 AM - 6:00 PM",
            deliveryRadiusKm: radiusVal,
          }),
        }),
        fetch("/api/users/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: user?.name || "Farmer",
            preferences: { newOrderAlert, bulkRequestAlert },
          }),
        }),
      ]);

      if (!farmRes.ok || !userRes.ok) {
        toast.error("Could not save all farmer preferences.");
        return;
      }

      toast.success("Farmer preferences saved!");
    } catch {
      toast.error("Network error while saving preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-text mb-1">Store &amp; Operations Settings</h1>
        <p className="text-brand-muted text-sm">
          Configure fulfillment rules, operating hours, and dispatch alerts
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold text-brand-text flex items-center gap-2">
              <Truck className="w-4 h-4 text-brand-green" />
              Fulfillment Rules
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Minimum Order Value (₹)"
                type="number"
                min="0"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
              />
              <Input
                label="Max Delivery Distance (km)"
                type="number"
                min="0"
                value={deliveryRadius}
                onChange={(e) => setDeliveryRadius(e.target.value)}
              />
            </div>

            <Input
              label="Standard Farm Pickup Hours"
              value={pickupHours}
              onChange={(e) => setPickupHours(e.target.value)}
              placeholder="e.g. 7:00 AM - 5:00 PM"
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold text-brand-text flex items-center gap-2">
              <Bell className="w-4 h-4 text-brand-green" />
              Alerts &amp; Notifications
            </h2>

            <div className="flex items-center justify-between gap-4 py-2 border-b border-brand-border">
              <label htmlFor="new-order-alert" className="cursor-pointer flex-1">
                <span className="block font-medium text-sm text-brand-text">
                  Instant New Order Alerts
                </span>
                <span className="block text-xs text-brand-muted">
                  Get notified the moment a buyer places a fresh harvest request.
                </span>
              </label>
              <input
                id="new-order-alert"
                type="checkbox"
                checked={newOrderAlert}
                onChange={(e) => setNewOrderAlert(e.target.checked)}
                className="w-4 h-4 accent-brand-green rounded cursor-pointer flex-shrink-0"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-2">
              <label htmlFor="bulk-request-alert" className="cursor-pointer flex-1">
                <span className="block font-medium text-sm text-brand-text">
                  Bulk Procurement Matches
                </span>
                <span className="block text-xs text-brand-muted">
                  Alert me when a restaurant or institution requirement matches my produce catalog.
                </span>
              </label>
              <input
                id="bulk-request-alert"
                type="checkbox"
                checked={bulkRequestAlert}
                onChange={(e) => setBulkRequestAlert(e.target.checked)}
                className="w-4 h-4 accent-brand-green rounded cursor-pointer flex-shrink-0"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={saving} className="gap-2">
            <Save className="w-4 h-4" />
            Save Settings
          </Button>
        </div>
      </form>

      <DeleteAccountCard />
    </div>
  );
}
