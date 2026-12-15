"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { User, Phone, Mail, Settings } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/lib/useMounted";
import { getInitials } from "@/lib/utils";
import { DeleteAccountCard } from "@/components/shared/DeleteAccountCard";

export default function BuyerProfilePage() {
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const [phone, setPhone] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/users/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user?.phone) {
          setPhone(data.user.phone);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeUser = mounted ? user : null;

  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-6 gap-3">
        <h1 className="text-2xl font-bold text-brand-text">Profile</h1>
        <Link
          href="/buyer/settings"
          className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5" })}
        >
          <Settings className="w-4 h-4" aria-hidden="true" />
          Edit Profile
        </Link>
      </div>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16">
              {activeUser?.avatar && <AvatarImage src={activeUser.avatar} alt={activeUser.name} />}
              <AvatarFallback className="bg-brand-light text-brand-green font-bold text-xl">
                {activeUser ? getInitials(activeUser.name) : <User className="w-8 h-8" />}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="font-bold text-brand-text text-lg truncate">
                {activeUser?.name || "Account Member"}
              </h2>
              <p className="text-xs text-brand-green font-semibold capitalize mt-0.5">
                {activeUser?.role?.replace("_", " ").toLowerCase() || "buyer"}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-brand-border text-sm">
            <div className="flex items-center gap-2.5 text-brand-muted">
              <Mail className="w-4 h-4 text-brand-green flex-shrink-0" aria-hidden="true" />
              <span className="truncate">{activeUser?.email || "Not signed in"}</span>
            </div>
            {phone && (
              <div className="flex items-center gap-2.5 text-brand-muted">
                <Phone className="w-4 h-4 text-brand-green flex-shrink-0" aria-hidden="true" />
                <span>{phone}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <DeleteAccountCard />
    </div>
  );
}
