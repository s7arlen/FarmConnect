"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ShoppingCart,
  Tractor,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";

const ROLES = [
  {
    id: "BUYER",
    title: "Individual Buyer",
    shortTitle: "Buyer",
    icon: ShoppingCart,
    subtitle: "Fresh local produce directly for your home & family",
    href: "/register?role=BUYER",
  },
  {
    id: "FARMER",
    title: "Farmer / Producer",
    shortTitle: "Farmer",
    icon: Tractor,
    subtitle: "List harvests, set your prices, and keep 100% of earnings",
    href: "/register?role=FARMER",
  },
  {
    id: "BULK_BUYER",
    title: "Bulk Commercial Buyer",
    shortTitle: "Bulk Buyer",
    icon: Building2,
    subtitle: "Procure produce at scale for restaurants, hotels & markets",
    href: "/register?role=BULK_BUYER",
  },
] as const;

function TopographicHeaderArt() {
  return (
    <svg
      viewBox="0 0 430 230"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="pointer-events-none select-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="sunrise-glow" cx="68%" cy="62%" r="48%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1B5E20" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sun-disc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Deep emerald base */}
      <rect width="430" height="230" fill="#1B5E20" />
      <rect width="430" height="230" fill="url(#sunrise-glow)" />

      {/* Subtle topographic contour lines (upper left & backdrop) */}
      <g stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.2">
        <path d="M-20 45C35 28 72 68 128 48C178 30 210 62 248 44" />
        <path d="M-30 72C28 52 74 96 135 72C186 52 214 82 260 64" />
        <path d="M-25 102C32 82 86 116 146 95C192 78 220 98 272 86" />
        <circle cx="52" cy="18" r="38" />
        <circle cx="52" cy="18" r="62" />
        <circle cx="52" cy="18" r="88" />
      </g>

      {/* Sunburst radiating concentric arcs */}
      <g stroke="#FBBF24" strokeOpacity="0.22" strokeWidth="1.2">
        <circle cx="292" cy="146" r="56" />
        <circle cx="292" cy="146" r="76" />
        <circle cx="292" cy="146" r="98" />
        <line x1="292" y1="28" x2="292" y2="54" />
        <line x1="234" y1="54" x2="250" y2="74" />
        <line x1="350" y1="54" x2="334" y2="74" />
        <line x1="196" y1="100" x2="220" y2="112" />
        <line x1="388" y1="100" x2="364" y2="112" />
      </g>

      {/* Harvest-gold rising sun */}
      <circle cx="292" cy="146" r="44" fill="url(#sun-disc)" />

      {/* Rolling layered green hills with contour ridges */}
      <path
        d="M-10 156C65 112 165 116 250 158C316 190 380 176 440 144V235H-10V156Z"
        fill="#246B29"
      />
      <path
        d="M-10 172C68 134 152 142 232 178C302 208 378 190 440 162"
        stroke="#86EFAC"
        strokeOpacity="0.16"
        strokeWidth="1.2"
      />
      <path
        d="M170 184C244 134 342 124 440 164V235H170V184Z"
        fill="#164A1B"
      />
      <path
        d="M188 196C262 152 346 146 438 180"
        stroke="#86EFAC"
        strokeOpacity="0.18"
        strokeWidth="1.2"
      />
      <path
        d="M-10 198C88 164 188 174 286 212H-10V198Z"
        fill="#144718"
      />

      {/* Delicate outline botanical leaf sprigs on left & right */}
      <g stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
        {/* Left sprig */}
        <path d="M12 195C28 162 52 140 78 124" />
        <path d="M24 176C14 166 14 152 24 144C34 150 36 164 24 176Z" />
        <path d="M38 158C52 158 64 150 68 138C54 136 42 146 38 158Z" />
        <path d="M54 140C48 126 52 114 64 108C70 120 68 132 54 140Z" />
        {/* Right sprig */}
        <path d="M418 192C400 162 378 142 352 128" />
        <path d="M402 170C412 160 412 146 402 138C392 144 390 158 402 170Z" />
        <path d="M386 152C372 152 360 144 356 132C370 130 382 140 386 152Z" />
      </g>
    </svg>
  );
}

