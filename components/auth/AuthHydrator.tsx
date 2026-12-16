"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/languageStore";
import { usePwaStore } from "@/store/pwaStore";

/**
 * Automatically syncs the client-side Zustand auth store with the active server session
 * and keeps `<html lang>` synchronized with the selected UI language.
 */
export function AuthHydrator() {
  const setUser = useAuthStore((s) => s.setUser);
  const language = useLanguageStore((s) => s.language);

  useEffect(() => {
    return usePwaStore.getState().initListeners();
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language || "en";
    }
  }, [language]);

  useEffect(() => {
    let isMounted = true;

    async function syncSession() {
      try {
        const res = await fetch("/api/users/profile");
        if (!isMounted) return;

        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            const current = useAuthStore.getState().user;
            if (
              !current ||
              current.id !== data.user.id ||
              current.role !== data.user.role ||
              current.name !== data.user.name ||
              current.email !== data.user.email ||
              current.avatar !== data.user.avatar ||
              current.farmerId !== data.user.farmerId
            ) {
              setUser({
                id: data.user.id,
                name: data.user.name,
                email: data.user.email,
                role: data.user.role,
                avatar: data.user.avatar,
                farmerId: data.user.farmerId,
              });
            }
          }
        } else if (res.status === 401 || res.status === 403 || res.status === 404) {
          if (useAuthStore.getState().user) {
            setUser(null);
          }
        }
      } catch {
        // Ignore network errors during background sync
      }
    }

    syncSession();

    return () => {
      isMounted = false;
    };
  }, [setUser]);

  return null;
}
