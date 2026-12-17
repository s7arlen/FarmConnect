"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Apple,
  ArrowRight,
  Check,
  Clock,
  Flame,
  Leaf,
  Loader2,
  Milk,
  Plus,
  Sparkles,
  Sprout,
  Sun,
  Tractor,
  Wheat,
} from "lucide-react";
import TopographicEmeraldHeader from "@/components/home/TopographicEmeraldHeader";
import { productSchema, type ProductInput } from "@/lib/validations";
import { cn, validateImageFile } from "@/lib/utils";
import { toast } from "sonner";

const HARVEST_CATEGORIES = [
  {
    id: "vegetables",
    label: "Vegetables",
    icon: Leaf,
    defaultPhoto:
      "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&q=80",
  },
  {
    id: "fruits",
    label: "Fruits",
    icon: Apple,
    defaultPhoto:
      "https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=600&q=80",
  },
  {
    id: "grains",
    label: "Grains",
    icon: Wheat,
    defaultPhoto:
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80",
  },
  {
    id: "herbs",
    label: "Spices",
    icon: Flame,
    defaultPhoto:
      "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&q=80",
  },
  {
    id: "dairy",
    label: "Dairy",
    icon: Milk,
    defaultPhoto: "/images/categories/dairy.jpg",
  },
  {
    id: "value-added",
    label: "Value-Added",
    icon: Sparkles,
    defaultPhoto: "/images/categories/value-added.jpg",
  },
] as const;

const FRESH_TIMESTAMPS = [
  { id: "dawn", label: "Picked Today • 6:00 AM", dawnVerified: true },
  { id: "afternoon", label: "Picked Today • 2:30 PM", dawnVerified: false },
] as const;

const BATCH_TIMESTAMPS = [
  { id: "today-batch", label: "Prepared Today • Small Batch", dawnVerified: true },
  { id: "week-batch", label: "Packed This Week • Farm Batch", dawnVerified: false },
] as const;

const UNITS = ["kg", "g", "dozen", "bundle", "piece", "litre", "packet"] as const;

