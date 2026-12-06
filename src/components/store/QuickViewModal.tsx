"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Check, ExternalLink, Heart, ShoppingCart, Star, X } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/api/types";
import {
  formatBDT,
  getProductImages,
  getProductPrice,
  getProductRating,
  getProductStock,
} from "@/lib/formatters";
import { useCartStore } from "@/stores/useCartStore";
import { useWishlistStore } from "@/stores/useWishlistStore";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/shared/ProductImage";
import { cn } from "@/lib/utils";

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const addItem = useCartStore((s) => s.addItem);
  const wishlist = useWishlistStore((s) => s.productIds);
  const toggleWishlist = useWishlistStore((s) => s.toggle);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, onClose]);

  if (!product) return null;

  const key = product.slug ?? product.id;
  const images = getProductImages(product);
  const { price, discountPrice, currentPrice, discountPercent, savings } = getProductPrice(product);
  const stock = getProductStock(product);
  const outOfStock = stock <= 0;
  const { rating, count } = getProductRating(product);
  const wished = wishlist.includes(key);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.title}`}
      onClick={onClose}
    >
      <div
        className="relative grid w-full max-w-3xl gap-6 overflow-hidden rounded-[20px] border border-border bg-surface p-5 shadow-2xl sm:grid-cols-2 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-full border border-border bg-background/80 text-foreground backdrop-blur transition-colors hover:bg-surface-2"
        >
          <X className="size-4" />
        </button>

        <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface-2 p-6">
          <ProductImage
            src={images[0]}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 90vw, 340px"
            className="object-contain p-4"
          />
          {discountPercent > 0 ? (
            <span className="absolute left-3 top-3 rounded-full bg-gradient-brand px-2.5 py-1 text-xs font-bold text-white shadow-sm">
              -{discountPercent}% OFF
            </span>
          ) : null}
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {product.brand ?? product.category_name ?? "ShopEase"}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold leading-snug text-foreground">
              {product.title}
            </h3>

            <div className="mt-2 flex items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="size-4 fill-warning text-warning" />
                {rating.toFixed(1)}
              </span>
              <span className="text-text-muted">({count} reviews)</span>
              <span className={cn("ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold", outOfStock ? "bg-surface-2 text-text-muted" : "bg-success/15 text-success")}>
                {outOfStock ? "Out of stock" : `${stock} in stock`}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
              <span className="font-display text-2xl font-extrabold text-foreground">
                {formatBDT(currentPrice)}
              </span>
              {discountPrice ? (
                <span className="text-sm text-text-muted line-through">
                  {formatBDT(price)}
                </span>
              ) : null}
              {savings > 0 ? (
                <span className="text-xs font-semibold text-success">
                  Save {formatBDT(savings)}
                </span>
              ) : null}
            </div>

            {product.short_description ? (
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-text-muted">
                {product.short_description}
              </p>
            ) : null}

            {product.warranty ? (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-text-muted">
                <Check className="size-3.5 text-success" />
                {product.warranty}
              </p>
            ) : null}
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="flex gap-2">
              <Button
                className="flex-1"
                disabled={outOfStock}
                onClick={() => {
                  addItem(product, 1);
                  toast.success("Added to cart");
                  onClose();
                }}
              >
                <ShoppingCart className="size-4" />
                {outOfStock ? "Out of stock" : "Add to cart"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Toggle wishlist"
                onClick={() => toggleWishlist(key)}
              >
                <Heart className={cn("size-4", wished && "fill-danger text-danger")} />
              </Button>
            </div>
            <Link
              href={`/products/${key}`}
              onClick={onClose}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-2"
            >
              View full details <ExternalLink className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
