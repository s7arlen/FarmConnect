"use client";

import { useEffect, useState } from "react";

/**
 * Returns true after client mount so persisted Zustand values never mismatch SSR HTML.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted;
}
