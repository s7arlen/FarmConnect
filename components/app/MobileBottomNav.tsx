"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MobileNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
  badgeClassName?: string;
  showZeroBadge?: boolean;
  exact?: boolean;
}

interface MobileBottomNavProps {
  items: MobileNavItem[];
}

export default function MobileBottomNav({ items }: MobileBottomNavProps) {
  const rawPathname = usePathname();
  const pathname = rawPathname === "/explore" ? "/buyer/explore" : rawPathname;

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-brand-border shadow-lg transition-all"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="flex items-center justify-around h-16 max-w-md mx-auto px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));

          return (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex-1 flex flex-col items-center justify-center py-1 px-1 transition-all duration-200 motion-reduce:transition-none select-none group",
                isActive ? "text-[#1B5E20]" : "text-gray-500 hover:text-gray-900"
              )}
            >
              {/* Active Pill Indicator */}
              <motion.div
                whileTap={{ scale: 0.92 }}
                className={cn(
                  "relative z-0 flex items-center justify-center w-12 h-7 rounded-full transition-colors duration-200",
                  !isActive && "group-hover:bg-[#E8F3EA]/60"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#E8F3EA] -z-10"
                  />
                )}
                <Icon
                  className={cn(
                    "w-5 h-5 transition-transform duration-200",
                    isActive ? "scale-110 stroke-[2.2]" : "stroke-[1.8]"
                  )}
                />
                {/* Badge (e.g. cart items count) */}
                {item.badge !== undefined && (item.showZeroBadge || item.badge !== 0) && (
                  <motion.span
                    key={String(item.badge)}
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                    className={cn(
                      "absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white",
                      item.badgeClassName || "bg-[#388E3C]"
                    )}
                  >
                    {item.badge}
                  </motion.span>
                )}
              </motion.div>

              {/* Label */}
              <span
                className={cn(
                  "text-[10px] mt-0.5 tracking-tight transition-colors truncate max-w-full",
                  isActive ? "font-bold text-[#1B5E20]" : "font-medium text-gray-500"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