export default function RoleSelectionPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<string>("BUYER");

  function handleContinue() {
    const role = ROLES.find((r) => r.id === selectedRole);
    if (role) {
      router.push(role.href);
    }
  }

  function handleGuestExplore() {
    document.cookie =
      "farmconnect_visited=1; path=/; max-age=31536000; SameSite=Lax";
    router.push("/?guest=1");
  }

  const currentRole = ROLES.find((r) => r.id === selectedRole);

  return (
    <div className="min-h-dvh w-full bg-[#F8FAF8] sm:py-6 flex flex-col justify-center selection:bg-[#1B5E20] selection:text-white">
      {/* Mobile-First Full-Bleed Sheet, Centered Max-430px on Desktop */}
      <div className="w-full sm:max-w-[430px] mx-auto bg-white min-h-dvh sm:min-h-[760px] sm:rounded-[32px] sm:border sm:border-[#DCE5DF] sm:shadow-xl flex flex-col overflow-hidden">
        {/* Topographic Emerald & Harvest-Gold Header (~30%) */}
        <header className="relative h-[220px] sm:h-[230px] w-full bg-[#1B5E20] flex flex-col justify-start overflow-hidden flex-shrink-0">
          <TopographicHeaderArt />

          {/* Overlay Nav Row */}
          <div className="relative z-10 px-5 pt-[max(env(safe-area-inset-top),1.25rem)] flex items-center justify-between gap-2">
            <Link
              href="/get-started"
              aria-label="Back to welcome page"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </Link>

            <div className="flex items-center gap-2 min-w-0">
              <span className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center p-1 overflow-hidden flex-shrink-0">
                <Image
                  src="/icons/leaf-pin-white.png"
                  alt=""
                  width={32}
                  height={32}
                  priority
                  className="w-full h-full object-contain"
                />
              </span>
              <span className="font-bold text-[17px] tracking-tight text-white truncate">
                FarmConnect
              </span>
            </div>

            <Link
              href="/login"
              className="rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 px-4 py-1.5 text-xs font-semibold text-white transition-colors flex-shrink-0"
            >
              Log in
            </Link>
          </div>
        </header>

        {/* Floating White Sheet (~70%) */}
        <main className="relative z-10 -mt-6 flex-1 bg-white rounded-t-[28px] px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.75rem)] flex flex-col justify-between">
          <div>
            {/* Step Progress */}
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B5E20]">
                Step 1 of 2
              </span>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-6 h-1.5 rounded-full bg-[#1B5E20]" />
                <span className="w-6 h-1.5 rounded-full bg-[#E2E8F0]" />
              </div>
            </div>

            <h1 className="text-[26px] font-bold text-[#122B1D] tracking-tight leading-tight">
              How will you participate?
            </h1>
            <p className="text-[13px] text-[#526358] mt-1.5 leading-relaxed">
              Select an account type to customize your marketplace experience.
            </p>

            {/* Interactive Role Cards */}
            <div
              className="mt-5 space-y-3.5"
              role="radiogroup"
              aria-label="Choose your account type"
            >
              {ROLES.map((role, idx) => {
                const Icon = role.icon;
                const isSelected = selectedRole === role.id;

                return (
                  <motion.button
                    key={role.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedRole(role.id)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.26,
                      delay: idx * 0.05,
                      ease: FARM_EASE,
                    }}
                    whileTap={{ scale: 0.99 }}
                    className={cn(
                      "w-full text-left p-4 rounded-2xl transition-all cursor-pointer select-none flex items-center justify-between gap-3.5",
                      isSelected
                        ? "border-2 border-[#1B5E20] bg-[#F3F9F4] shadow-xs"
                        : "border border-[#E5ECE7] bg-white hover:border-[#1B5E20]/35 hover:bg-[#FAFDFB]"
                    )}
                  >
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <div
                        className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                          isSelected
                            ? "bg-[#1B5E20] text-white"
                            : "bg-[#E8F3EA] text-[#1B5E20]"
                        )}
                      >
                        <Icon className="w-5 h-5 stroke-[2]" aria-hidden="true" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h2 className="text-[15px] font-bold text-[#122B1D] tracking-tight leading-snug">
                          {role.title}
                        </h2>
                        <p className="text-xs text-[#526358] mt-0.5 leading-snug">
                          {role.subtitle}
                        </p>
                      </div>
                    </div>

                    {/* Right Radio Checkmark Indicator */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all",
                        isSelected
                          ? "bg-[#1B5E20] text-white"
                          : "border-2 border-[#DCE5DF] bg-white"
                      )}
                    >
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                      )}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Primary CTA & Guest Link */}
          <div className="pt-6 space-y-4">
            <button
              type="button"
              onClick={handleContinue}
              className="w-full rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.99] text-white font-semibold text-[15px] py-4 flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <span>Continue as {currentRole?.shortTitle}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={handleGuestExplore}
                className="text-sm font-medium text-[#1B5E20] hover:text-[#144718] underline underline-offset-4 transition-colors cursor-pointer"
              >
                Skip and explore as guest
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
