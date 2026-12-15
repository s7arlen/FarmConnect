"use client";

import React, { useEffect, useState } from "react";
import { Search, UserX, UserCheck, Eye, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { getInitials, formatDate } from "@/lib/utils";
import { toast } from "sonner";

type UserStatus = "ACTIVE" | "SUSPENDED";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  status: UserStatus;
  createdAt: Date | string;
}

const DEMO_USERS: AdminUser[] = [
  { id: "1", name: "Demo Buyer", email: "buyer@demo.com", role: "BUYER", status: "ACTIVE", createdAt: new Date("2024-01-15") },
  { id: "2", name: "Joseph D'Souza", email: "farmer@demo.com", role: "FARMER", status: "ACTIVE", createdAt: new Date("2023-12-01") },
  { id: "3", name: "Maria Saldanha", email: "maria@demo.farmconnect.in", role: "FARMER", status: "ACTIVE", createdAt: new Date("2023-11-10") },
  { id: "4", name: "Grand Hotel", email: "bulk@demo.com", role: "BULK_BUYER", status: "ACTIVE", createdAt: new Date("2024-02-05") },
  { id: "5", name: "Admin User", email: "admin@demo.com", role: "ADMIN", status: "ACTIVE", createdAt: new Date("2023-01-01") },
];

const ROLE_COLORS: Record<string, string> = {
  FARMER: "bg-brand-light text-brand-green",
  BUYER: "bg-blue-50 text-blue-600",
  BULK_BUYER: "bg-purple-50 text-purple-600",
  ADMIN: "bg-red-50 text-brand-error",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        const res = await fetch("/api/admin/users?limit=50");
        if (cancelled) return;

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.users)) {
            setUsers(data.users);
            return;
          }
        }
      } catch {
        // Fallback below when offline
      }

      if (!cancelled) {
        setUsers(DEMO_USERS);
      }
    }

    loadUsers().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = users.filter((u) => {
    const matchesQuery =
      !query ||
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.email.toLowerCase().includes(query.toLowerCase());
    const matchesRole = roleFilter === "All" || u.role === roleFilter;
    return matchesQuery && matchesRole;
  });

  async function toggleStatus(id: string) {
    const targetUser = users.find((u) => u.id === id);
    if (!targetUser) return;
    const prevStatus = targetUser.status;
    const newStatus: UserStatus = prevStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

    setUpdatingId(id);
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, status: newStatus } : u))
    );

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id, status: newStatus }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update user status");
      }

      toast.success(
        `${targetUser.name} ${newStatus === "SUSPENDED" ? "suspended" : "activated"}`
      );
    } catch (err) {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, status: prevStatus } : u))
      );
      toast.error(err instanceof Error ? err.message : "Network error updating user status");
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-text mb-1">User Management</h1>
        <p className="text-brand-muted text-sm">{users.length} registered users</p>
      </div>

      <div className="flex gap-3 mb-5 flex-wrap items-center">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Search users..."
            aria-label="Search users"
            leftIcon={<Search className="w-4 h-4" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {["All", "FARMER", "BUYER", "BULK_BUYER", "ADMIN"].map((role) => (
            <button
              key={role}
              type="button"
              aria-pressed={roleFilter === role}
              onClick={() => setRoleFilter(role)}
              className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                roleFilter === role
                  ? "bg-brand-dark text-white border-brand-dark"
                  : "bg-white border-brand-border text-brand-muted hover:border-brand-dark"
              }`}
            >
              {role === "All" ? "All" : role.replaceAll("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-8 h-8" />}
          title="No matching users"
          description="Try clearing your search or role filter."
          action={{
            label: "Reset Filters",
            onClick: () => {
              setQuery("");
              setRoleFilter("All");
            },
          }}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((user) => (
            <Card key={user.id}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-brand-light flex items-center justify-center text-brand-green font-semibold text-sm flex-shrink-0">
                  {getInitials(user.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-brand-text text-sm">{user.name}</p>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        ROLE_COLORS[user.role] || "bg-gray-100 text-brand-text"
                      }`}
                    >
                      {user.role.replaceAll("_", " ")}
                    </span>
                    {user.status === "SUSPENDED" && (
                      <Badge variant="error" className="text-[10px]">
                        Suspended
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-brand-muted truncate">{user.email}</p>
                  <p className="text-xs text-brand-muted">Joined {formatDate(user.createdAt)}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedUser(user)}
                    aria-label={`View details for ${user.name}`}
                    className="p-2 rounded-lg hover:bg-brand-light text-brand-muted hover:text-brand-green transition-colors"
                    title="View user"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {user.role !== "ADMIN" && (
                    <button
                      type="button"
                      disabled={updatingId === user.id}
                      onClick={() => toggleStatus(user.id)}
                      aria-label={
                        user.status === "ACTIVE"
                          ? `Suspend ${user.name}`
                          : `Activate ${user.name}`
                      }
                      className={`p-2 rounded-lg transition-colors disabled:opacity-40 ${
                        user.status === "ACTIVE"
                          ? "hover:bg-red-50 text-brand-muted hover:text-brand-error"
                          : "hover:bg-brand-light text-amber-500 hover:text-brand-green"
                      }`}
                      title={user.status === "ACTIVE" ? "Suspend user" : "Activate user"}
                    >
                      {user.status === "ACTIVE" ? (
                        <UserX className="w-4 h-4" />
                      ) : (
                        <UserCheck className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(selectedUser)} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedUser?.name}</DialogTitle>
            <DialogDescription>Account details and moderation status</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-2.5 text-sm py-2">
              <div className="flex justify-between gap-4">
                <span className="text-brand-muted">Email</span>
                <span className="font-medium text-brand-text truncate">{selectedUser.email}</span>
              </div>
              {selectedUser.phone && (
                <div className="flex justify-between gap-4">
                  <span className="text-brand-muted">Phone</span>
                  <span className="font-medium text-brand-text">{selectedUser.phone}</span>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <span className="text-brand-muted">Role</span>
                <span className="font-medium text-brand-text">
                  {selectedUser.role.replaceAll("_", " ")}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-brand-muted">Status</span>
                <Badge variant={selectedUser.status === "ACTIVE" ? "verified" : "error"}>
                  {selectedUser.status}
                </Badge>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-brand-muted">Joined</span>
                <span className="font-medium text-brand-text">
                  {formatDate(selectedUser.createdAt)}
                </span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSelectedUser(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
