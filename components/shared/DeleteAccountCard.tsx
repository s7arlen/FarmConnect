"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore, clearClientSessionCaches } from "@/store/authStore";
import { toast } from "sonner";

/**
 * Reusable confirmed Account Deletion card (calls DELETE /api/users/profile).
 */
export function DeleteAccountCard() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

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
