import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/types/product";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  reconcileCatalog: (catalog: Product[]) => CartItem[];
  clearCart: () => void;
  clearFarmerItems: (farmerId: string) => void;
  getTotalItems: () => number;
  getTotalAmount: () => number;
  getItemsByFarmer: () => Record<string, CartItem[]>;
  isInCart: (productId: string) => boolean;
  getItemQuantity: (productId: string) => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity = 1) => {
        if (product.quantity <= 0 || quantity <= 0 || product.status === "UNAVAILABLE") {
          return;
        }
        set((state) => {
          const existing = state.items.find(
            (item) => item.product.id === product.id
          );

          if (existing) {
            const newQty = Math.min(
              existing.quantity + quantity,
              product.quantity // Never exceed available stock
            );
            return {
              items: state.items.map((item) =>
                item.product.id === product.id
                  ? { ...item, quantity: newQty }
                  : item
              ),
            };
          }

          return {
            items: [...state.items, { product, quantity: Math.min(quantity, product.quantity) }],
          };
        });
      },

      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((item) => item.product.id !== productId),
        }));
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.product.id === productId
              ? {
                  ...item,
                  quantity: Math.min(quantity, item.product.quantity),
                }
              : item
          ),
        }));
      },

      clearCart: () => set({ items: [] }),

      reconcileCatalog: (catalog) => {
        if (!Array.isArray(catalog) || catalog.length === 0) return get().items;
        const DEMO_NAME_ALIASES: Record<string, string[]> = {
          "fresh red tomatoes": ["fresh tomatoes"],
          "fresh spinach (palak)": ["organic spinach"],
          "local farm bananas": ["nendran bananas"],
        };
        const current = get().items;
        let changed = false;

        const nextItems: CartItem[] = current.map((entry) => {
          const byId = catalog.find((p) => p.id === entry.product.id);
          if (byId) {
            const clampedQty = Math.min(entry.quantity, Math.max(1, byId.quantity));
            if (byId.farmerId !== entry.product.farmerId || Number(byId.price) !== Number(entry.product.price) || clampedQty !== entry.quantity) {
              changed = true;
            }
            return {
              product: { ...entry.product, ...byId, price: Number(byId.price) },
              quantity: clampedQty,
            };
          }

          if (entry.product.id.startsWith("demo-")) {
            const rawName = entry.product.name.trim().toLowerCase();
            const aliases = DEMO_NAME_ALIASES[rawName] || [];
            const matched = catalog.find((p) => {
              const cand = p.name.trim().toLowerCase();
              return cand === rawName || aliases.includes(cand);
            });
            if (matched) {
              changed = true;
              return {
                product: { ...entry.product, ...matched, price: Number(matched.price) },
                quantity: Math.min(entry.quantity, Math.max(1, matched.quantity)),
              };
            }
          }

          return entry;
        });

        // Merge any duplicate IDs after reconciliation
        const deduped = new Map<string, CartItem>();
        for (const item of nextItems) {
          const prev = deduped.get(item.product.id);
          if (prev) {
            changed = true;
            deduped.set(item.product.id, {
              product: item.product,
              quantity: Math.min(prev.quantity + item.quantity, Math.max(1, item.product.quantity)),
            });
          } else {
            deduped.set(item.product.id, item);
          }
        }

        const resolved = Array.from(deduped.values());
        if (changed) {
          set({ items: resolved });
        }
        return resolved;
      },

      clearFarmerItems: (farmerId) => {
        set((state) => ({
          items: state.items.filter(
            (item) => item.product.farmerId !== farmerId
          ),
        }));
      },

      getTotalItems: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getTotalAmount: () => {
        return get().items.reduce(
          (sum, item) => sum + item.product.price * item.quantity,
          0
        );
      },

      getItemsByFarmer: () => {
        const groups: Record<string, CartItem[]> = {};
        for (const item of get().items) {
          const fid = item.product.farmerId;
          if (!groups[fid]) groups[fid] = [];
          groups[fid].push(item);
        }
        return groups;
      },

      isInCart: (productId) => {
        return get().items.some((item) => item.product.id === productId);
      },

      getItemQuantity: (productId) => {
        return (
          get().items.find((item) => item.product.id === productId)?.quantity ||
          0
        );
      },
    }),
    {
      name: "farmconnect-cart",
    }
  )
);
