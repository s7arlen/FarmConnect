"use client";

import React, { useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/products/ProductCard";
import EmptyState from "@/components/shared/EmptyState";
import { useWishlistStore } from "@/store/wishlistStore";
import { useMounted } from "@/lib/useMounted";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export default function WishlistPage() {
  const mounted = useMounted();
  const { items, clearWishlist } = useWishlistStore();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const activeItems = mounted ? items : [];

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-text mb-1">My Wishlist</h1>
          <p className="text-brand-muted text-sm">
            {activeItems.length} {activeItems.length === 1 ? "item" : "items"} saved for later
          </p>
        </div>

        {activeItems.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            className="text-brand-muted hover:text-red-500 gap-1.5"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Clear All
          </Button>
        )}
      </div>

      {activeItems.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-8 h-8" />}
          title="Nothing saved yet"
          description="Save your favourite farm produce to quickly find and order them."
          action={{ label: "Browse Produce", href: "/buyer/explore" }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {activeItems.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Clear Wishlist?</DialogTitle>
            <DialogDescription>
              This will remove all {activeItems.length} saved items from your wishlist.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                clearWishlist();
                setConfirmOpen(false);
                toast.success("Wishlist cleared");
              }}
            >
              Clear All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
