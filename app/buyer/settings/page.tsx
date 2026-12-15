"use client";

import React, { useEffect, useState } from "react";
import { User, Bell, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/lib/useMounted";
import { DeleteAccountCard } from "@/components/shared/DeleteAccountCard";
import { toast } from "sonner";

const BUYER_PREFS_KEY = "farmconnect-buyer-prefs";

export default function BuyerSettingsPage() {
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [promoAlerts, setPromoAlerts] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    if (user) {
      setName((prev) => prev || user.name || "");
      setEmail(user.email || "");
    }
    try {
      const savedPrefs = localStorage.getItem(BUYER_PREFS_KEY);
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        if (typeof parsed.address === "string") setAddress(parsed.address);
        if (typeof parsed.orderAlerts === "boolean") setOrderAlerts(parsed.orderAlerts);
        if (typeof parsed.promoAlerts === "boolean") setPromoAlerts(parsed.promoAlerts);
      }
    } catch {
      // Ignore invalid JSON
    }

    fetch("/api/users/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setName(data.user.name || "");
          setEmail(data.user.email || "");
          setPhone(data.user.phone || "");
          if (typeof data.user.defaultAddress === "string") {
            setAddress(data.user.defaultAddress);
          }
          if (typeof data.user.preferences === "string") {
            try {
              const parsed = JSON.parse(data.user.preferences);
              if (typeof parsed.orderAlerts === "boolean") setOrderAlerts(parsed.orderAlerts);
              if (typeof parsed.promoAlerts === "boolean") setPromoAlerts(parsed.promoAlerts);
            } catch {
              // ignore malformed preferences JSON
            }
          }
        }
      })
      .catch(() => {});
  }, [mounted, user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          defaultAddress: address.trim(),
          preferences: { orderAlerts, promoAlerts },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Unable to save profile settings.");
        return;
      }

      if (data.user && user) {
        setUser({ ...user, name: data.user.name });
      }

      localStorage.setItem(
        BUYER_PREFS_KEY,
        JSON.stringify({ address: address.trim(), orderAlerts, promoAlerts })
      );

      toast.success("Settings saved successfully!");
    } catch {
      toast.error("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-text mb-1">Account Settings</h1>
        <p className="text-brand-muted text-sm">
          Manage your personal details and notification preferences
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold text-brand-text flex items-center gap-2">
              <User className="w-4 h-4 text-brand-green" aria-hidden="true" />
              Personal Profile
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Email Address"
                value={email}
                disabled
              />
            </div>

            <Input
              label="Contact Phone"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <Textarea
              label="Default Delivery Address"
              placeholder="Enter your preferred delivery address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold text-brand-text flex items-center gap-2">
              <Bell className="w-4 h-4 text-brand-green" aria-hidden="true" />
              Notifications
            </h2>

            <div className="flex items-center justify-between gap-4 py-2 border-b border-brand-border">
              <label htmlFor="buyer-order-alerts" className="cursor-pointer flex-1">
                <p className="font-medium text-sm text-brand-text">Order Status Updates</p>
                <p className="text-xs text-brand-muted">
                  Get notified when your order is accepted, preparing, or out for delivery.
                </p>
              </label>
              <input
                id="buyer-order-alerts"
                type="checkbox"
                checked={orderAlerts}
                onChange={(e) => setOrderAlerts(e.target.checked)}
                className="w-4 h-4 accent-brand-green rounded cursor-pointer flex-shrink-0"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-2">
              <label htmlFor="buyer-promo-alerts" className="cursor-pointer flex-1">
                <p className="font-medium text-sm text-brand-text">Fresh Harvest Alerts</p>
                <p className="text-xs text-brand-muted">
                  Receive recommendations when farmers near you list newly harvested crops.
                </p>
              </label>
              <input
                id="buyer-promo-alerts"
                type="checkbox"
                checked={promoAlerts}
                onChange={(e) => setPromoAlerts(e.target.checked)}
                className="w-4 h-4 accent-brand-green rounded cursor-pointer flex-shrink-0"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving} className="gap-2">
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </form>

      <DeleteAccountCard />
    </div>
  );
}
