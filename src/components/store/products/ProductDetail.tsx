"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  GitCompare,
  Heart,
  MapPin,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  X,
} from "lucide-react";
import { getProductReviews, getRelatedProducts } from "@/lib/api/products";
import type { Product } from "@/lib/api/types";
import {
  formatBDT,
  getProductImages,
  getProductLowStockThreshold,
  getProductPrice,
  getProductRating,
  getProductStock,
  toNumber,
} from "@/lib/formatters";
import { useMounted } from "@/hooks/useMounted";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RatingStars } from "@/components/shared/RatingStars";
import { QuantityStepper } from "@/components/shared/QuantityStepper";
import { useCartStore } from "@/stores/useCartStore";
import { useWishlistStore } from "@/stores/useWishlistStore";
import { useCompareStore } from "@/stores/useCompareStore";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "description", label: "Description" },
  { id: "specifications", label: "Specifications" },
  { id: "features", label: "Features" },
  { id: "reviews", label: "Reviews" },
  { id: "delivery", label: "Delivery & Returns" },
] as const;

type TabId = (typeof TABS)[number]["id"];

interface ProductDetailProps {
  product: Product;
}

export function ProductDetail({ product }: ProductDetailProps) {
  const router = useRouter();
  const mounted = useMounted();
  const addItem = useCartStore((s) => s.addItem);
  const wishlistIds = useWishlistStore((s) => s.productIds);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const compareIds = useCompareStore((s) => s.productIds);
  const toggleCompare = useCompareStore((s) => s.toggle);

  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("description");
  const [deliveryZone, setDeliveryZone] = useState<"dhaka" | "outside">("dhaka");
  const touchStartX = useRef<number | null>(null);

  const id = product.id;
  const images = getProductImages(product);
  const activeImageIndex = images.length === 0 ? 0 : Math.min(activeImage, images.length - 1);
  const currentImage = images[activeImageIndex];

  const { price, discountPrice, currentPrice, discountPercent, savings } = getProductPrice(product);
  const stock = getProductStock(product);
  const lowThreshold = getProductLowStockThreshold(product);
  const outOfStock = stock <= 0;
  const lowStock = !outOfStock && stock <= lowThreshold;
  const { rating: productRating, count: productReviewCount } = getProductRating(product);

  const wished = mounted && wishlistIds.includes(id);
  const comparing = mounted && compareIds.includes(id);

  // Record recently viewed in localStorage
  useEffect(() => {
    try {
      const key = "shopease-recently-viewed";
      const existing = JSON.parse(localStorage.getItem(key) ?? "[]") as string[];
      const list = Array.isArray(existing) ? existing : [];
      const next = [id, ...list.filter((item) => item !== id)].slice(0, 12);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, [id]);

  const { data: related, isPending: relatedPending } = useQuery({
    queryKey: ["products", "related", id],
    queryFn: () => getRelatedProducts(id),
    enabled: Boolean(id),
  });

  const { data: reviewsData, isPending: reviewsPending } = useQuery({
    queryKey: ["products", "reviews", id],
    queryFn: () => getProductReviews(id),
    enabled: Boolean(id),
  });

  const reviews = reviewsData?.reviews ?? [];
  const avgRating = reviewsData && reviewsData.rating > 0 ? reviewsData.rating : productRating;
  const reviewsCount = reviewsData && reviewsData.reviewsCount > 0 ? reviewsData.reviewsCount : productReviewCount;

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  const goToImage = (index: number) => {
    if (images.length === 0) return;
    setActiveImage((index + images.length) % images.length);
  };

  const addToCart = (qtyToAdd: number) => {
    addItem(product, qtyToAdd);
    toast.success("Added to cart", { description: product.title });
  };

  const buyNow = (qtyToAdd: number) => {
    addItem(product, qtyToAdd);
    router.push("/checkout");
  };

  const shareProduct = async () => {
    const url = `${window.location.origin}/products/${id}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: product.title, url });
        return;
      } catch {
        // user dismissed share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Could not copy the link. Please copy it from the address bar.");
    }
  };

  const stockLabel = outOfStock ? "Out of stock" : lowStock ? `Low stock — only ${stock} left` : `In stock (${stock} available)`;
  const stockBadgeClass = outOfStock ? "bg-surface-2 text-text-muted" : lowStock ? "bg-warning/15 text-warning" : "bg-success/15 text-success";
  const relatedProducts = (related ?? []).filter((p) => (p.slug ?? p.id) !== id).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-28 sm:px-6 lg:px-8 lg:py-10 lg:pb-14">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
        <Link href="/" className="hover:text-primary">Home</Link>
        <ChevronRight className="size-3.5" />
        <Link href="/products" className="hover:text-primary">Products</Link>
        {product.category_slug && product.category_name ? (
          <>
            <ChevronRight className="size-3.5" />
            <Link href={`/category/${product.category_slug}`} className="hover:text-primary">
              {product.category_name}
            </Link>
          </>
        ) : null}
        <ChevronRight className="size-3.5" />
        <span className="truncate font-semibold text-foreground">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div
            className="relative aspect-square w-full overflow-hidden rounded-3xl border border-border bg-surface-2 shadow-card"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) < 40) return;
              if (delta > 0) goToImage(activeImageIndex - 1);
              else goToImage(activeImageIndex + 1);
            }}
          >
            <button
              type="button"
              onClick={() => currentImage && setLightboxOpen(true)}
              className="group relative block h-full w-full"
              aria-label="Open product image preview"
            >
              <ProductImage
                src={currentImage}
                alt={product.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain p-6 transition-transform duration-300 group-hover:scale-105"
              />
            </button>

            {discountPercent > 0 ? (
              <span className="absolute left-4 top-4 z-10 rounded-full bg-linear-to-r from-danger to-rose-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
                {`-${discountPercent}% OFF`}
              </span>
            ) : null}

            {outOfStock ? (
              <span className="absolute right-4 top-4 z-10 rounded-full bg-foreground/80 px-3 py-1 text-xs font-bold text-background">
                Out of stock
              </span>
            ) : null}

            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => goToImage(activeImageIndex - 1)}
                  className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-border bg-surface/85 p-2 backdrop-blur transition-colors hover:bg-surface"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => goToImage(activeImageIndex + 1)}
                  className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-border bg-surface/85 p-2 backdrop-blur transition-colors hover:bg-surface"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                  className={cn(
                    "relative size-20 shrink-0 overflow-hidden rounded-xl border bg-surface-2 transition-all",
                    index === activeImageIndex ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/40",
                  )}
                >
                  <ProductImage src={image} alt="" fill sizes="80px" className="object-contain p-1.5" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Product Info */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {product.brand ? (
              <Link
                href={`/products?brand=${encodeURIComponent(product.brand)}`}
                className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary"
              >
                {product.brand}
              </Link>
            ) : null}
            {product.sku ? <span className="text-xs text-text-muted">SKU: {product.sku}</span> : null}
          </div>

          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {product.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <RatingStars value={avgRating} size={18} showValue />
            <span className="text-sm text-text-muted">({reviewsCount} reviews)</span>
            {typeof product.sold_count === "number" && product.sold_count > 0 ? (
              <span className="text-sm text-text-muted">· {product.sold_count} sold</span>
            ) : null}
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-baseline gap-3">
              <p className="font-display text-3xl font-extrabold text-foreground">
                {formatBDT(currentPrice)}
              </p>
              {discountPrice ? (
                <p className="text-lg text-text-muted line-through">{formatBDT(price)}</p>
              ) : null}
              {discountPercent > 0 ? (
                <span className="rounded-full bg-danger/90 px-2.5 py-0.5 text-xs font-bold text-white">
                  -{discountPercent}%
                </span>
              ) : null}
            </div>
            {savings > 0 ? (
              <p className="mt-1 text-sm font-semibold text-success">
                You save {formatBDT(savings)}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", stockBadgeClass)}>
                {outOfStock ? <X className="size-3.5" /> : <Check className="size-3.5" />}
                {stockLabel}
              </span>
              {product.warranty ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                  <ShieldCheck className="size-3.5" /> {product.warranty}
                </span>
              ) : null}
            </div>
          </div>

          {product.short_description ? (
            <p className="mt-4 text-sm leading-relaxed text-text-muted">{product.short_description}</p>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <QuantityStepper
              value={qty}
              onChange={setQty}
              min={1}
              max={Math.max(1, stock)}
              disabled={outOfStock}
            />
            <div className="flex flex-1 gap-2.5">
              <Button size="lg" className="flex-1" onClick={() => addToCart(qty)} disabled={outOfStock}>
                <ShoppingCart className="size-5" /> Add to cart
              </Button>
              <Button size="lg" variant="secondary" className="flex-1" onClick={() => buyNow(qty)} disabled={outOfStock}>
                Buy now
              </Button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button type="button" variant={wished ? "secondary" : "outline"} size="sm" onClick={() => toggleWishlist(id)}>
              <Heart className={cn("size-4", wished && "fill-danger text-danger")} />
              {wished ? "Wishlisted" : "Wishlist"}
            </Button>
            <Button type="button" variant={comparing ? "secondary" : "outline"} size="sm" onClick={() => toggleCompare(id)}>
              <GitCompare className={cn("size-4", comparing && "text-primary")} />
              {comparing ? "Comparing" : "Compare"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={shareProduct}>
              <Share2 className="size-4" /> Share
            </Button>
          </div>

          {/* Delivery estimate & seller card */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-muted">
                  <MapPin className="size-3.5 text-primary" /> Delivery estimate
                </span>
                <select
                  aria-label="Select delivery zone"
                  value={deliveryZone}
                  onChange={(e) => setDeliveryZone(e.target.value as "dhaka" | "outside")}
                  className="rounded-lg border border-border bg-surface-2 px-2 py-1 text-xs font-medium text-foreground"
                >
                  <option value="dhaka">Inside Dhaka</option>
                  <option value="outside">Outside Dhaka</option>
                </select>
              </div>
              <p className="mt-2 text-xs text-text-muted">
                {deliveryZone === "dhaka"
                  ? "Express delivery in 24–48 hours (৳ 80 standard)."
                  : "Nationwide courier in 2–5 business days (৳ 120 standard)."}
              </p>
            </div>

            {product.shop_name && product.shop_slug ? (
              <Link
                href={`/shop/${product.shop_slug}`}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/40"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Store className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Sold by</p>
                  <p className="truncate font-display text-sm font-bold text-foreground">{product.shop_name}</p>
                </div>
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && currentImage ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Product image preview"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image preview"
            className="absolute right-4 top-4 z-10 rounded-full bg-surface/90 p-3 text-foreground"
          >
            <X className="size-5" />
          </button>
          <div
            className="relative h-[82vh] w-full max-w-3xl overflow-hidden rounded-3xl border border-border bg-surface"
            onClick={(e) => e.stopPropagation()}
          >
            <ProductImage src={currentImage} alt={product.title} fill className="object-contain p-6" />
          </div>
        </div>
      ) : null}

      {/* Tabs */}
      <div className="mt-12">
        <div className="flex gap-2 overflow-x-auto border-b border-border">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors",
                tab === t.id ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === "description" ? (
            <div className="rounded-2xl border border-border bg-surface p-6">
              <p className="text-sm leading-relaxed text-text-muted">
                {product.description || product.short_description || "Full product description will be updated soon."}
              </p>
            </div>
          ) : null}

          {tab === "specifications" ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              {product.specifications && Object.keys(product.specifications).length > 0 ? (
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(product.specifications).map(([key, value]) => (
                      <tr key={key} className="border-b border-border last:border-0">
                        <th scope="row" className="w-1/2 bg-surface-2/40 px-5 py-3 text-left font-semibold text-text-muted">
                          {key}
                        </th>
                        <td className="px-5 py-3 font-medium text-foreground">{String(value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <EmptyState icon={ShieldCheck} title="No specifications" description="This product has no detailed specifications yet." />
              )}
            </div>
          ) : null}

          {tab === "features" ? (
            <div className="rounded-2xl border border-border bg-surface p-6">
              {product.features && product.features.length > 0 ? (
                <ul className="space-y-3">
                  {product.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={Check} title="No features listed" description="This product has no feature highlights yet." />
              )}
            </div>
          ) : null}

          {tab === "reviews" ? (
            <div className="space-y-6">
              <div className="rounded-2xl border border-border bg-surface p-6">
                {reviewsPending ? (
                  <div className="space-y-3">
                    <div className="h-4 w-32 animate-pulse rounded bg-surface-2" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
                  </div>
                ) : (
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <p className="font-display text-4xl font-extrabold">{avgRating.toFixed(1)}</p>
                      <div>
                        <RatingStars value={avgRating} size={16} />
                        <p className="mt-1 text-xs text-text-muted">{reviewsCount} ratings</p>
                      </div>
                    </div>
                    {reviews.length === 0 ? (
                      <p className="text-sm text-text-muted">
                        {reviewsData?.unavailable
                          ? "Customer review list is temporarily unavailable. Overall product rating is shown above."
                          : "No written reviews yet. Purchase this product to leave the first review."}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>

              {reviews.length > 0 ? (
                <ul className="space-y-4">
                  {reviews.map((review) => {
                    const name = review.user?.name ?? review.user_name ?? "Customer";
                    const initials = name
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();
                    const rRating = toNumber(review.rating, 0);
                    return (
                      <li key={review.id} className="rounded-2xl border border-border bg-surface p-5">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                            {initials}
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{name}</p>
                            <RatingStars value={rRating} size={14} />
                          </div>
                        </div>
                        {review.comment ? <p className="mt-3 text-sm text-text-muted">{review.comment}</p> : null}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          ) : null}

          {tab === "delivery" ? (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-surface p-6">
                <h3 className="flex items-center gap-2 font-display font-semibold">
                  <Truck className="size-5 text-primary" /> Shipping
                </h3>
                <p className="mt-2 text-sm text-text-muted">
                  Orders are delivered across Bangladesh within 2–5 business days after dispatch. Delivery fee is calculated at checkout.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-6">
                <h3 className="flex items-center gap-2 font-display font-semibold">
                  <RotateCcw className="size-5 text-primary" /> Returns &amp; refunds
                </h3>
                <p className="mt-2 text-sm text-text-muted">
                  Start a return from your order page within 7 days of delivery for eligible unopened or defective items.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-6">
                <h3 className="flex items-center gap-2 font-display font-semibold">
                  <ShieldCheck className="size-5 text-primary" /> Warranty
                </h3>
                <p className="mt-2 text-sm text-text-muted">
                  {product.warranty ?? "Official manufacturer warranty applies."}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Related products */}
      {(relatedPending || relatedProducts.length > 0) ? (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold tracking-tight">Related products</h2>
          {relatedPending ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-3 rounded-2xl border border-border bg-surface p-4">
                  <div className="aspect-square w-full animate-pulse rounded-xl bg-surface-2" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* Sticky mobile add-to-cart bar */}
      <div className="fixed inset-x-0 bottom-14 z-40 border-t border-border bg-surface/95 p-3 shadow-lg backdrop-blur-lg md:bottom-0 lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div>
            <p className="font-display text-lg font-extrabold">{formatBDT(currentPrice)}</p>
            {discountPercent > 0 ? (
              <p className="text-[11px] font-semibold text-success">Save {discountPercent}%</p>
            ) : null}
          </div>
          <div className="flex flex-1 gap-2">
            <Button className="flex-1" size="sm" onClick={() => addToCart(qty)} disabled={outOfStock}>
              <ShoppingCart className="size-4" /> Add
            </Button>
            <Button className="flex-1" size="sm" variant="secondary" onClick={() => buyNow(qty)} disabled={outOfStock}>
              Buy now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
