"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ArrowLeft, CheckCircle2, Loader2, Eye, EyeOff, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/BrandLogo";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Missing or invalid password reset link.");
      return;
    }

    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must be at least 8 characters with 1 uppercase letter and 1 number.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        toast.error(data.error || "Unable to reset password.");
        return;
      }

      setDone(true);
      toast.success("Password reset successfully!");
      setTimeout(() => router.push("/login"), 2000);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#F2F6EC] flex flex-col items-center justify-center p-4">
      <Link href="/get-started" className="inline-flex items-center gap-2 mb-6">
        <BrandLogo size="md" />
        <span className="font-extrabold text-xl tracking-tight text-[#202A20]">FarmConnect</span>
      </Link>

      <div className="w-full max-w-md bg-white rounded-3xl border border-[#DCE5D5] p-6 sm:p-8 shadow-sm space-y-6">
        {done ? (
          <div className="text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#E8F4D9] text-[#53832F] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-[#202A20]">Password Updated</h1>
            <p className="text-sm text-brand-muted">Redirecting you to login...</p>
            <Link
              href="/login"
              className="inline-block text-sm font-bold text-[#53832F] hover:underline"
            >
              Go to Login →
            </Link>
          </div>
        ) : !token ? (
          <div className="text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-[#202A20]">Invalid Reset Link</h1>
            <p className="text-sm text-brand-muted">
              This password reset link is missing a token or has expired. Please request a new reset link.
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                href="/forgot-password"
                className="w-full h-11 rounded-xl bg-[#53832F] hover:bg-[#487428] text-white font-bold text-sm flex items-center justify-center"
              >
                Request New Reset Link
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-brand-muted hover:text-[#202A20] py-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to Login
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-bold text-[#202A20]">Set a New Password</h1>
              <p className="text-xs text-brand-muted mt-1">
                Password must be at least 8 characters with 1 uppercase letter and 1 number.
              </p>
            </div>

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-password" className="block text-xs font-bold text-[#202A20] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-brand-muted absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
                  <input
                    id="reset-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#DCE5D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#53832F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-3 text-brand-muted hover:text-[#202A20]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reset-confirm-password" className="block text-xs font-bold text-[#202A20] mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-brand-muted absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
                  <input
                    id="reset-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#DCE5D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#53832F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    className="absolute right-3 top-3 text-brand-muted hover:text-[#202A20]"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-[#53832F] hover:bg-[#487428] text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{loading ? "Updating..." : "Update Password"}</span>
              </button>
            </form>

            <div className="text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-muted hover:text-[#202A20]"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to Login
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F2F6EC] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#4D8B38]" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
