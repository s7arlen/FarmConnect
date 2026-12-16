import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserRole } from "@/types/user";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  farmerId?: string;
}

interface AuthState {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  logout: () => void;
}

export function clearClientSessionCaches() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("farmconnect-auth");
  localStorage.removeItem("farmconnect-cart");
  localStorage.removeItem("farmconnect-wishlist");
  localStorage.removeItem("recent_orders");
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith("order_")) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage enumeration issues
  }
  try {
    if ("caches" in window) {
      void window.caches.keys().then((keys) =>
        Promise.all(keys.map((key) => window.caches.delete(key)))
      );
    }
  } catch {
    // Ignore cache storage issues
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      logout: () => {
        set({ user: null });
        clearClientSessionCaches();
      },
    }),
    {
      name: "farmconnect-auth",
      partialize: (state) => ({ user: state.user }),
    }
  )
);
