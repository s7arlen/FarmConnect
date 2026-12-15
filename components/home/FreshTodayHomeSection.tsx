"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductCard from "@/components/products/ProductCard";
import { DEMO_PRODUCTS } from "@/data/demo";
import type { Product } from "@/types/product";

export default function FreshTodayHomeSection() {
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS.slice(0, 4));

  useEffect(() => {
    let active = true;
    fetch("/api/products?limit=4")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.products) || data.products.length === 0) return;
        setProducts(
          data.products.slice(0, 4).map((p: Product & { price: string | number }) => ({
            ...p,
            price: Number(p.price),
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">Today&apos;s Fresh Harvest</h2>
        <Link
          href="/buyer/explore"
          className="text-xs sm:text-sm font-semibold text-brand-green hover:text-brand-dark flex items-center gap-1 group"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {products.map((product, idx) => (
          <ProductCard key={product.id} product={product} index={idx} />
        ))}
      </div>
    </div>
  );
}
