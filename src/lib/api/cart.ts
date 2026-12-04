import { apiFetch } from "./client";

export interface CartItem {
  productId: string;
  qty: number;
  title?: string;
  slug?: string;
  price?: number;
  image?: string;
}

export interface ServerCartItem {
  id: string;
  product_id: string;
  quantity: number;
  title: string;
  slug: string;
  price: string | number;
  discount_price: string | number | null;
  stock_quantity: number;
  images: string[] | null;
  line_total: string | number;
}

export interface ServerCart {
  items: ServerCartItem[];
  subtotal: string | number;
}

interface ServerCartMutation {
  id: string;
  product_id: string;
  quantity: number;
}

export async function getCart(): Promise<ServerCart> {
  return apiFetch<ServerCart>("/cart");
}

export async function addToCart(productId: string, qty = 1): Promise<ServerCartMutation> {
  return apiFetch<ServerCartMutation>("/cart", { method: "POST", body: { productId, quantity: qty } });
}

export async function updateCartItem(cartItemId: string, qty: number): Promise<ServerCartMutation> {
  return apiFetch<ServerCartMutation>(`/cart/${cartItemId}`, { method: "PATCH", body: { quantity: qty } });
}

export async function removeFromCart(cartItemId: string): Promise<null> {
  return apiFetch<null>(`/cart/${cartItemId}`, { method: "DELETE" });
}

export async function clearCart(): Promise<null> {
  return apiFetch<null>("/cart", { method: "DELETE" });
}

export async function syncGuestCart(
  items: CartItem[],
  productMap?: Map<string, { id: string; slug?: string }>
): Promise<ServerCart> {
  for (const item of items) {
    let uuid = item.productId;
    // If productMap provided, try to resolve slug to UUID
    if (productMap) {
      const product = productMap.get(item.productId) || 
        Array.from(productMap.values()).find(p => p.slug === item.productId);
      if (product) uuid = product.id;
    }
    await addToCart(uuid, item.qty);
  }
  return getCart();
}