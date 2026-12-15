"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Tractor, ArrowRight, CheckCircle, MapPin, Star, Map } from "lucide-react";
import { FARM_EASE, VIEWPORT_ONCE } from "@/components/motion/MotionPrimitives";
import { DEMO_FARMERS } from "@/data/demo";
import { useLanguageStore } from "@/store/languageStore";
import { useLocationStore } from "@/store/locationStore";
import { useMounted } from "@/lib/useMounted";
import { calculateDistance } from "@/lib/utils";
import type { Farmer } from "@/types/farmer";

export default function NearbyFarmersSection() {
  const mounted = useMounted();
  const [farmers, setFarmers] = useState<Farmer[]>(DEMO_FARMERS.slice(0, 3));
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const { t } = useLanguageStore();

  useEffect(() => {
    let active = true;
    fetch("/api/farmers?limit=12")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.farmers) || data.farmers.length === 0) return;
        setFarmers(data.farmers);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const nearbyFarmers = useMemo(() => {
    return farmers
      .map((farmer) => {
        const km =
          typeof farmer.latitude === "number" && typeof farmer.longitude === "number"
            ? calculateDistance(
                selectedLocation.latitude,
                selectedLocation.longitude,
                farmer.latitude,
                farmer.longitude
              )
            : undefined;
        return { farmer, km };
      })
      .sort((a, b) => (a.km ?? 999) - (b.km ?? 999))
      .slice(0, 3);
  }, [farmers, selectedLocation.latitude, selectedLocation.longitude]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-brand-light flex items-center justify-center text-brand-green">
            <Tractor className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-brand-text">
            {mounted ? t("nearbyFarmers") : "Nearby Farmers"}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/farmers?view=map"
            className="text-xs font-semibold text-brand-green hover:text-brand-dark flex items-center gap-1 group bg-brand-light/70 px-2.5 py-1 rounded-full border border-brand-green/20"
          >
            <Map className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{mounted ? t("mapView") : "Map View"}</span>
          </Link>
          <Link
            href="/farmers"
            className="text-xs font-semibold text-brand-muted hover:text-brand-dark flex items-center gap-0.5 group"
          >
            <span>{mounted ? t("viewAll") : "View All"}</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="space-y-2.5">
        {nearbyFarmers.map(({ farmer, km }, idx) => {
          const shortAddress = farmer.address?.split(",")[0] || "Karnataka";
          const distanceText = km !== undefined ? `${shortAddress} • ${km} km` : shortAddress;

          return (
            <motion.div
              key={farmer.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileTap={{ scale: 0.985 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.32, delay: idx * 0.06, ease: FARM_EASE }}
              className="bg-white rounded-2xl p-3 border border-brand-border hover:shadow-sm transition-shadow flex items-center gap-3"
            >
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-brand-light flex-shrink-0">
                <Image
                  src={
                    farmer.coverImage ||
                    farmer.profileImage ||
                    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&q=80"
                  }
                  alt={farmer.farmName}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <div className="flex items-center gap-1.5 mb-1">
                  <h3 className="text-sm font-bold text-brand-dark truncate">{farmer.farmName}</h3>
                  {farmer.verified && (
                    <CheckCircle className="w-4 h-4 text-brand-green fill-brand-green/20 flex-shrink-0" />
                  )}
                </div>

                <div className="flex items-center gap-1 text-[11px] text-brand-muted mb-1.5">
                  <MapPin className="w-3 h-3 text-brand-green flex-shrink-0" />
                  <span className="truncate">{distanceText}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5 text-[11px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{farmer.rating}</span>
                  </div>
                  <span className="text-[10px] text-brand-muted">({farmer.reviewCount} reviews)</span>
                </div>
              </div>

              <Link
                href={`/buyer/farmers/${farmer.id}`}
                className="px-3.5 py-2 rounded-xl bg-brand-light text-brand-green text-xs font-bold hover:bg-brand-green hover:text-white transition-all flex-shrink-0 text-center shadow-sm"
              >
                {mounted ? t("viewProfile") : "View Profile"}
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
