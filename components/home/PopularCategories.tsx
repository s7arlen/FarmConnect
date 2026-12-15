"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Leaf, ArrowRight } from "lucide-react";
import { FARM_EASE, StaggerContainer, StaggerItem } from "@/components/motion/MotionPrimitives";
import { useLanguageStore } from "@/store/languageStore";
import { useMounted } from "@/lib/useMounted";
import { DEMO_PRODUCTS } from "@/data/demo";
import type { Product } from "@/types/product";

export default function PopularCategories() {
  const mounted = useMounted();
  const { t } = useLanguageStore();
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);

  useEffect(() => {
    let active = true;
    fetch("/api/products?limit=50")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.products) && data.products.length > 0) {
          setProducts(data.products);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const countFor = (catId: string) =>
    products.filter((p) => p.category === catId && p.status !== "UNAVAILABLE").length;

  const desktopCategories = [
    {
      id: "vegetables",
      name: mounted ? t("vegetables") : "Vegetables",
      image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&q=80",
      itemCount: `${countFor("vegetables")} items`,
    },
    {
      id: "fruits",
      name: mounted ? t("fruits") : "Fruits",
      image: "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=500&q=80",
      itemCount: `${countFor("fruits")} items`,
    },
    {
      id: "grains",
      name: mounted ? t("grains") : "Grains & Pulses",
      image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80",
      itemCount: `${countFor("grains")} item${countFor("grains") === 1 ? "" : "s"}`,
    },
    {
      id: "leafy",
      name: mounted ? t("leafy") : "Leafy Greens",
      image: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=500&q=80",
      itemCount: `${countFor("leafy")} item${countFor("leafy") === 1 ? "" : "s"}`,
    },
    {
      id: "roots",
      name: mounted ? t("roots") : "Roots & Tubers",
      image: "https://images.unsplash.com/photo-1447175008436-054170c2e979?w=500&q=80",
      itemCount: "Explore",
    },
    {
      id: "dairy",
      name: mounted ? t("dairy") : "Dairy & Eggs",
      image: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=500&q=80",
      itemCount: "Explore",
    },
    {
      id: "herbs",
      name: mounted ? t("herbs") : "Herbs & Spices",
      image: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&q=80",
      itemCount: "Explore",
    },
    {
      id: "other",
      name: mounted ? t("other") : "Other Produce",
      image: "https://images.unsplash.com/photo-1515543237350-b3eea1ec8082?w=500&q=80",
      itemCount: "Explore",
    },
  ];

  const mobileCategories = desktopCategories.slice(0, 4);

  return (
    <div className="space-y-3.5">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-brand-light flex items-center justify-center text-brand-green">
            <Leaf className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-brand-text leading-tight">
              {mounted ? t("popularCategories") : "Popular Categories"}
            </h2>
          </div>
        </div>
        <Link
          href="/buyer/explore"
          className="text-xs font-semibold text-brand-green hover:text-brand-dark flex items-center gap-1 group"
        >
          <span>{mounted ? t("viewAll") : "View All"}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
        </Link>
      </div>

      {/* MOBILE / TABLET VIEW (< 1024px) */}
      <StaggerContainer className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5 lg:hidden">
        {mobileCategories.map((cat) => (
          <StaggerItem key={cat.id}>
            <motion.div whileTap={{ scale: 0.96 }} transition={{ duration: 0.15 }}>
              <Link
                href={`/buyer/explore?category=${cat.id}`}
                className="group relative block rounded-2xl overflow-hidden aspect-[4/3] bg-zinc-100 shadow-sm hover:shadow transition-shadow"
              >
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <p className="font-bold text-sm tracking-tight leading-tight">{cat.name}</p>
                  <p className="text-[10px] text-white/85 font-medium">{cat.itemCount}</p>
                </div>
              </Link>
            </motion.div>
          </StaggerItem>
        ))}
      </StaggerContainer>

      {/* DESKTOP VIEW (>= 1024px) */}
      <StaggerContainer staggerDelay={0.035} className="hidden lg:grid grid-cols-4 xl:grid-cols-8 gap-3.5 pt-1">
        {desktopCategories.map((cat) => (
          <StaggerItem key={cat.id}>
            <motion.div
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.2, ease: FARM_EASE }}
              className="h-full"
            >
              <Link
                href={`/buyer/explore?category=${cat.id}`}
                className="group h-full bg-white rounded-xl border border-slate-200/90 p-3 hover:border-brand-green hover:shadow-md transition-all duration-200 flex flex-col items-center text-center"
              >
                <div className="w-full aspect-square rounded-lg overflow-hidden relative bg-slate-50 border border-slate-100 mb-2.5">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="160px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="font-semibold text-slate-800 text-sm group-hover:text-brand-green transition-colors line-clamp-1">
                  {cat.name}
                </span>
                <span className="text-[11px] text-slate-500 font-medium mt-0.5">
                  {cat.itemCount}
                </span>
              </Link>
            </motion.div>
          </StaggerItem>
        ))}
      </StaggerContainer>
    </div>
  );
}
