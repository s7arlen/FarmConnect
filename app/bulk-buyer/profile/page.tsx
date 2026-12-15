"use client";

import React, { useEffect, useState } from "react";
import { User, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/lib/useMounted";
import { DeleteAccountCard } from "@/components/shared/DeleteAccountCard";
import { getInitials } from "@/lib/utils";
import { toast } from "sonner";

export default function BulkBuyerProfilePage() {
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const activeUser = mounted ? user : null;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    if (user) {
      setName((prev) => prev || user.name || "");
    }
    fetch("/api/users/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setName(data.user.name || "");
          setPhone(data.user.phone || "");
          setAddress(data.user.defaultAddress || "");
        }
      })
      .catch(() => {});
  }, [mounted, user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Company or contact name must be at least 2 characters.");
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
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Unable to update profile.");
        return;
      }
      if (data.user && user) {
        setUser({ ...user, name: data.user.name });
      }
      toast.success("Company profile updated!");
    } catch {
      toast.error("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-brand-text">Company Profile</h1>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <Avatar className="w-14 h-14">
              {activeUser?.avatar && <AvatarImage src={activeUser.avatar} alt={activeUser.name} />}
              <AvatarFallback className="bg-brand-light text-brand-green font-bold text-xl">
                {activeUser ? getInitials(activeUser.name) : <User className="w-7 h-7" />}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="font-bold text-brand-text truncate">
                {activeUser?.name || "Bulk Buyer"}
              </h2>
              <p className="text-brand-muted text-sm truncate">
                {activeUser?.email || "Not signed in"}
              </p>
              <p className="text-xs text-brand-green font-medium mt-0.5">Bulk Buyer Account</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4 pt-3 border-t border-brand-border">
            <Input
              label="Organization / Contact Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Business Phone"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Textarea
              label="Default Delivery / Receiving Address"
              placeholder="Enter warehouse, hotel, or restaurant delivery address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <Button type="submit" disabled={saving} className="w-full gap-2">
              <Save className="w-4 h-4" aria-hidden="true" />
              {saving ? "Saving..." : "Save Company Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <DeleteAccountCard />
    </div>
  );
}
