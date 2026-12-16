import { create } from "zustand";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface PwaState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIosSafari: boolean;
  initialized: boolean;
  initListeners: () => () => void;
  setDeferredPrompt: (prompt: BeforeInstallPromptEvent | null) => void;
  setIsInstalled: (installed: boolean) => void;
}

function detectStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function detectIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);
  const isOtherIosBrowser = /crios|fxios|edgios|opios/i.test(ua);
  return isIos && !isOtherIosBrowser;
}

/**
 * Shared global PWA install state so `beforeinstallprompt` captured on any route
 * (e.g. /get-started or /login) remains available across client-side navigation.
 */
export const usePwaStore = create<PwaState>((set, get) => ({
  deferredPrompt: null,
  isInstalled: false,
  isIosSafari: false,
  initialized: false,

  setDeferredPrompt: (deferredPrompt) => set({ deferredPrompt }),
  setIsInstalled: (isInstalled) => set({ isInstalled }),

  initListeners: () => {
    if (typeof window === "undefined" || get().initialized) {
      return () => {};
    }

    set({
      initialized: true,
      isInstalled: detectStandaloneMode(),
      isIosSafari: detectIosSafari(),
    });

    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        set({ isInstalled: true, deferredPrompt: null });
      }
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      set({ deferredPrompt: event as BeforeInstallPromptEvent });
    };

    const handleAppInstalled = () => {
      set({ isInstalled: true, deferredPrompt: null });
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    mediaQuery.addEventListener?.("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery.removeEventListener?.("change", handleDisplayModeChange);
      set({ initialized: false });
    };
  },
}));
