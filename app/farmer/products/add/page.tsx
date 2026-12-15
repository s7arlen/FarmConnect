"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import ImageUploader from "@/components/ui/ImageUploader";
import { productSchema, type ProductInput } from "@/lib/validations";
import { PRODUCT_CATEGORIES } from "@/data/categories";
import { toast } from "sonner";

const UNITS = ["kg", "g", "piece", "dozen", "bundle", "litre", "packet"] as const;
const STATUSES = [
  { value: "AVAILABLE", label: "Available" },
  { value: "LIMITED", label: "Limited Stock" },
  { value: "UNAVAILABLE", label: "Unavailable" },
] as const;

export default function AddProductPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: { unit: "kg", status: "AVAILABLE" },
  });

  const unit = watch("unit");
  const status = watch("status");
  const category = watch("category");

  async function onSubmit(data: ProductInput) {
    setLoading(true);
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        toast.success("Product added successfully!");
        router.push("/farmer/products");
      } else {
        const err = await response.json().catch(() => ({}));
        toast.error(err.error || "Failed to add product");
      }
    } catch {
      toast.error("Network error while adding product. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <Link
        href="/farmer/products"
        className="inline-flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-green mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Products
      </Link>

      <h1 className="text-2xl font-bold text-brand-text mb-6">Add New Product</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Image Upload */}
        <Card className="rounded-2xl border-brand-border shadow-sm">
          <CardContent className="p-5">
            <ImageUploader
              label="Product Image"
              value={watch("image")}
              onChange={(url) => setValue("image", url, { shouldValidate: true })}
              folder="farmconnect/products"
              aspectRatio="video"
            />
          </CardContent>
        </Card>

        {/* Basic Info */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="font-semibold text-brand-text text-sm">Basic Information</h2>

            <Input
              label="Product name *"
              placeholder="e.g. Fresh Tomatoes"
              error={errors.name?.message}
              {...register("name")}
            />

            <div>
              <label htmlFor="add-product-category" className="block text-sm font-medium text-brand-text mb-1.5">
                Category *
              </label>
              <Select
                value={category}
                onValueChange={(v) => setValue("category", v, { shouldValidate: true })}
              >
                <SelectTrigger
                  id="add-product-category"
                  className={errors.category ? "border-brand-error" : ""}
                >
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-xs text-brand-error mt-1">{errors.category.message}</p>
              )}
            </div>

            <Textarea
              label="Description"
              placeholder="Describe your product — freshness, farming method, etc."
              rows={3}
              error={errors.description?.message}
              {...register("description")}
            />
          </CardContent>
        </Card>

        {/* Pricing & Stock */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="font-semibold text-brand-text text-sm">Pricing & Stock</h2>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Price (₹) *"
                type="number"
                min="1"
                step="0.01"
                placeholder="35"
                error={errors.price?.message}
                {...register("price", { valueAsNumber: true })}
              />
              <div>
                <label htmlFor="add-product-unit" className="block text-sm font-medium text-brand-text mb-1.5">
                  Unit *
                </label>
                <Select
                  value={unit}
                  onValueChange={(v) => setValue("unit", v as typeof unit, { shouldValidate: true })}
                >
                  <SelectTrigger id="add-product-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.unit && (
                  <p className="text-xs text-brand-error mt-1">{errors.unit.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Available quantity *"
                type="number"
                min="1"
                placeholder="50"
                error={errors.quantity?.message}
                {...register("quantity", { valueAsNumber: true })}
              />
              <div>
                <label htmlFor="add-product-status" className="block text-sm font-medium text-brand-text mb-1.5">
                  Availability
                </label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    setValue("status", v as typeof status, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="add-product-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status && (
                  <p className="text-xs text-brand-error mt-1">{errors.status.message}</p>
                )}
              </div>
            </div>

            <Input
              label="Harvest date"
              type="date"
              error={errors.harvestDate?.message}
              {...register("harvestDate")}
            />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" className="flex-1" loading={loading}>
            Add Product
          </Button>
          <Link href="/farmer/products" className={buttonVariants({ variant: "outline" })}>
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
