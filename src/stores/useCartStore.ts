import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/lib/api/types";
import { getProductImages, getProductPrice } from "@/lib/formatters";

const cartOwnerKey = (userId: string | null) => userId ? `user:${userId}` : "guest";

export interface CartItem {
  productId: string;
  qty: number;
  title?: string;
  slug?: string;
  price?: number;
  image?: string;
}

interface CartState {
  userId: string | null;
  items: CartItem[];
  cartsByOwner: Record<string, CartItem[]>;
  setUserId: (userId: string | null) => void;
  addItem: (product: Product, qty?: number) => void;
  removeItem: (productId: string) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  resetAll: () => void;
}

function withActiveItems(
  state: Pick<CartState, "userId" | "cartsByOwner">,
  items: CartItem[],
) {
  return {
    items,
    cartsByOwner: {
      ...state.cartsByOwner,
      [cartOwnerKey(state.userId)]: items,
    },
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      userId: null,
      items: [],
      cartsByOwner: { guest: [] },
      setUserId: (userId) => {
        const state = get();
        if (state.userId === userId) return;
        set({
          userId,
          items: state.cartsByOwner[cartOwnerKey(userId)] ?? [],
        });
      },
      addItem: (product, qty = 1) =>
        set((state) => {
          const productIds = new Set(
            [product.id, product.slug].filter((id): id is string => Boolean(id)),
          );
          const matchingItems = state.items.filter((item) => productIds.has(item.productId));
          const existingQty = matchingItems.reduce((sum, item) => sum + item.qty, 0);
          const images = getProductImages(product);

          return withActiveItems(state, [
            ...state.items.filter((item) => !productIds.has(item.productId)),
            {
              productId: product.id,
              qty: existingQty + qty,
              title: product.title,
              slug: product.slug,
              price: getProductPrice(product).currentPrice,
              image: images[0],
            },
          ]);
        }),
      removeItem: (productId) =>
        set((state) =>
          withActiveItems(state, state.items.filter((i) => i.productId !== productId)),
        ),
      setQty: (productId, qty) =>
        set((state) =>
          withActiveItems(
            state,
            qty <= 0
              ? state.items.filter((i) => i.productId !== productId)
              : state.items.map((i) =>
                  i.productId === productId ? { ...i, qty } : i,
                ),
          ),
        ),
      clear: () => set((state) => withActiveItems(state, [])),
      resetAll: () => set({ userId: null, items: [], cartsByOwner: {} }),
    }),
    {
      name: "shopease-cart",
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<CartState> | undefined;
        const userId = persisted?.userId ?? null;
        const hasSavedOwner =
          typeof persisted === "object" &&
          persisted !== null &&
          Object.prototype.hasOwnProperty.call(persisted, "userId");
        const legacyItems =
          hasSavedOwner && Array.isArray(persisted?.items) ? persisted.items : [];
        const cartsByOwner =
          persisted?.cartsByOwner && typeof persisted.cartsByOwner === "object"
            ? persisted.cartsByOwner
            : { [cartOwnerKey(userId)]: legacyItems };

        return {
          ...currentState,
          ...persisted,
          userId,
          cartsByOwner,
          items: cartsByOwner[cartOwnerKey(userId)] ?? [],
        };
      },
    },
  ),
);
