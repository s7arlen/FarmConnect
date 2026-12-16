"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle, Loader2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore, clearClientSessionCaches } from "@/store/authStore";
import { toast } from "sonner";

interface DeleteAccountCardProps {
  variant?: "default" | "compact-modal";
  className?: string;
}

/**
 * Reusable confirmed Account Deletion card (calls DELETE /api/users/profile).
 */
export function DeleteAccountCard({
  variant = "default",
  className,
}: DeleteAccountCardProps) {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!confirming || variant !== "compact-modal") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) {
        setConfirming(false);
        setConfirmText("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirming, deleting, variant]);

  async function handleDeleteAccount() {
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      toast.error('Please type "DELETE" to confirm account removal.');
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/users/profile", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to delete account.");
        return;
      }

      logout();
      clearClientSessionCaches();
      toast.success("Your account and personal data have been deleted.");
      router.replace("/");
    } catch {
      toast.error("Network error while deleting account.");
    } finally {
      setDeleting(false);
    }
  }

  if (variant === "compact-modal") {
    return (
      <>
        <div
          className={`rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 ${className ?? ""}`}
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#FEE2E2] flex items-center justify-center flex-shrink-0 text-[#DC2626] mt-0.5">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-[#991B1B] text-sm">Delete Account</h2>
              <p className="text-xs text-[#991B1B]/80 mt-1 leading-relaxed">
                Permanently delete your account, listings, orders, and uploaded media. This action cannot be undone.
              </p>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="mt-3.5 inline-flex items-center gap-2 bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Delete My Account
              </button>
            </div>
          </div>
        </div>

        {confirming && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-modal-title"
          >
            <div className="w-full max-w-md rounded-3xl bg-white border border-[#FECACA] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] flex items-center justify-center text-[#DC2626] flex-shrink-0">
                    <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3
                      id="delete-account-modal-title"
                      className="text-base font-bold text-[#122B1D]"
                    >
                      Confirm Account Deletion
                    </h3>
                    <p className="text-xs text-[#526358]">
                      All orders, preferences, and profile data will be removed permanently.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setConfirming(false);
                    setConfirmText("");
                  }}
                  aria-label="Close confirmation dialog"
                  className="p-1.5 rounded-full hover:bg-gray-100 text-[#526358]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <Input
                label='Type "DELETE" to confirm'
                placeholder="DELETE"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoFocus
              />

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={deleting}
                  onClick={() => {
                    setConfirming(false);
                    setConfirmText("");
                  }}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={deleting || confirmText.trim().toUpperCase() !== "DELETE"}
                  onClick={handleDeleteAccount}
                  className="gap-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C]"
                >
                  {deleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Confirm Permanent Deletion
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <Card className="border-red-200 bg-red-50/30 mt-6">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0 text-red-600">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-red-900 text-base">Delete Account</h2>
            <p className="text-xs text-red-700/80 mt-0.5 leading-relaxed">
              Permanently delete your account, listings, orders, and uploaded media. This action cannot be undone.
            </p>
          </div>
        </div>

        {!confirming ? (
          <Button
            type="button"
            variant="destructive"
            onClick={() => setConfirming(true)}
            className="gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete My Account
          </Button>
        ) : (
          <div className="space-y-3 pt-2 border-t border-red-200">
            <Input
              label='Type "DELETE" to confirm'
              placeholder="DELETE"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={deleting || confirmText.trim().toUpperCase() !== "DELETE"}
                onClick={handleDeleteAccount}
                className="gap-2"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Confirm Permanent Deletion
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => {
                  setConfirming(false);
                  setConfirmText("");
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
