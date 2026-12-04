"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useUser } from "@/lib/auth";
import { getProductsByIds, getSiteConfig } from "@/lib/api/products";
import {
  formatBDT,
  getProductImages,
  getProductPrice,
  getProductStock,
} from "@/lib/formatters";
import { useMounted } from "@/hooks/useMounted";
import { useCartStore } from "@/stores/useCartStore";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { QuantityStepper } from "@/components/shared/QuantityStepper";
import { ProductImage } from "@/components/shared/ProductImage";

const FALLBACK_FREE_DELIVERY_THRESHOLD = 5000;

export function CartView() {
  const mounted = useMounted();
  const router = useRouter();
  const { user, isPending: authPending } = useUser();
  const cartUserId = useCartStore((s) => s.userId);
  const cartReady = !authPending && cartUserId === (user?.id ?? null);
  const items = useCartStore((s) => s.items);
  const setQty = useCartStore((s) => s.setQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clear = useCartStore((s) => s.clear);

  const ids = items.map((i) => i.productId);
  const { data: products, isPending, isError, error } = useQuery({
    queryKey: ["products", "by-ids", ids.join(",")],
    queryFn: () => getProductsByIds(ids),
    enabled: mounted && cartReady && items.length > 0,
    staleTime: 5 * 60 * 1000,
  });

  const { data: config } = useQuery({
    queryKey: ["config"],
    queryFn: getSiteConfig,
    staleTime: 5 * 60 * 1000,
  });

  const thresholdRaw = config?.shipping?.freeDeliveryThreshold;
  const freeDeliveryThreshold =
    typeof thresholdRaw === "number" && thresholdRaw > 0
      ? thresholdRaw
      : FALLBACK_FREE_DELIVERY_THRESHOLD;

  useEffect(() => {
    if (!mounted || !cartReady || process.env.NODE_ENV !== "development") return;
    console.log("[cart] data", {
      source: "shopease-cart",
      items,
      products: products ?? null,
      productLookupStatus: isPending ? "loading" : isError ? "error" : "success",
      error: error instanceof Error ? error.message : null,
    });
  }, [cartReady, error, isError, isPending, items, mounted, products]);

  if (!mounted || !cartReady) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Browse the catalogue and add genuine PC parts or laptops to your cart."
        action={<Button onClick={() => router.push("/products")}>Start shopping</Button>}
      />
    );
  }

  const productsList = products ?? [];
  const detailed = items
    .map((item) => ({
      item,
      product: productsList.find((p) => (p.slug ?? p.id) === item.productId || p.id === item.productId),
    }));

  const subtotal = detailed.reduce((sum, d) => {
    const currentPrice = d.product
      ? getProductPrice(d.product).currentPrice
      : d.item.price ?? 0;
    return sum + currentPrice * d.item.qty;
  }, 0);
  const deliveryFree = subtotal >= freeDeliveryThreshold;
  const remaining = Math.max(0, freeDeliveryThreshold - subtotal);
  const progress = Math.min(100, (subtotal / freeDeliveryThreshold) * 100);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Your cart</h1>
        <Button variant="ghost" onClick={clear}>
          Clear cart
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {isPending ? <p className="text-sm text-text-muted">Refreshing product details…</p> : null}
          {isError ? (
            <p role="alert" className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
              Product details could not be refreshed. Showing saved cart details where available.
            </p>
          ) : null}

          {detailed.map(({ item, product }) => {
            const productName = product?.title ?? item.title ?? "Product details unavailable";
            const productSlug = product?.slug ?? item.slug;
            const productUrl = productSlug ? `/products/${productSlug}` : null;
            const stock = product ? getProductStock(product) : null;
            const outOfStock = stock !== null && stock <= 0;
            const { currentPrice, discountPrice, price } = product
              ? getProductPrice(product)
              : { currentPrice: item.price ?? 0, discountPrice: null, price: item.price ?? 0 };
            const image = product ? getProductImages(product)[0] : item.image;

            return (
              <div key={item.productId} className="flex gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card">
                {productUrl ? (
                  <Link
                    href={productUrl}
                    className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-surface-2 p-2"
                    aria-label={productName}
                  >
                    <ProductImage src={image} alt={productName} fill sizes="96px" className="object-contain p-1" />
                  </Link>
                ) : (
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-surface-2 p-2">
                    <ProductImage src={image} alt={productName} fill sizes="96px" className="object-contain p-1" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {productUrl ? (
                    <Link href={productUrl} className="block truncate font-display font-semibold hover:text-primary">
                      {productName}
                    </Link>
                  ) : (
                    <span className="block truncate font-display font-semibold">{productName}</span>
                  )}
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-sm font-bold text-foreground">
                      {formatBDT(currentPrice)}
                    </span>
                    {discountPrice ? (
                      <span className="text-xs text-text-muted line-through">{formatBDT(price)}</span>
                    ) : null}
                  </div>
                  {outOfStock ? <p className="mt-1 text-xs font-semibold text-danger">Out of stock</p> : null}
                  {!product ? <p className="mt-1 text-xs text-text-muted">Product information is unavailable.</p> : null}
                </div>
                <div className="flex flex-col items-end justify-between">
                  <QuantityStepper
                    value={item.qty}
                    onChange={(qty) => setQty(item.productId, qty)}
                    min={1}
                    max={stock === null ? 100 : Math.max(1, stock)}
                    disabled={outOfStock}
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    aria-label={`Remove ${productName} from cart`}
                    className="text-text-muted transition-colors hover:text-danger"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="h-fit rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="font-display text-lg font-bold">Order summary</h2>
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted">Subtotal</span>
              <span className="font-semibold">{formatBDT(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Delivery</span>
              <span className="font-semibold text-success">
                {deliveryFree ? "Free" : "Calculated at checkout"}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base">
              <span className="font-semibold">Estimated total</span>
              <span className="font-display text-lg font-extrabold">{formatBDT(subtotal)}</span>
            </div>
          </div>
          <Button className="mt-6 w-full" onClick={() => router.push("/checkout")}>
            Proceed to checkout
          </Button>
          <Button variant="ghost" className="mt-2 w-full" onClick={() => router.push("/products")}>
            Continue shopping
          </Button>
        </aside>
      </div>

      {subtotal > 0 && !deliveryFree ? (
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <div className="flex items-center justify-between text-sm">
            <p>
              Add <span className="font-bold text-primary">{formatBDT(remaining)}</span> more to unlock{" "}
              <span className="font-semibold">free delivery</span>
            </p>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-gradient-brand transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