export default function AddProductPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [customPhotoUsed, setCustomPhotoUsed] = useState(false);
  const [timestampIdx, setTimestampIdx] = useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "Fresh Red Tomatoes",
      category: "vegetables",
      description: "Picked fresh at dawn and packed directly at the farm.",
      price: 42,
      quantity: 25,
      unit: "kg",
      image: HARVEST_CATEGORIES[0].defaultPhoto,
      harvestDate: new Date().toISOString(),
      status: "AVAILABLE",
    },
  });

  const selectedCategory = watch("category");
  const selectedUnit = watch("unit");
  const previewImage = watch("image");
  const watchedPrice = Number(watch("price"));
  const watchedQuantity = Number(watch("quantity"));
  const isValueAdded = selectedCategory === "value-added";

  const estimatedTotal =
    Number.isFinite(watchedPrice) &&
    Number.isFinite(watchedQuantity) &&
    watchedPrice > 0 &&
    watchedQuantity > 0
      ? Math.round(watchedPrice * watchedQuantity)
      : 0;

  const activeCategoryObj =
    HARVEST_CATEGORIES.find((c) => c.id === selectedCategory) ||
    HARVEST_CATEGORIES[0];
  const ActiveCategoryIcon = activeCategoryObj.icon || Sprout;
  const activeTimestamps = isValueAdded ? BATCH_TIMESTAMPS : FRESH_TIMESTAMPS;
  const currentTimestamp = activeTimestamps[timestampIdx];

  function handleSelectCategory(catId: (typeof HARVEST_CATEGORIES)[number]["id"]) {
    const prevName = watch("name");
    const prevDesc = watch("description");
    setValue("category", catId, { shouldValidate: true });
    if (!customPhotoUsed) {
      const cat = HARVEST_CATEGORIES.find((c) => c.id === catId);
      if (cat) setValue("image", cat.defaultPhoto, { shouldValidate: true });
    }
    if (catId === "value-added") {
      if (prevName === "Fresh Red Tomatoes") {
        setValue("name", "Raw Wild Forest Honey", { shouldValidate: true });
      }
      if (prevDesc === "Picked fresh at dawn and packed directly at the farm.") {
        setValue(
          "description",
          "Small-batch farm-crafted product prepared naturally with zero preservatives.",
          { shouldValidate: true }
        );
      }
      if (selectedUnit === "kg") {
        setValue("unit", "g", { shouldValidate: true });
      }
    } else {
      if (prevName === "Raw Wild Forest Honey") {
        setValue("name", "Fresh Red Tomatoes", { shouldValidate: true });
      }
      if (
        prevDesc ===
        "Small-batch farm-crafted product prepared naturally with zero preservatives."
      ) {
        setValue("description", "Picked fresh at dawn and packed directly at the farm.", {
          shouldValidate: true,
        });
      }
    }
  }

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast.error(validation.error || "Please choose a valid image file");
      return;
    }

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "farmconnect/products");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success && data.url) {
        setValue("image", data.url, { shouldValidate: true });
        setCustomPhotoUsed(true);
        toast.success("Harvest photo uploaded");
      } else {
        const localPreview = URL.createObjectURL(file);
        setValue("image", localPreview, { shouldValidate: true });
        setCustomPhotoUsed(true);
        toast.success("Photo attached locally");
      }
    } catch {
      const localPreview = URL.createObjectURL(file);
      setValue("image", localPreview, { shouldValidate: true });
      setCustomPhotoUsed(true);
      toast.success("Photo attached locally");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function onSubmit(data: ProductInput) {
    setLoading(true);
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          harvestDate: new Date().toISOString(),
          status: "AVAILABLE",
        }),
      });

      if (response.ok) {
        toast.success(
          isValueAdded
            ? "Value-added product published to marketplace!"
            : "Harvest published to marketplace!"
        );
        router.push("/farmer/dashboard");
      } else {
        const err = await response.json().catch(() => ({}));
        toast.error(err.error || "Failed to publish listing");
      }
    } catch {
      toast.error("Network error while publishing harvest. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[440px] mx-auto min-h-dvh lg:min-h-0 bg-[#F8FAF8] lg:my-6 lg:rounded-[28px] lg:border lg:border-[#E5ECE7] lg:shadow-sm lg:overflow-hidden pb-8">
      {/* Topographic Deep-Emerald Header */}
      <TopographicEmeraldHeader
        title={isValueAdded ? "List Value-Added Product" : "List New Harvest"}
        backHref="/farmer/dashboard"
        backLabel="Back to Farmer Dashboard"
        centered
      />

      <form onSubmit={handleSubmit(onSubmit)} className="pt-4 space-y-4" noValidate>
        {/* 1. Harvest Photos Card */}
        <section
          aria-label={isValueAdded ? "Product Photos" : "Harvest Photos"}
          className="mx-4 bg-white rounded-2xl border border-[#E5ECE7] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
        >
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#526358] mb-3">
            {isValueAdded ? "Product Photos" : "Harvest Photos"}
          </span>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Uploaded/Default Photo Preview with Checkmark */}
            <div className="relative w-[76px] h-[76px] rounded-xl overflow-hidden bg-[#F8FAF8] border border-[#E5ECE7] flex-shrink-0">
              {previewImage ? (
                <Image
                  src={previewImage}
                  alt="Harvest preview"
                  fill
                  sizes="76px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#1B5E20]">
                  <Leaf className="w-6 h-6" aria-hidden="true" />
                </div>
              )}
              <span
                aria-hidden="true"
                className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1B5E20] text-white flex items-center justify-center ring-2 ring-white shadow-xs"
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            </div>

            {/* + Add Photo Dashed Tile */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelected}
              className="sr-only"
              aria-label="Upload harvest photo"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="w-[76px] h-[76px] rounded-xl border-2 border-dashed border-[#1B5E20] bg-[#F3F9F4] hover:bg-[#E8F3EA] text-[#1B5E20] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer flex-shrink-0"
            >
              {uploadingPhoto ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              )}
              <span>Add Photo</span>
            </button>

            {/* Dawn Pick Verified / Farm-Crafted Gold Pill */}
            {currentTimestamp.dawnVerified && (
              <span className="ml-auto rounded-full bg-[#FDE68A]/80 text-[#78350F] text-[11px] font-semibold px-3 py-1.5 inline-flex items-center gap-1 flex-shrink-0">
                {isValueAdded ? (
                  <Sparkles className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                )}
                <span>
                  {isValueAdded ? "Small-Batch Farm-Crafted" : "Dawn Pick Verified"}
                </span>
              </span>
            )}
          </div>
        </section>

        {/* 2. Category Selector */}
        <section aria-label="Category" className="px-4">
          <span
            id="harvest-category-label"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#526358] mb-2.5"
          >
            Category
          </span>
          <div
            role="radiogroup"
            aria-labelledby="harvest-category-label"
            className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {HARVEST_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap border transition-all flex-shrink-0 cursor-pointer",
                    isSelected
                      ? "bg-[#1B5E20] text-white border-[#1B5E20] shadow-xs"
                      : "bg-white text-[#122B1D] border-[#DCE5DF] hover:border-[#1B5E20]/40"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-3.5 h-3.5 flex-shrink-0",
                      isSelected ? "text-[#86EFAC]" : "text-[#1B5E20]"
                    )}
                    aria-hidden="true"
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Produce Details Form Card */}
        <section
          aria-label="Produce Details"
          className="mx-4 bg-white rounded-2xl border border-[#E5ECE7] p-4 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
        >
          {/* Produce / Product Name */}
          <div>
            <label
              htmlFor="harvest-name"
              className="block text-xs font-semibold text-[#526358] mb-1.5"
            >
              {isValueAdded ? "Product Name" : "Produce Name"}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#1B5E20]">
                <ActiveCategoryIcon className="w-4 h-4" aria-hidden="true" />
              </span>
              <input
                id="harvest-name"
                type="text"
                placeholder={
                  isValueAdded
                    ? "e.g. Raw Forest Honey, Organic Jaggery, A2 Ghee"
                    : "e.g. Fresh Red Tomatoes"
                }
                aria-invalid={!!errors.name}
                {...register("name")}
                className={cn(
                  "w-full h-12 pl-10 pr-4 rounded-full bg-white border text-sm font-medium text-[#122B1D] placeholder:text-[#7D8C83] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors",
                  errors.name ? "border-red-500" : "border-[#DCE5DF]"
                )}
              />
            </div>
            {errors.name && (
              <p className="text-xs text-red-600 mt-1 px-2 font-medium">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Price & Available Stock 2-Col Row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="harvest-price"
                className="block text-xs font-semibold text-[#526358] mb-1.5"
              >
                Price (₹ / {selectedUnit})
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-sm font-semibold text-[#122B1D]">
                  ₹
                </span>
                <input
                  id="harvest-price"
                  type="number"
                  min={1}
                  step="1"
                  aria-invalid={!!errors.price}
                  {...register("price", { valueAsNumber: true })}
                  className={cn(
                    "w-full h-12 pl-8 pr-4 rounded-full bg-white border text-sm font-semibold text-[#122B1D] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors tabular-nums",
                    errors.price ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
              </div>
              {errors.price && (
                <p className="text-[11px] text-red-600 mt-1 px-2 font-medium">
                  {errors.price.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="harvest-stock"
                className="block text-xs font-semibold text-[#526358] mb-1.5"
              >
                Available Stock
              </label>
              <div className="relative">
                <input
                  id="harvest-stock"
                  type="number"
                  min={1}
                  step="1"
                  aria-invalid={!!errors.quantity}
                  {...register("quantity", { valueAsNumber: true })}
                  className={cn(
                    "w-full h-12 pl-4 pr-14 rounded-full bg-white border text-sm font-semibold text-[#122B1D] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors tabular-nums",
                    errors.quantity ? "border-red-500" : "border-[#DCE5DF]"
                  )}
                />
                <select
                  aria-label="Stock unit"
                  {...register("unit")}
                  className="absolute inset-y-0 right-2.5 my-auto h-8 bg-transparent text-xs font-medium text-[#526358] focus:outline-none cursor-pointer"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              {errors.quantity && (
                <p className="text-[11px] text-red-600 mt-1 px-2 font-medium">
                  {errors.quantity.message}
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="harvest-description"
              className="block text-xs font-semibold text-[#526358] mb-1.5"
            >
              {isValueAdded ? "Ingredients & Process Notes" : "Description"}
            </label>
            <textarea
              id="harvest-description"
              rows={2}
              placeholder={
                isValueAdded
                  ? "e.g. Unfiltered wild forest honey packed in 500 g glass jars, zero added sugar."
                  : "Picked fresh at dawn and packed directly at the farm."
              }
              aria-invalid={!!errors.description}
              {...register("description")}
              className={cn(
                "w-full px-4 py-2.5 rounded-2xl bg-white border text-sm font-medium text-[#122B1D] placeholder:text-[#7D8C83] focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20] transition-colors",
                errors.description ? "border-red-500" : "border-[#DCE5DF]"
              )}
            />
            {errors.description && (
              <p className="text-xs text-red-600 mt-1 px-2 font-medium">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Harvest / Batch Timestamp */}
          <div>
            <span className="block text-xs font-semibold text-[#526358] mb-1.5">
              {isValueAdded ? "Batch Prepared Timestamp" : "Harvest Timestamp"}
            </span>
            <button
              type="button"
              onClick={() =>
                setTimestampIdx((idx) => (idx + 1) % activeTimestamps.length)
              }
              className="w-full rounded-2xl border-2 border-[#1B5E20] bg-[#E8F3EA]/70 px-4 py-3 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#122B1D]">
                <Clock className="w-4 h-4 text-[#526358]" aria-hidden="true" />
                <span>{currentTimestamp.label}</span>
              </span>
              <span
                aria-hidden="true"
                className="w-5 h-5 rounded-full bg-[#1B5E20] text-white flex items-center justify-center flex-shrink-0"
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            </button>
          </div>
        </section>

        {/* 4. Dynamic Zero-Commission Strip */}
        <div
          role="status"
          className="mx-4 rounded-xl bg-[#E8F3EA] border border-[#CDE3D1] px-4 py-3 flex items-center gap-2.5 text-sm text-[#122B1D]"
        >
          <Tractor
            className="w-4 h-4 text-[#1B5E20] flex-shrink-0"
            aria-hidden="true"
          />
          <span>
            You keep{" "}
            <strong className="font-bold text-[#122B1D] tabular-nums">
              100% of ₹{estimatedTotal.toLocaleString("en-IN")}
            </strong>{" "}
            • Zero commission
          </span>
        </div>

        {/* 5. Publish CTA */}
        <div className="px-4 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#1B5E20] hover:bg-[#144718] active:scale-[0.99] text-white font-semibold text-[15px] py-4 shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
          >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>
                    {isValueAdded ? "Publishing Product..." : "Publishing Harvest..."}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {isValueAdded
                      ? "Publish Value-Added Product"
                      : "Publish Harvest to Marketplace"}
                  </span>
                  <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                </>
              )}
          </button>
        </div>
      </form>
    </div>
  );
}
