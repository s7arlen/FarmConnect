"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useTranslation } from "@/store/languageStore";

export default function Footer() {
  const year = new Date().getFullYear();
  const { t } = useTranslation();

  const footerColumns = [
    {
      title: t("footerPlatform"),
      links: [
        { label: t("exploreProduce"), href: "/explore" },
        { label: t("howItWorks"), href: "/how-it-works" },
        { label: t("footerForFarmers"), href: "/register?role=FARMER" },
        { label: t("footerForBuyers"), href: "/register?role=BUYER" },
      ],
    },
    {
      title: t("footerCompany"),
      links: [
        { label: t("footerAboutUs"), href: "/about" },
        { label: t("footerContactUs"), href: "/contact" },
        { label: t("nearbyFarmersNav"), href: "/farmers" },
      ],
    },
    {
      title: t("footerSupport"),
      links: [
        { label: t("footerContactSupport"), href: "/contact" },
        { label: t("footerPlatformGuide"), href: "/how-it-works" },
        { label: t("footerCommunity"), href: "/about" },
      ],
    },
  ];

  const mobileQuickLinks = [
    { label: t("about"), href: "/about" },
    { label: t("howItWorks"), href: "/how-it-works" },
    { label: t("farmers"), href: "/farmers" },
    { label: t("contact"), href: "/contact" },
    { label: t("privacy"), href: "/privacy" },
    { label: t("terms"), href: "/terms" },
  ];

  return (
    <footer className="lg:bg-brand-dark lg:text-white lg:border-t lg:border-emerald-950/40">
      {/* Compact App-Native Micro-Footer (< 1024px) */}
      <div className="lg:hidden max-w-[440px] md:max-w-3xl mx-auto px-4 py-4 border-t border-[#E5ECE7] text-center space-y-1.5">
        <nav aria-label="Footer quick links" className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-[11px] font-medium text-[#526358]">
          {mobileQuickLinks.map((link, index) => (
            <React.Fragment key={link.href}>
              {index > 0 && (
                <span aria-hidden="true" className="text-[#CBD5CE]">
                  •
                </span>
              )}
              <Link
                href={link.href}
                className="hover:text-[#1B5E20] transition-colors"
              >
                {link.label}
              </Link>
            </React.Fragment>
          ))}
        </nav>
        <p className="text-[11px] text-[#6B7C72]">
          © {year} FarmConnect • {t("footerMobileTagline")}
        </p>
      </div>

      {/* Full 5-Column Desktop Footer (>= 1024px) */}
      <div className="hidden lg:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Top 5-Column Grid (Brand 2 cols + 3 Link cols) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-8 mb-6">
          {/* Brand (2 cols) */}
          <div className="sm:col-span-2 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              <BrandLogo size="xs" />
              <span className="font-bold text-base tracking-tight">FarmConnect</span>
            </Link>
            <p className="text-white/80 text-xs sm:text-sm leading-relaxed max-w-sm">
              {t("footerDescription")}
            </p>
          </div>

          {/* Links Columns (3 cols) */}
          {footerColumns.map((col) => (
            <div key={col.title}>
              <h3 className="font-semibold text-xs tracking-wider uppercase text-white mb-2.5">
                {col.title}
              </h3>
              <ul className="space-y-1.5">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-white/75 hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/15 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-white/75">
          <p>© {year} FarmConnect. {t("footerRightsReserved")}</p>
          <div className="flex items-center gap-3">
            <Link href="/privacy" className="hover:text-white transition-colors">
              {t("footerPrivacyPolicy")}
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              {t("footerTermsOfService")}
            </Link>
          </div>
          <p className="text-white/70 hidden md:block">
            {t("footerTaglineBottom")}
          </p>
        </div>
      </div>
    </footer>
  );
}
