"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  MapPin,
  CheckCircle,
  Minus,
  Plus,
  ShoppingCart,
  ArrowLeft,
  Calendar,
  Package,
  Leaf,
  Heart,
  Sparkles,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import StarRating from "@/components/shared/StarRating";
import EmptyState from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { DEMO_REVIEWS } from "@/data/demo";
import {
  formatCurrency,
  formatHarvestDate,
  formatDate,
  getInitials,
  cn,
} from "@/lib/utils";
import { toast } from "sonner";
import type { Product } from "@/types/product";
import type { Review } from "@/types/review";

interface ProductDetailData extends Product {
  farmerAddress?: string;
  farmerRating?: number | string;
  farmerReviewCount?: number;
  farmerProfileImage?: string;
}

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [localQty, setLocalQty] = useState(1);

  const { addItem, updateQuantity, getItemQuantity, isInCart } = useCartStore();
  const { toggleWishlist, isWishlisted } = useWishlistStore();

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setNotFoundErr(false);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(productId)}`);
        if (!active) return;
        if (!res.ok) {
          setNotFoundErr(true);
          return;
        }
        const data = await res.json();
        if (!data.product) {
          setNotFoundErr(true);
          return;
        }
        const prod: ProductDetailData = {
          ...data.product,
          price: Number(data.product.price),
        };
        setProduct(prod);

        try {
          const revRes = await fetch(
            `/api/reviews?productId=${encodeURIComponent(prod.id)}&limit=20`
          );
          if (revRes.ok) {
            const revData = await revRes.json();
            let revList = Array.isArray(revData.reviews) ? revData.reviews : [];
            if (revList.length === 0 && prod.farmerId) {
              const farmerRevRes = await fetch(
                `/api/reviews?farmerId=${encodeURIComponent(prod.farmerId)}&limit=10`
              );
              if (farmerRevRes.ok) {
                const farmerRevData = await farmerRevRes.json();
                revList = Array.isArray(farmerRevData.reviews) ? farmerRevData.reviews : [];
              }
            }
            setReviews(revList);
          } else {
            setReviews(DEMO_REVIEWS.filter((r) => r.productId === prod.id));
          }
        } catch {
          setReviews(DEMO_REVIEWS.filter((r) => r.productId === prod.id));
        }
      } catch {
        if (active) setNotFoundErr(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (productId) loadProduct();
    return () => {
      active = false;
    };
  }, [productId]);

  if (loading) return <PageLoader />;

  if (notFoundErr || !product) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center">
        <EmptyState
          icon={<Leaf className="w-8 h-8" />}
          title="Product Not Found"
          description="This produce listing may have sold out or been removed."
          action={{ label: "Back to Explore", href: "/buyer/explore" }}
        />
      </div>
    );
  }

  const inCart = isInCart(product.id);
  const qty = getItemQuantity(product.id);
  const wishlisted = isWishlisted(product.id);
  const isAvailable = product.status !== "UNAVAILABLE" && product.quantity > 0;

  function handleAdd(count: number) {
    if (!product) return;
    addItem(product, count);
    toast.success(`Added ${count} ${product.unit} of ${product.name} to cart`);
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto pb-20 lg:pb-8">
      {/* Back */}
      <Link
        href="/buyer/explore"
        className="inline-flex items-center gap-1.5 text-sm text-brand-muted hover:text-brand-green mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Explore
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Image */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-brand-light">
            {product.image && !imgError ? (
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-emerald-50 text-emerald-600">
                <Leaf className="w-20 h-20 text-emerald-600/50 stroke-[1.5]" aria-hidden="true" />
              </div>
            )}

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={wishlisted}
              className={cn(
                "absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center shadow-md transition-colors",
                wishlisted
                  ? "bg-red-50 text-red-500 hover:bg-red-100"
                  : "bg-white/90 text-brand-muted hover:text-red-500"
              )}
            >
              <Heart className={cn("w-5 h-5", wishlisted && "fill-current")} aria-hidden="true" />
            </button>
          </div>
        </motion.div>

        {/* Details */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="space-y-5"
        >
          <div className="flex flex-wrap gap-2">
            {product.category === "value-added" ? (
              <Badge className="bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] gap-1">
                <Sparkles className="w-3 h-3 text-[#D97706]" aria-hidden="true" />
                Small-Batch • Farm-Crafted
              </Badge>
            ) : (
              product.harvestDate && (
                <Badge variant="fresh">✓ {formatHarvestDate(product.harvestDate)}</Badge>
              )
            )}
            {product.status === "LIMITED" && <Badge variant="limited">Limited Stock</Badge>}
            {product.farmerVerified && (
              <Badge variant="verified">
                <CheckCircle className="w-3 h-3" aria-hidden="true" />
                Verified Farm
              </Badge>
            )}
          </div>

          <div>
            <h1 className="text-3xl font-bold text-brand-text mb-2">{product.name}</h1>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-brand-green">
                {formatCurrency(product.price)}
              </span>
              <span className="text-brand-muted">/ {product.unit}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-brand-light rounded-xl p-3">
              <div className="flex items-center gap-1.5 text-xs text-brand-muted mb-1">
                <Package className="w-3.5 h-3.5" aria-hidden="true" />
                Available Stock
              </div>
              <p className="font-semibold text-brand-text">
                {product.quantity} {product.unit}
              </p>
            </div>
            {product.harvestDate && (
              <div className="bg-brand-light rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-brand-muted mb-1">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {product.category === "value-added" ? "Batch / Packed Date" : "Harvest Date"}
                </div>
                <p className="font-semibold text-brand-text">
                  {formatDate(product.harvestDate)}
                </p>
              </div>
            )}
          </div>

          {product.description && (
            <p className="text-brand-muted leading-relaxed">{product.description}</p>
          )}

          {product.farmName && (
            <Link href={`/buyer/farmers/${product.farmerId}`} className="block">
              <div className="flex items-center gap-3 p-4 border border-brand-border rounded-xl hover:border-brand-green/50 transition-colors bg-white">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-brand-light flex-shrink-0">
                  {product.farmerProfileImage && !avatarError ? (
                    <Image
                      src={product.farmerProfileImage}
                      alt={product.farmName}
                      width={48}
                      height={48}
                      className="w-full h-full object-cover"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-brand-green font-bold">
                      {getInitials(product.farmName)}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-brand-text text-sm">{product.farmName}</p>
                    {product.farmerVerified && (
                      <CheckCircle className="w-4 h-4 text-brand-green flex-shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                    {product.farmerRating !== undefined && (
                      <StarRating
                        rating={Number(product.farmerRating)}
                        showValue
                        reviewCount={product.farmerReviewCount}
                      />
                    )}
                    {product.farmerAddress && (
                      <span className="text-xs text-brand-muted flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        {product.farmerAddress.split(",")[0]}
                      </span>
                    )}
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-brand-muted rotate-180" aria-hidden="true" />
              </div>
            </Link>
          )}

          {/* Cart Controls */}
          {isAvailable ? (
            inCart ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 bg-brand-light rounded-xl p-3">
                  <span className="text-sm text-brand-muted flex-1">In cart:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, qty - 1)}
                      aria-label="Decrease cart quantity"
                      className="w-8 h-8 rounded-lg bg-white border border-brand-border flex items-center justify-center hover:bg-brand-light"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="font-bold text-brand-text w-8 text-center">{qty}</span>
                    <button
                      type="button"
                      onClick={() => addItem(product, 1)}
                      disabled={qty >= product.quantity}
                      aria-label="Increase cart quantity"
                      className="w-8 h-8 rounded-lg bg-white border border-brand-border flex items-center justify-center hover:bg-brand-light disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="text-sm font-semibold text-brand-green">
                    {formatCurrency(qty * product.price)}
                  </span>
                </div>
                <Link
                  href="/buyer/cart"
                  className={buttonVariants({ variant: "outline", className: "w-full gap-2 hidden lg:inline-flex" })}
                >
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  View Cart
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 border border-brand-border rounded-xl px-3 py-2 bg-white">
                    <button
                      type="button"
                      onClick={() => setLocalQty(Math.max(1, localQty - 1))}
                      aria-label="Decrease quantity"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-brand-light"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="font-bold text-brand-text w-8 text-center">{localQty}</span>
                    <button
                      type="button"
                      onClick={() => setLocalQty(Math.min(product.quantity, localQty + 1))}
                      aria-label="Increase quantity"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-brand-light"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-sm text-brand-muted">
                    {formatCurrency(localQty * product.price)} total
                  </p>
                </div>
                <Button
                  type="button"
                  className="w-full gap-2 hidden lg:inline-flex"
                  size="lg"
                  onClick={() => handleAdd(localQty)}
                >
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  Add to Cart
                </Button>
              </div>
            )
          ) : (
            <Button type="button" className="w-full" disabled variant="outline">
              Currently Unavailable
            </Button>
          )}
        </motion.div>
      </div>

      {/* Reviews */}
      {reviews.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-brand-text mb-5">
            Reviews ({reviews.length})
          </h2>
          <div className="space-y-4">
            {reviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-brand-light flex items-center justify-center text-brand-green font-semibold text-sm flex-shrink-0">
                      {getInitials(review.buyerName || "U")}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-semibold text-brand-text text-sm">
                          {review.buyerName}
                        </p>
                        <StarRating rating={review.rating} size="sm" />
                      </div>
                      {review.comment && (
                        <p className="text-sm text-brand-muted">{review.comment}</p>
                      )}
                      <p className="text-xs text-brand-muted/70 mt-1">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-nav-safe left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-brand-border p-3 px-4 shadow-lg flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase font-bold text-brand-muted tracking-wider">Total</p>
          <p className="text-base font-extrabold text-brand-dark">
            {formatCurrency(isAvailable ? (inCart ? qty * product.price : localQty * product.price) : 0)}
          </p>
        </div>

        {isAvailable ? (
          inCart ? (
            <Link
              href="/buyer/cart"
              className={buttonVariants({
                className: "flex-1 max-w-[200px] gap-2 bg-brand-green hover:bg-brand-dark text-white font-bold h-11 rounded-xl shadow-sm",
              })}
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              Go to Cart ({qty})
            </Link>
          ) : (
            <Button
              type="button"
              className="flex-1 max-w-[200px] gap-2 bg-brand-green hover:bg-brand-dark text-white font-bold h-11 rounded-xl shadow-sm"
              onClick={() => handleAdd(localQty)}
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              Add to Cart
            </Button>
          )
        ) : (
          <Button type="button" disabled variant="outline" className="flex-1 max-w-[200px] h-11 rounded-xl">
            Sold Out
          </Button>
        )}
      </div>
    </div>
  );
}
