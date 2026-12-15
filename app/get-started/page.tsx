"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Handshake, Sprout } from "lucide-react";
import { FARM_EASE } from "@/components/motion/MotionPrimitives";

function FarmerHatIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 9h16" />
      <path d="M7 9l1.1-3.8A2 2 0 0 1 10 3.8h4a2 2 0 0 1 1.9 1.4L17 9" />
      <circle cx="12" cy="13.2" r="2.6" />
      <path d="M6.8 20.5c.6-2.5 2.7-4 5.2-4s4.6 1.5 5.2 4" />
    </svg>
  );
}

const VALUE_ROWS = [
  {
    id: "discover",
    title: "Discover local produce",
    subtitle: "Explore fresh daily harvests from nearby farms",
    icon: Sprout,
  },
  {
    id: "direct",
    title: "Buy directly from farmers",
    subtitle: "Direct from growers straight to your table",
    icon: FarmerHatIcon,
  },
  {
    id: "community",
    title: "Support your community",
    subtitle: "Empower local agricultural families",
    icon: Handshake,
  },
] as const;

export default function WelcomePage() {
  const router = useRouter();

  function handleGuestExplore() {
    document.cookie =
      "farmconnect_visited=1; path=/; max-age=31536000; SameSite=Lax";
    router.push("/?guest=1");
  }

  return (
    <div className="relative min-h-dvh w-full bg-[#0E261A] text-white overflow-x-hidden flex flex-col justify-between selection:bg-[#43A047] selection:text-white">
      {/* Upper Hero Crop Photography (~60% viewport height) with Seamless Deep Forest Gradient */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[62dvh] sm:h-[64dvh] z-0 overflow-hidden">
        <Image
          src="/images/lush-crops-sunrise.jpg"
          alt="Sunlit green young crop leaves growing in rich dark soil"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_42%]"
        />
        {/* Top subtle contrast scrim for nav legibility */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/35 via-black/10 to-transparent" />
        {/* Seamless fade from transparent into deep forest-green base (#0E261A) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(14,38,26,0) 28%, rgba(14,38,26,0.58) 64%, rgba(18,43,29,0.92) 86%, #0E261A 100%)",
          }}
        />
      </div>

      {/* Subtle ambient glow on lower base */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[45dvh] z-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(14,38,26,0) 0%, #122B1D 45%, #0E261A 100%)",
        }}
      />

      {/* Top Navigation Overlay */}
      <header className="relative z-10 w-full max-w-[440px] lg:max-w-5xl mx-auto px-5 sm:px-6 pt-[max(env(safe-area-inset-top),1.25rem)] pb-2 flex items-center justify-between">
        <Link
          href="/?guest=1"
          aria-label="FarmConnect Home"
          className="inline-flex items-center gap-3 group rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
        >
          <span className="w-10 h-10 rounded-xl bg-white shadow-md flex items-center justify-center overflow-hidden p-0.5 flex-shrink-0 group-hover:scale-105 transition-transform">
            <Image
              src="/icons/leaf-pin-white.png"
              alt=""
              width={40}
              height={40}
              priority
              className="w-full h-full object-contain"
            />
          </span>
          <span className="text-xl font-bold tracking-tight text-white drop-shadow-sm">
            FarmConnect
          </span>
        </Link>

        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors group"
        >
          <span>Log in</span>
          <ArrowRight
            className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
            aria-hidden="true"
          />
        </Link>
      </header>

      {/* Main Content Stack (Anchored over Gradient Transition) */}
      <main className="relative z-10 w-full max-w-[440px] mx-auto px-5 pt-28 sm:pt-32 pb-[max(env(safe-area-inset-bottom),1.75rem)] flex flex-col justify-end flex-1">
        {/* Hero Copy */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: FARM_EASE }}
          className="text-left"
        >
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-white drop-shadow-sm">
            Fresh food.
            <br />
            Local roots.
          </h1>
          <p className="text-white/90 text-base leading-relaxed mt-2">
            Connect directly with nearby farmers for daily harvest produce.
          </p>
        </motion.div>

        {/* Frosted-Glass Value Proposition Card */}
        <motion.section
          aria-label="FarmConnect highlights"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: FARM_EASE }}
          className="mt-5 rounded-2xl bg-white/[0.08] backdrop-blur-lg border border-white/15 px-5 py-1.5 shadow-xl"
        >
          <div className="divide-y divide-white/10">
            {VALUE_ROWS.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.id}
                  className="flex items-center gap-3.5 py-3.5"
                >
                  <div className="w-[42px] h-[42px] rounded-full bg-[#4CAF50]/20 border border-[#4CAF50] flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold text-white leading-snug">
                      {row.title}
                    </h2>
                    <p className="text-white/70 text-sm leading-snug mt-0.5">
                      {row.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Bottom Call-to-Action Area */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14, ease: FARM_EASE }}
          className="mt-5 flex flex-col items-center"
        >
          <Link
            href="/get-started/roles"
            className="w-full py-4 rounded-xl bg-[#43A047] hover:bg-[#388E3C] active:scale-[0.985] text-white font-semibold text-base shadow-lg transition flex items-center justify-center gap-2 group"
          >
            <span>Get Started</span>
            <ArrowRight
              className="w-5 h-5 group-hover:translate-x-1 transition-transform"
              aria-hidden="true"
            />
          </Link>

          <button
            type="button"
            onClick={handleGuestExplore}
            className="text-white/85 hover:text-white text-sm underline underline-offset-4 mt-4 cursor-pointer transition-colors"
          >
            Explore as a guest
          </button>
        </motion.div>
      </main>
    </div>
  );
}
