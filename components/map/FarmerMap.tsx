"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { type Farmer } from "@/types/farmer";
import { DEMO_PRODUCTS } from "@/data/demo";
import { Navigation, Compass, Layers, X } from "lucide-react";
import { useLanguageStore } from "@/store/languageStore";
import { useMounted } from "@/lib/useMounted";
import { calculateDistance } from "@/lib/utils";
import { toast } from "sonner";

interface FarmerMapProps {
  farmers: Farmer[];
  selectedFarmerId?: string | null;
  onSelectFarmer?: (farmerId: string) => void;
  className?: string;
  initialCenter?: [number, number];
  initialZoom?: number;
}

const DEFAULT_CENTER: [number, number] = [12.92, 75.02];
const DEFAULT_ZOOM = 11;

function escapeHtml(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function sanitizeImageUrl(url: string | undefined): string {
  if (!url || typeof url !== "string") {
    return "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&q=80";
  }
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("/")) {
    return escapeHtml(trimmed);
  }
  return "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&q=80";
}

function createFarmIcon(isSelected: boolean) {
  return L.divIcon({
    className: "custom-leaflet-marker",
    html: `
      <div style="position: relative; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
        <div style="
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: ${isSelected ? "#28552B" : "#4D8B38"};
          box-shadow: 0 4px 14px rgba(40,85,43,0.35);
          border: 2.5px solid #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          transform: ${isSelected ? "scale(1.2)" : "scale(1)"};
        ">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
            <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
          </svg>
        </div>
        <div style="
          position: absolute;
          bottom: -4px;
          width: 8px;
          height: 8px;
          background: ${isSelected ? "#28552B" : "#4D8B38"};
          transform: rotate(45deg);
          border-right: 2px solid white;
          border-bottom: 2px solid white;
        "></div>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 42],
    popupAnchor: [0, -40],
  });
}

function createUserIcon() {
  return L.divIcon({
    className: "custom-user-marker",
    html: `
      <div style="position: relative; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;">
        <div style="
          position: absolute;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: rgba(59, 130, 246, 0.25);
        "></div>
        <div style="
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #2563EB;
          border: 2.5px solid #ffffff;
          box-shadow: 0 2px 6px rgba(37,99,235,0.4);
        "></div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function FarmerMap({
  farmers,
  selectedFarmerId,
  onSelectFarmer,
  className = "",
  initialCenter = DEFAULT_CENTER,
  initialZoom = DEFAULT_ZOOM,
}: FarmerMapProps) {
  const router = useRouter();
  const mounted = useMounted();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const circleRef = useRef<L.Circle | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const onSelectFarmerRef = useRef(onSelectFarmer);
  onSelectFarmerRef.current = onSelectFarmer;

  const [activeRadius, setActiveRadius] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const { t } = useLanguageStore();

  const visibleFarmers = useMemo(() => {
    if (!activeRadius) return farmers;
    const center = userLocation || initialCenter;
    return farmers.filter((f) => {
      if (f.latitude == null || f.longitude == null) return false;
      return calculateDistance(center[0], center[1], f.latitude, f.longitude) <= activeRadius;
    });
  }, [farmers, activeRadius, userLocation, initialCenter]);

  // Initialize Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);
    mapInstanceRef.current = map;

    return () => {
      try {
        map.stop();
        map.off();
        map.remove();
      } catch {
        // Ignore teardown errors if DOM node already detached
      }
      mapInstanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync markers whenever visibleFarmers changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    visibleFarmers.forEach((farmer) => {
      if (farmer.latitude == null || farmer.longitude == null) return;

      const isSelected = farmer.id === selectedFarmerId;
      const marker = L.marker([farmer.latitude, farmer.longitude], {
        icon: createFarmIcon(isSelected),
        title: farmer.farmName,
      });

      const farmProducts = DEMO_PRODUCTS.filter((p) => p.farmerId === farmer.id)
        .slice(0, 3)
        .map((p) => escapeHtml(p.name))
        .join(", ");

      const safeFarmName = escapeHtml(farmer.farmName);
      const safeAddress = escapeHtml(farmer.address);
      const safeFarmerId = encodeURIComponent(farmer.id);
      const safeImage = sanitizeImageUrl(farmer.coverImage || farmer.profileImage);

      const popupContent = document.createElement("div");
      popupContent.style.minWidth = "230px";
      popupContent.style.maxWidth = "280px";
      popupContent.style.fontFamily = "inherit";
      popupContent.innerHTML = `
        <div style="border-radius: 12px; overflow: hidden; padding: 2px;">
          <div style="position: relative; height: 90px; border-radius: 8px; overflow: hidden; margin-bottom: 8px; background: #E8F4D9;">
            <img src="${safeImage}"
                 style="width: 100%; height: 100%; object-fit: cover;"
                 alt="${safeFarmName}"/>
            ${
              farmer.verified
                ? `<span style="position: absolute; top: 6px; right: 6px; background: rgba(255,255,255,0.92); backdrop-filter: blur(4px); font-size: 10px; font-weight: 700; color: #4D8B38; padding: 2px 7px; border-radius: 999px; display: inline-flex; align-items: center; gap: 3px; box-shadow: 0 1px 4px rgba(0,0,0,0.1);">✓ Verified Farm</span>`
                : ""
            }
          </div>
          <h4 style="margin: 0 0 2px 0; font-size: 14px; font-weight: 700; color: #1c261c; line-height: 1.2;">
            ${safeFarmName}
          </h4>
          <p style="margin: 0 0 6px 0; font-size: 11px; color: #64748b;">
            ${safeAddress}
          </p>
          <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 8px;">
            <span style="background: #FEF3C7; color: #B45309; font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 5px;">
              ★ ${Number(farmer.rating).toFixed(1)}
            </span>
            <span style="font-size: 10px; color: #64748b;">(${farmer.reviewCount} reviews)</span>
          </div>
          ${
            farmProducts
              ? `<div style="font-size: 11px; color: #334155; margin-bottom: 10px; line-height: 1.3;">
                  <strong>Harvest:</strong> ${farmProducts}
                </div>`
              : ""
          }
          <a href="/buyer/farmers/${safeFarmerId}"
             data-farmer-nav="/buyer/farmers/${safeFarmerId}"
             style="display: block; width: 100%; text-align: center; background: #4D8B38; color: white; padding: 7px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; text-decoration: none; box-shadow: 0 2px 6px rgba(77,139,56,0.3);">
            View Farm &amp; Harvest →
          </a>
        </div>
      `;

      const navLink = popupContent.querySelector<HTMLAnchorElement>("[data-farmer-nav]");
      if (navLink) {
        navLink.addEventListener("click", (ev) => {
          ev.preventDefault();
          const target = navLink.getAttribute("data-farmer-nav");
          if (target) router.push(target);
        });
      }

      marker.bindPopup(popupContent, {
        className: "custom-farm-popup",
        maxWidth: 290,
      });

      marker.on("click", () => {
        onSelectFarmerRef.current?.(farmer.id);
      });

      marker.addTo(map);
      markersRef.current[farmer.id] = marker;
    });

    const validCoords = visibleFarmers
      .filter((f) => f.latitude != null && f.longitude != null)
      .map((f) => [f.latitude!, f.longitude!] as [number, number]);

    if (validCoords.length > 0 && !selectedFarmerId && !activeRadius) {
      map.fitBounds(L.latLngBounds(validCoords), {
        padding: [50, 50],
        maxZoom: 13,
        animate: false,
      });
    }
  }, [visibleFarmers, router, activeRadius, selectedFarmerId]);

  // Update selected icon and focus without recreating all markers
  useEffect(() => {
    Object.entries(markersRef.current).forEach(([id, marker]) => {
      marker.setIcon(createFarmIcon(id === selectedFarmerId));
    });

    if (!selectedFarmerId || !mapInstanceRef.current) return;
    const marker = markersRef.current[selectedFarmerId];
    if (marker) {
      mapInstanceRef.current.setView(marker.getLatLng(), 14, { animate: true });
      marker.openPopup();
    }
  }, [selectedFarmerId]);

  const applyRadius = (radiusKm: number | null, centerCoords?: [number, number]) => {
    setActiveRadius(radiusKm);
    const map = mapInstanceRef.current;
    if (!map) return;

    if (circleRef.current) {
      circleRef.current.remove();
      circleRef.current = null;
    }

    if (!radiusKm) return;

    const center = centerCoords || userLocation || initialCenter;
    circleRef.current = L.circle(center, {
      radius: radiusKm * 1000,
      color: "#4D8B38",
      weight: 1.5,
      opacity: 0.8,
      fillColor: "#4D8B38",
      fillOpacity: 0.08,
      dashArray: "4, 6",
    }).addTo(map);

    map.fitBounds(circleRef.current.getBounds(), { padding: [30, 30] });
  };

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    if (!mapInstanceRef.current) return;
    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);

        const map = mapInstanceRef.current;
        if (!map) return;

        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng(coords);
        } else {
          userMarkerRef.current = L.marker(coords, {
            icon: createUserIcon(),
            title: "Your Location",
          }).addTo(map);
        }

        map.setView(coords, 12, { animate: true });
        applyRadius(activeRadius || 15, coords);
      },
      () => {
        setIsLocating(false);
        toast.info("Location permission unavailable. Showing regional Bantwal cluster.");
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView(DEFAULT_CENTER, 12, { animate: true });
        }
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const resetView = () => {
    if (!mapInstanceRef.current) return;
    setActiveRadius(null);
    if (circleRef.current) {
      circleRef.current.remove();
      circleRef.current = null;
    }
    const validCoords = farmers
      .filter((f) => f.latitude != null && f.longitude != null)
      .map((f) => [f.latitude!, f.longitude!] as [number, number]);
    if (validCoords.length > 0) {
      mapInstanceRef.current.fitBounds(L.latLngBounds(validCoords), { padding: [40, 40] });
    } else {
      mapInstanceRef.current.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    }
  };

  return (
    <div className={`relative z-0 w-full rounded-2xl overflow-hidden border border-brand-border shadow-sm bg-zinc-100 ${className}`}>
      <div ref={mapContainerRef} className="w-full h-full min-h-[480px] lg:min-h-[620px] z-0" />

      {/* Floating Top Controls Toolbar */}
      <div className="absolute top-3 left-3 right-3 sm:right-auto z-10 flex flex-wrap items-center gap-2 pointer-events-none">
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={isLocating}
          className="pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-brand-border text-brand-dark hover:bg-brand-light text-xs font-bold shadow-md transition-all active:scale-95"
          aria-label="Locate my position on map"
        >
          <Navigation className={`w-3.5 h-3.5 text-blue-600 ${isLocating ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>{isLocating ? "Locating..." : mounted ? t("locateMe") : "My Location"}</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-white/95 backdrop-blur-md border border-brand-border shadow-md">
          <span className="text-[10px] font-bold text-brand-muted uppercase px-2 tracking-wider flex items-center gap-1">
            <Compass className="w-3 h-3 text-brand-green" aria-hidden="true" />
            {mounted ? t("radiusKm") : "Radius"}:
          </span>
          {[5, 15, 30].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => applyRadius(activeRadius === r ? null : r)}
              aria-pressed={activeRadius === r}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                activeRadius === r
                  ? "bg-brand-green text-white shadow-sm"
                  : "text-brand-text hover:bg-brand-light"
              }`}
            >
              {r} km
            </button>
          ))}
          {activeRadius && (
            <button
              type="button"
              onClick={() => applyRadius(null)}
              aria-label="Clear radius filter"
              className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={resetView}
          className="pointer-events-auto flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-brand-border text-brand-muted hover:text-brand-dark text-xs font-semibold shadow-md transition-all"
          aria-label="Reset map view"
        >
          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      {/* Floating Bottom Left Badge — Farm Count */}
      <div className="absolute bottom-3 left-3 z-10 pointer-events-none">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-md border border-brand-border text-brand-dark text-xs font-bold shadow-md">
          <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse" aria-hidden="true" />
          <span>
            {visibleFarmers.length} {mounted ? t("farmsFound") : "farmers located in your area"}
          </span>
        </div>
      </div>
    </div>
  );
}
