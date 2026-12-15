"use client";

import React, { useEffect, useState } from "react";
import { MapPin, ChevronDown, Check, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";
import { FARM_CLUSTER_LOCATIONS, useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";

export default function LocationSelector() {
  const mounted = useMounted();
  const [open, setOpen] = useState(false);
  const selected = useLocationStore((s) => s.selectedLocation);
  const setSelected = useLocationStore((s) => s.setLocation);

  const activeLocation = mounted ? selected : FARM_CLUSTER_LOCATIONS[0];

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white border border-brand-border text-left shadow-sm hover:bg-brand-cream/80 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-brand-light flex items-center justify-center flex-shrink-0 text-brand-green">
            <MapPin className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          </div>
          <div className="truncate">
            <p className="text-[10px] uppercase font-bold tracking-wider text-brand-muted">Delivering Near</p>
            <p className="text-xs font-semibold text-brand-text truncate">
              {activeLocation.name} <span className="text-brand-muted font-normal">• {activeLocation.distance}</span>
            </p>
          </div>
        </div>
        <ChevronDown
          className={cn("w-4 h-4 text-brand-muted flex-shrink-0 transition-transform duration-200", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            role="listbox"
            aria-label="Select farm cluster"
            className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-2xl border border-brand-border shadow-xl p-3 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-brand-border px-1">
              <span className="text-xs font-bold text-brand-dark flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-brand-green" aria-hidden="true" />
                Select Farm Cluster
              </span>
              <span className="text-[10px] text-brand-muted">Karnataka</span>
            </div>
            <div className="space-y-1">
              {FARM_CLUSTER_LOCATIONS.map((loc) => {
                const isCurrent = loc.name === activeLocation.name;
                return (
                  <button
                    key={loc.name}
                    type="button"
                    role="option"
                    aria-selected={isCurrent}
                    onClick={() => {
                      setSelected(loc);
                      setOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors text-left",
                      isCurrent
                        ? "bg-brand-light text-brand-green font-semibold"
                        : "text-brand-text hover:bg-brand-cream"
                    )}
                  >
                    <span className="truncate">{loc.name}</span>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                      <span className="text-[10px] text-brand-muted">{loc.distance}</span>
                      {isCurrent && <Check className="w-3.5 h-3.5 text-brand-green" aria-hidden="true" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
