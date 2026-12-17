"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import ShopFirstProductCard from "@/components/home/ShopFirstProductCard";
import { useTranslation } from "@/store/languageStore";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";

type ValueAddedFilterId = "all" | "honey" | "jaggery" | "ghee" | "pickles";

const VALUE_ADDED_FILTERS: Array<{
  id: ValueAddedFilterId;
  keywords: string[];
}> = [
  { id: "all", keywords: [] },
  { id: "honey", keywords: ["honey", "jenu", "shahad"] },
  { id: "jaggery", keywords: ["jaggery", "bella", "gud"] },
  { id: "ghee", keywords: ["ghee", "tuppa", "bilona"] },
  { id: "pickles", keywords: ["pickle", "uppinakayi", "achaar"] },
];

interface ValueAddedProductsSectionProps {
  products: Product[];
}

export default function ValueAddedProductsSection({
  products,
}: ValueAddedProductsSectionProps) {
  const { t } = useTranslation();
  const [activeFilter, setActiveFilter] = useState<ValueAddedFilterId>("all");

  const filterLabels: Record<ValueAddedFilterId, string> = {
    all: t("allLabel"),
    honey: t("honey"),
    jaggery: t("jaggery"),
    ghee: t("ghee"),
    pickles: t("pickles"),
  };

  const filteredProducts = useMemo(() => {
    const filterObj = VALUE_ADDED_FILTERS.find((f) => f.id === activeFilter);
    if (!filterObj || filterObj.id === "all") {
      return products;
    }
    return products.filter((product) => {
      const haystack = `${product.name} ${product.description || ""}`.toLowerCase();
      return filterObj.keywords.some((kw) => haystack.includes(kw));
    });
  }, [products, activeFilter]);

  if (products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="value-added-section-heading"
      className="pt-3"
    >
      <div className="rounded-3xl bg-gradient-to-br from-[#FFFDF7] via-white to-[#F7FAF5] border border-[#EAE2CE] p-4 sm:p-6 shadow-xs">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-[11px] font-bold uppercase tracking-wider px-3 py-1">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              <span>
                {t("smallBatchLabel")} • {t("farmCraftedBadge")}
              </span>
            </span>

            <h2
              id="value-added-section-heading"
              className="text-xl sm:text-2xl font-bold text-[#122B1D] tracking-tight mt-2.5"
            >
              {t("valueAddedSectionTitle")}
            </h2>
            <p className="text-xs sm:text-sm text-[#526358] mt-1 max-w-2xl">
              {t("valueAddedSectionSubtitle")}
            </p>
          </div>

          <Link
            href="/buyer/explore?category=value-added"
            className="text-sm font-semibold text-[#1B5E20] hover:underline inline-flex items-center gap-1 whitespace-nowrap flex-shrink-0 self-start sm:self-end"
          >
            <span>{t("seeAll")}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Sub-category Filter Chips */}
        <div
          role="group"
          aria-label="Filter value-added products by type"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-4 pb-1"
        >
          {VALUE_ADDED_FILTERS.map((filter) => {
            const isSelected = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveFilter(filter.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all flex-shrink-0 cursor-pointer border",
                  isSelected
                    ? "bg-[#92400E] text-white border-[#92400E] shadow-xs"
                    : "bg-white text-[#122B1D] border-[#E5DEC9] hover:border-[#B45309]/60"
                )}
              >
                {isSelected && (
                  <Check className="w-3.5 h-3.5 stroke-[2.6]" aria-hidden="true" />
                )}
                <span>{filterLabels[filter.id]}</span>
              </button>
            );
          })}
        </div>

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 mt-4">
            {filteredProducts.map((product, index) => (
              <ShopFirstProductCard
                key={product.id}
                product={product}
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E5ECE7] p-6 text-center space-y-2 mt-4">
            <p className="text-sm font-semibold text-[#122B1D]">
              {t("noValueAddedMatches")}
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className="inline-flex items-center justify-center rounded-full bg-[#1B5E20] text-white text-xs font-semibold px-4 py-2 hover:bg-[#144718] transition-colors cursor-pointer"
            >
              {t("showAllProduce")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
