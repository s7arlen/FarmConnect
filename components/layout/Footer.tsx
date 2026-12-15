import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/BrandLogo";

const FOOTER_LINKS = {
  Platform: [
    { label: "Explore Produce", href: "/explore" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "For Farmers", href: "/register?role=FARMER" },
    { label: "For Buyers", href: "/register?role=BUYER" },
  ],
  Company: [
    { label: "About Us", href: "/about" },
    { label: "Contact Us", href: "/contact" },
    { label: "Nearby Farmers", href: "/farmers" },
  ],
  Support: [
    { label: "Contact Support", href: "/contact" },
    { label: "Platform Guide", href: "/how-it-works" },
    { label: "Community", href: "/about" },
  ],
};

const MOBILE_QUICK_LINKS = [
  { label: "About", href: "/about" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Farmers", href: "/farmers" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="lg:bg-brand-dark lg:text-white lg:border-t lg:border-emerald-950/40">
      {/* Compact App-Native Micro-Footer (< 1024px) */}
      <div className="lg:hidden max-w-[440px] md:max-w-3xl mx-auto px-4 py-4 border-t border-[#E5ECE7] text-center space-y-1.5">
        <nav aria-label="Footer quick links" className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-[11px] font-medium text-[#526358]">
          {MOBILE_QUICK_LINKS.map((link, index) => (
            <React.Fragment key={link.label}>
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
          © {year} FarmConnect • Direct from local farms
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
              Connecting local family farms directly with consumers and businesses across Karnataka. Zero middlemen markup.
            </p>
          </div>

          {/* Links Columns (3 cols) */}
          {Object.entries(FOOTER_LINKS).map(([section, links]) => (
            <div key={section}>
              <h3 className="font-semibold text-xs tracking-wider uppercase text-white mb-2.5">
                {section}
              </h3>
              <ul className="space-y-1.5">
                {links.map((link) => (
                  <li key={link.label}>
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
          <p>© {year} FarmConnect. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
          </div>
          <p className="text-white/70 hidden md:block">
            Supporting verified local farmers across Karnataka
          </p>
        </div>
      </div>
    </footer>
  );
}
