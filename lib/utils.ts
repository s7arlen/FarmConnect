import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function toValidDate(date: Date | string | undefined): Date | null {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(date: Date | string): string {
  const d = toValidDate(date);
  return d ? format(d, "dd MMM yyyy") : "—";
}

export function formatDateTime(date: Date | string): string {
  const d = toValidDate(date);
  return d ? format(d, "dd MMM yyyy, hh:mm a") : "—";
}

export function formatRelativeTime(date: Date | string): string {
  const d = toValidDate(date);
  if (!d) return "—";
  if (isToday(d)) return `Today, ${format(d, "hh:mm a")}`;
  if (isYesterday(d)) return `Yesterday, ${format(d, "hh:mm a")}`;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatHarvestDate(date: Date | string | undefined): string {
  const d = toValidDate(date);
  if (!d) return "Unknown";
  if (isToday(d)) return "Harvested Today";
  if (isYesterday(d)) return "Harvested Yesterday";
  return `Harvested ${format(d, "dd MMM")}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getInitials(name: string): string {
  const parts = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length) + "...";
}

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius of Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function getOrderStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    REQUESTED: "Awaiting Approval",
    ACCEPTED: "Order Confirmed",
    PREPARING: "Preparing Harvest",
    READY: "Ready for Pickup / Delivery",
    COMPLETED: "Delivered",
    REJECTED: "Declined",
    CANCELLED: "Cancelled",
  };
  return labels[status] || status;
}

export function getOrderStatusColor(status: string): string {
  const colors: Record<string, string> = {
    REQUESTED: "bg-amber-100 text-amber-800",
    ACCEPTED: "bg-emerald-100 text-emerald-800",
    PREPARING: "bg-blue-100 text-blue-700",
    READY: "bg-emerald-100 text-emerald-700",
    COMPLETED: "bg-gray-100 text-gray-700",
    REJECTED: "bg-red-100 text-red-700",
    CANCELLED: "bg-gray-100 text-gray-500",
  };
  return colors[status] || "bg-gray-100 text-gray-700";
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
  const maxSize = 10 * 1024 * 1024; // 10MB

  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: "Only JPEG, PNG, WebP, GIF, or AVIF images are allowed." };
  }

  if (file.size > maxSize) {
    return { valid: false, error: "Image must be smaller than 10MB." };
  }

  return { valid: true };
}

/**
 * Longest-prefix route match so sibling routes like /farmer/products and /farmer/products/add
 * do not both highlight at the same time.
 */
export function findActiveNavHref(pathname: string, hrefs: string[]): string | undefined {
  let bestMatch: string | undefined;
  for (const href of hrefs) {
    const matches = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
    if (matches && (!bestMatch || href.length > bestMatch.length)) {
      bestMatch = href;
    }
  }
  return bestMatch;
}

export function getNextOrderStatuses(current: string): string[] {
  const transitions: Record<string, string[]> = {
    REQUESTED: ["ACCEPTED", "REJECTED", "CANCELLED"],
    ACCEPTED: ["PREPARING", "CANCELLED"],
    PREPARING: ["READY"],
    READY: ["COMPLETED"],
    COMPLETED: [],
    REJECTED: [],
    CANCELLED: [],
  };
  return transitions[current] || [];
}

export function toIsoDateString(val?: string | null): string | null {
  if (!val || typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const datePart = trimmed.slice(0, 10);
    const parsed = new Date(`${datePart}T00:00:00Z`);
    if (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().startsWith(datePart)
    ) {
      return datePart;
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

/**
 * Validates that a redirect target is strictly an internal app path (blocks //evil.com and external URLs).
 */
export function sanitizeInternalRedirect(
  target: string | null | undefined,
  fallback: string = "/"
): string {
  if (!target || typeof target !== "string") return fallback;
  const trimmed = target.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\r\n\0]/.test(trimmed)
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://internal.local");
    if (parsed.origin !== "https://internal.local") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
