"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Trash2, Package } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import ImageUploader from "@/components/ui/ImageUploader";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { productUpdateSchema, type ProductInput } from "@/lib/validations";
import { DEMO_PRODUCTS } from "@/data/demo";
import { PRODUCT_CATEGORIES } from "@/data/categories";
import { toast } from "sonner";

const UNITS = ["kg", "g", "piece", "dozen", "bundle", "litre", "packet"] as const;

function toDateInputValue(val?: string | Date | null): string {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;

  const [fetching, setFetching] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const initialProduct = DEMO_PRODUCTS.find((p) => p.id === productId);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productUpdateSchema),
    defaultValues: {
      name: initialProduct?.name || "",
      category: initialProduct?.category || "vegetables",
      description: initialProduct?.description || "",
      price: initialProduct?.price || 1,
      quantity: initialProduct?.quantity || 1,
      unit: initialProduct?.unit || "kg",
      image: initialProduct?.image || "",
      harvestDate: toDateInputValue(initialProduct?.harvestDate),
      status: initialProduct?.status || "AVAILABLE",
    },
  });

  const unit = watch("unit");
  const status = watch("status");
  const category = watch("category");

  useEffect(() => {
    let cancelled = false;

    async function fetchProduct() {
      try {
        const res = await fetch(`/api/products/${productId}`);
        if (cancelled) return;

        if (res.ok) {
          const data = await res.json();
          if (data.product) {
            reset({
              name: data.product.name,
              category: data.product.category,
              description: data.product.description || "",
              price: parseFloat(data.product.price),
              quantity: data.product.quantity,
              unit: data.product.unit,
              image: data.product.image || "",
              harvestDate: toDateInputValue(data.product.harvestDate),
              status: data.product.status,
            });
            setNotFoundError(false);
            return;
          }
        }

        if (res.status === 404 && !initialProduct) {
          setNotFoundError(true);
        } else if (!res.ok && !initialProduct) {
          setNotFoundError(true);
        }
      } catch {
        if (!cancelled && !initialProduct) {
          setNotFoundError(true);
        }
      } finally {
        if (!cancelled) setFetching(false);
      }
    }

    fetchProduct();
    return () => {
      cancelled = true;
    };
  }, [productId, reset, initialProduct]);

  async function onSubmit(data: ProductInput) {
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        toast.success("Product updated successfully!");
        router.push("/farmer/products");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Failed to update product");
      }
    } catch {
      toast.error("Network error while updating product. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Product deleted successfully");
        setConfirmDeleteOpen(false);
        router.push("/farmer/products");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Failed to delete product");
      }
    } catch {
      toast.error("Network error while deleting product");
    } finally {
      setDeleting(false);
    }
  }

  if (fetching) {
    return <PageLoader />;
  }

  if (notFoundError) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto">
        <EmptyState
          icon={<Package className="w-8 h-8" />}
          title="Product not found"
          description="This product may have been deleted or belongs to another farm."
          action={{ label: "Back to Products", href: "/farmer/products" }}
        />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/farmer/products"
          className="inline-flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-green"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Products
        </Link>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setConfirmDeleteOpen(true)}
          disabled={deleting}
          className="text-red-500 border-red-200 hover:bg-red-50 gap-1.5"
        >
          <Trash2 className="w-4 h-4" />
          Delete Product
        </Button>
      </div>

      <h1 className="text-2xl font-bold text-brand-text mb-6">Edit Product</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Image Upload */}
        <Card className="rounded-2xl border-brand-border shadow-sm">
          <CardContent className="p-5">
            <ImageUploader
              label="Produce Image"
              value={watch("image")}
              onChange={(url) => setValue("image", url, { shouldValidate: true })}
              folder="farmconnect/products"
              aspectRatio="video"
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-4">
            <Input label="Product name *" error={errors.name?.message} {...register("name")} />
            <div>
              <label htmlFor="edit-product-category" className="block text-sm font-medium text-brand-text mb-1.5">
                Category *
              </label>
              <Select
                value={category}
                onValueChange={(v) => setValue("category", v, { shouldValidate: true })}
              >
                <SelectTrigger
                  id="edit-product-category"
                  className={errors.category ? "border-brand-error" : ""}
                >
                  <SelectValue />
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
              rows={3}
              error={errors.description?.message}
              {...register("description")}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Price (₹) *"
                type="number"
                min="1"
                step="0.01"
                error={errors.price?.message}
                {...register("price", { valueAsNumber: true })}
              />
              <div>
                <label htmlFor="edit-product-unit" className="block text-sm font-medium text-brand-text mb-1.5">
                  Unit *
                </label>
                <Select
                  value={unit}
                  onValueChange={(v) => setValue("unit", v as typeof unit, { shouldValidate: true })}
                >
                  <SelectTrigger id="edit-product-unit">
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
                label="Quantity *"
                type="number"
                min="0"
                error={errors.quantity?.message}
                {...register("quantity", { valueAsNumber: true })}
              />
              <div>
                <label htmlFor="edit-product-status" className="block text-sm font-medium text-brand-text mb-1.5">
                  Status
                </label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    setValue("status", v as typeof status, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="edit-product-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AVAILABLE">Available</SelectItem>
                    <SelectItem value="LIMITED">Limited</SelectItem>
                    <SelectItem value="UNAVAILABLE">Unavailable</SelectItem>
                  </SelectContent>
                </Select>
                {errors.status && (
                  <p className="text-xs text-brand-error mt-1">{errors.status.message}</p>
                )}
              </div>
            </div>

            <Input
              label={category === "value-added" ? "Batch / Packed date" : "Harvest date"}
              type="date"
              error={errors.harvestDate?.message}
              {...register("harvestDate")}
            />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" loading={loading} className="flex-1">
            Save Changes
          </Button>
          <Link href="/farmer/products" className={buttonVariants({ variant: "outline" })}>
            Cancel
          </Link>
        </div>
      </form>

      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete this product?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              loading={deleting}
            >
              Delete Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
