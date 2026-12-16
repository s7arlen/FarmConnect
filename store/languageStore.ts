import { create } from "zustand";
import { persist } from "zustand/middleware";
import { type Language, TRANSLATIONS, type Translations } from "@/lib/i18n/translations";
import { useMounted } from "@/lib/useMounted";

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: keyof Translations) => string;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: "en",
      setLanguage: (language) => set({ language }),
      t: (key: keyof Translations) => {
        const lang = get().language || "en";
        const currentDict = TRANSLATIONS[lang] || TRANSLATIONS.en;
        return currentDict[key] || TRANSLATIONS.en[key] || String(key);
      },
    }),
    {
      name: "farmconnect-language",
      partialize: (state) => ({ language: state.language }),
    }
  )
);

/**
 * Hydration-safe translation hook: renders English during SSR/initial hydration
 * and reactively updates to the persisted/selected language after mount.
 */
export function useTranslation() {
  const mounted = useMounted();
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const activeLanguage: Language = mounted ? language : "en";
  const currentDict = TRANSLATIONS[activeLanguage] || TRANSLATIONS.en;
  const t = (key: keyof Translations): string =>
    currentDict[key] || TRANSLATIONS.en[key] || String(key);

  return { language: activeLanguage, setLanguage, t, mounted };
}

export function translateOrderStatus(
  status: string,
  t: (key: keyof Translations) => string
): string {
  const keyMap: Record<string, keyof Translations> = {
    REQUESTED: "statusRequested",
    ACCEPTED: "statusAccepted",
    PREPARING: "statusPreparing",
    READY: "statusReady",
    COMPLETED: "statusCompleted",
    REJECTED: "statusRejected",
    CANCELLED: "statusCancelled",
  };
  const key = keyMap[status];
  return key ? t(key) : status;
}
