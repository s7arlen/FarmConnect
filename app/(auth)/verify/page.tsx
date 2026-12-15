"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { BrandLogo } from "@/components/shared/BrandLogo";

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"idle" | "verifying" | "verified" | "error">(
    token ? "verifying" : "idle"
  );
  const [message, setMessage] = useState(
    "Your FarmConnect registration is active. You can sign in directly with your registered email and password."
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    async function verifyToken() {
      try {
        const res = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok) {
          setStatus("verified");
          setMessage(data.message || "Your email address has been verified.");
        } else {
          setStatus("error");
          setMessage(data.error || "This verification link is invalid or has expired.");
        }
      } catch {
        if (!active) return;
        setStatus("error");
        setMessage("Network error while verifying your email.");
      }
    }

    verifyToken();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="w-full max-w-sm">
      <div className="bg-white rounded-3xl border border-[#DCE5D5] shadow-sm p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-brand-light flex items-center justify-center mx-auto mb-5">
          {status === "verifying" ? (
            <Loader2 className="w-8 h-8 text-brand-green animate-spin" aria-hidden="true" />
          ) : status === "error" ? (
            <AlertCircle className="w-8 h-8 text-brand-error" aria-hidden="true" />
          ) : (
            <CheckCircle className="w-8 h-8 text-brand-green" aria-hidden="true" />
          )}
        </div>
        <h1 className="text-2xl font-bold text-brand-text mb-2">
          {status === "verifying"
            ? "Verifying Email..."
            : status === "error"
            ? "Verification Failed"
            : status === "verified"
            ? "Email Verified"
            : "Account Ready"}
        </h1>
        <p className="text-brand-muted text-sm mb-6 leading-relaxed">{message}</p>
        <Link href="/login" className={buttonVariants({ variant: "outline", className: "w-full" })}>
          Continue to Login
        </Link>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <div className="min-h-[100dvh] bg-[#F2F6EC] flex flex-col items-center justify-center p-4">
      <Link href="/get-started" className="inline-flex items-center gap-2 mb-6">
        <BrandLogo size="md" />
        <span className="font-extrabold text-xl tracking-tight text-[#202A20]">FarmConnect</span>
      </Link>

      <Suspense
        fallback={
          <div className="w-full max-w-sm bg-white rounded-3xl border border-[#DCE5D5] p-8 text-center">
            <Loader2 className="w-8 h-8 text-brand-green animate-spin mx-auto" />
          </div>
        }
      >
        <VerifyContent />
      </Suspense>
    </div>
  );
}
