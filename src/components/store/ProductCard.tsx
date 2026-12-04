"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Eye, GitCompare, Heart, ShoppingCart, Star } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/stores/useCartStore";
import { useWishlistStore } from "@/stores/useWishlistStore";
import { useCompareStore } from "@/stores/useCompareStore";
import type { Product } from "@/lib/api/types";
import {
  formatBDT,
  getProductImages,
  getProductLowStockThreshold,
  getProductPrice,
  getProductRating,
  getProductStock,
  isNewArrival,
} from "@/lib/formatters";
import { useMounted } from "@/hooks/useMounted";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductImage } from "@/components/shared/ProductImage";
import { QuickViewModal } from "@/components/store/QuickViewModal";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  className?: string;
  layout?: "grid" | "list";
  priority?: boolean;
}

export function ProductCard({
  product,
  className,
  layout = "grid",
  priority = false,
}: ProductCardProps) {
  const mounted = useMounted();
  const addItem = useCartStore((s) => s.addItem);
  const wishlist = useWishlistStore((s) => s.productIds);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const compareIds = useCompareStore((s) => s.productIds);
  const toggleCompare = useCompareStore((s) => s.toggle);

  const [justAdded, setJustAdded] = useState(false);
  const [wishBurst, setWishBurst] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const productKey = product.slug ?? product.id;
  const productId = product.id; // UUID for cart/wishlist/compare operations
  const href = `/products/${productKey}`;
  const images = getProductImages(product);
  const primaryImage = images[0];
  const secondaryImage = images[1];

  const { price, discountPrice, currentPrice, discountPercent, savings } = getProductPrice(product);
  const stock = getProductStock(product);
  const threshold = getProductLowStockThreshold(product);
  const outOfStock = stock <= 0;
  const lowStock = !outOfStock && stock <= threshold;
  const isNew = isNewArrival(product);
  const { rating, count } = getProductRating(product);

  const wished = mounted && wishlist.includes(productId);
  const comparing = mounted && compareIds.includes(productId);

  const handleAddToCart = () => {
    if (outOfStock) return;
    addItem(product, 1);
    setJustAdded(true);
    toast.success("Added to cart", { description: product.title });
    setTimeout(() => setJustAdded(false), 1000);
  };

  const handleWishlist = () => {
    toggleWishlist(productId);
    if (!wished) {
      setWishBurst(true);
      setTimeout(() => setWishBurst(false), 500);
    }
  };

  return (
    <>
      <article
        className={cn(
          "group hover-glow-card relative flex w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-card",
          layout === "list" ? "flex-col sm:flex-row" : "flex-col",
          outOfStock && "opacity-80 saturate-[0.6]",
          className,
        )}
      >
        <div
          className={cn(
            "relative overflow-hidden bg-surface-2",
            layout === "list" ? "aspect-square w-full sm:h-auto sm:w-52 sm:shrink-0" : "aspect-square w-full",
          )}
        >
          <Link href={href} aria-label={product.title} className="relative block h-full w-full p-4">
            <ProductImage
              src={primaryImage}
              alt={product.title}
              fill
              priority={priority}
              sizes={layout === "list" ? "208px" : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"}
              className={cn(
                "object-contain p-4 transition-all duration-400 ease-out group-hover:scale-105",
                secondaryImage && "group-hover:opacity-0",
              )}
            />
            {secondaryImage ? (
              <ProductImage
                src={secondaryImage}
                alt={`${product.title} alternate view`}
                fill
                sizes={layout === "list" ? "208px" : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"}
                className="object-contain p-4 opacity-0 transition-all duration-400 ease-out group-hover:scale-105 group-hover:opacity-100"
              />
            ) : null}
          </Link>

          {/* Top-left stacked badges */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-col items-start gap-1.5">
            {discountPercent > 0 ? (
              <span className="rounded-full bg-linear-to-r from-danger to-rose-500 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
                {`-${discountPercent}%`}
              </span>
            ) : null}
            {isNew && !outOfStock ? (
              <span className="rounded-full bg-gradient-brand px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
                New
              </span>
            ) : null}
            {outOfStock ? (
              <span className="rounded-full bg-foreground/75 px-2.5 py-0.5 text-[11px] font-semibold text-background">
                Out of stock
              </span>
            ) : lowStock ? (
              <span className="rounded-full bg-warning/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                Low stock
              </span>
            ) : null}
          </div>

          {/* Top-right floating actions */}
          <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
            <motion.button
              type="button"
              onClick={handleWishlist}
              aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={wished}
              whileTap={{ scale: 0.85 }}
              animate={wishBurst ? { scale: [1, 1.3, 1] } : undefined}
              transition={{ duration: 0.3 }}
              className="relative flex size-9 items-center justify-center rounded-full border border-border/70 bg-surface/85 text-foreground shadow-sm backdrop-blur-md transition-colors hover:border-danger/40 hover:bg-surface"
            >
              <Heart className={cn("size-4 transition-colors", wished ? "fill-danger text-danger" : "text-text-muted")} />
            </motion.button>

            <button
              type="button"
              onClick={() => toggleCompare(productId)}
              aria-label={comparing ? "Remove from compare" : "Add to compare"}
              aria-pressed={comparing}
              title="Compare"
              className={cn(
                "flex size-9 items-center justify-center rounded-full border border-border/70 bg-surface/85 shadow-sm backdrop-blur-md transition-all hover:border-primary/40 hover:bg-surface",
                comparing
                  ? "opacity-100 text-primary"
                  : "text-text-muted md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100",
              )}
            >
              <GitCompare className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              aria-label={`Quick view ${product.title}`}
              title="Quick view"
              className="flex size-9 items-center justify-center rounded-full border border-border/70 bg-surface/85 text-text-muted shadow-sm backdrop-blur-md transition-all hover:border-primary/40 hover:bg-surface hover:text-primary md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Eye className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {product.brand ?? product.category_name ?? "ShopEase"}
            </p>
            {product.category_name && layout === "list" ? (
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                {product.category_name}
              </span>
            ) : null}
          </div>

          <Link
            href={href}
            className="line-clamp-2 min-h-[2.6rem] font-display text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
          >
            {product.title}
          </Link>

          <div className="flex items-center gap-1.5 text-xs">
            <div className="flex items-center gap-0.5">
              <Star className={cn("size-3.5", rating > 0 ? "fill-warning text-warning" : "text-text-muted/40")} />
              <span className="font-semibold text-foreground">{rating > 0 ? rating.toFixed(1) : "New"}</span>
            </div>
            <span className="text-text-muted">({count})</span>
            {typeof product.sold_count === "number" && product.sold_count > 0 ? (
              <span className="ml-auto text-[11px] text-text-muted">{product.sold_count} sold</span>
            ) : null}
          </div>

          <div className="mt-auto pt-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
                {formatBDT(currentPrice)}
              </span>
              {discountPrice ? (
                <span className="text-xs text-text-muted line-through">
                  {formatBDT(price)}
                </span>
              ) : null}
            </div>
            {savings > 0 ? (
              <p className="text-[11px] font-semibold text-success">
                Save {formatBDT(savings)}
              </p>
            ) : (
              <p className="text-[11px] text-text-muted">
                {outOfStock ? "Currently unavailable" : "Official warranty included"}
              </p>
            )}
          </div>

          <div className="pt-2 md:translate-y-1 md:opacity-95 md:transition-all md:duration-250 md:group-hover:translate-y-0 md:group-hover:opacity-100">
            <Button
              size="sm"
              className={cn(
                "w-full rounded-xl transition-all",
                justAdded && "bg-none bg-success text-white shadow-none",
              )}
              onClick={handleAddToCart}
              disabled={outOfStock}
            >
              {justAdded ? (
                <>
                  <Check className="size-4" /> Added
                </>
              ) : (
                <>
                  <ShoppingCart className="size-4" />
                  {outOfStock ? "Out of stock" : "Add to cart"}
                </>
              )}
            </Button>
          </div>
        </div>
      </article>

      <QuickViewModal
        product={quickViewOpen ? product : null}
        onClose={() => setQuickViewOpen(false)}
      />
    </>
  );
}

export function ProductCardSkeleton({ layout = "grid" }: { layout?: "grid" | "list" }) {
  return (
    <div
      className={cn(
        "flex w-full overflow-hidden rounded-2xl border border-border bg-surface",
        layout === "list" ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      <Skeleton
        className={cn(
          layout === "list" ? "aspect-square w-full sm:w-52 sm:shrink-0 rounded-none" : "aspect-square w-full rounded-none",
        )}
      />
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3.5 w-24" />
        <div className="mt-auto space-y-2 pt-2">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-9 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
