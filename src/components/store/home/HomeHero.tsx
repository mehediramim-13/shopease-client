"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { getFlashDeals, getNewArrivals } from "@/lib/api/products";
import type { Product } from "@/lib/api/types";
import {
  formatBDT,
  getProductImages,
  getProductPrice,
  getProductRating,
  getProductStock,
} from "@/lib/formatters";
import { useCartStore } from "@/stores/useCartStore";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductImage } from "@/components/shared/ProductImage";
import { cn } from "@/lib/utils";

const AUTOPLAY_SECONDS = 6;

interface HomeHeroProps {
  initialDeals?: Product[];
  initialArrivals?: Product[];
}

export function HomeHero({ initialDeals, initialArrivals }: HomeHeroProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const addItem = useCartStore((s) => s.addItem);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const { data: deals, isPending: dealsPending } = useQuery({
    queryKey: ["products", "flash-deals"],
    queryFn: getFlashDeals,
    initialData: initialDeals && initialDeals.length > 0 ? initialDeals : undefined,
    staleTime: 60 * 1000,
  });

  const { data: arrivals, isPending: arrivalsPending } = useQuery({
    queryKey: ["products", "new-arrivals"],
    queryFn: getNewArrivals,
    initialData: initialArrivals && initialArrivals.length > 0 ? initialArrivals : undefined,
    staleTime: 60 * 1000,
  });

  const slides = useMemo(() => {
    const merged = [...(deals ?? []), ...(arrivals ?? [])];
    const seen = new Set<string>();
    const withImages: Product[] = [];

    for (const p of merged) {
      if (!p || !p.id || seen.has(p.id)) continue;
      if (getProductImages(p).length === 0) continue;
      seen.add(p.id);
      withImages.push(p);
    }

    // Discounted first (sorted by discount % desc), then newest
    withImages.sort((a, b) => {
      const pa = getProductPrice(a);
      const pb = getProductPrice(b);
      if (pa.hasDiscount !== pb.hasDiscount) {
        return pa.hasDiscount ? -1 : 1;
      }
      if (pa.hasDiscount && pb.hasDiscount && pa.discountPercent !== pb.discountPercent) {
        return pb.discountPercent - pa.discountPercent;
      }
      return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
    });

    return withImages.slice(0, 5);
  }, [deals, arrivals]);

  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  const activeSlide = slides[safeIndex];

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, AUTOPLAY_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const isLoading = !activeSlide && (dealsPending || arrivalsPending);

  const handleAddToCart = (product: Product) => {
    const key = product.slug ?? product.id;
    addItem(product, 1);
    setAddedId(key);
    toast.success("Added to cart", { description: product.title });
    setTimeout(() => setAddedId(null), 1000);
  };

  if (isLoading) {
    return (
      <section className="relative overflow-hidden border-b border-border/60 bg-background pb-16 pt-8 sm:pt-12">
        <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="order-2 space-y-5 lg:order-1 lg:col-span-6">
            <Skeleton className="h-7 w-52 rounded-full" />
            <Skeleton className="h-14 w-full max-w-lg rounded-2xl" />
            <Skeleton className="h-14 w-3/4 rounded-2xl" />
            <Skeleton className="h-5 w-full max-w-md" />
            <div className="flex gap-3 pt-2">
              <Skeleton className="h-12 w-36 rounded-xl" />
              <Skeleton className="h-12 w-36 rounded-xl" />
            </div>
          </div>
          <div className="order-1 lg:order-2 lg:col-span-6">
            <Skeleton className="aspect-[4/3] w-full rounded-3xl" />
          </div>
        </div>
      </section>
    );
  }

  // Fallback branded illustration composition if API returned 0 products
  if (!activeSlide) {
    return (
      <section className="relative overflow-hidden border-b border-border/60 bg-background pb-20 pt-10 sm:pt-14">
        <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-0 size-96 rounded-full bg-accent/10 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="order-2 lg:order-1 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary-soft px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="size-3.5" /> New arrivals · Genuine warranty
            </span>
            <h1 className="mt-5 font-display text-[clamp(2.25rem,4vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-foreground">
              Upgrade Your Setup with{" "}
              <span className="text-gradient-brand">Genuine PC Tech</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-text-muted">
              Genuine product, official warranty, fast delivery across Bangladesh — curated laptops, GPUs, CPUs, and accessories.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/products" className={buttonVariants({ size: "lg" })}>
                Shop now <ArrowRight className="size-4" />
              </Link>
              <Link href="/products?discountOnly=true" className={buttonVariants({ size: "lg", variant: "outline" })}>
                View deals
              </Link>
            </div>
          </div>
          <div className="order-1 lg:order-2 lg:col-span-6">
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/15 via-surface to-accent/15 p-8 shadow-card">
              <div className="size-64 rounded-full bg-gradient-hero opacity-25 blur-3xl" />
              <div className="relative text-center">
                <span className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-gradient-brand text-white shadow-xl">
                  <PackageCheck className="size-10" />
                </span>
                <p className="mt-4 font-display text-xl font-bold">Genuine Tech Hardware</p>
                <p className="mt-1 text-sm text-text-muted">Verified sellers &amp; official warranty</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const images = getProductImages(activeSlide);
  const { price, discountPrice, currentPrice, discountPercent } = getProductPrice(activeSlide);
  const stock = getProductStock(activeSlide);
  const { rating } = getProductRating(activeSlide);
  const slideKey = activeSlide.slug ?? activeSlide.id;
  const isAdded = addedId === slideKey;

  return (
    <section
      className="relative overflow-hidden border-b border-border/60 bg-background pb-16 pt-8 sm:pb-20 sm:pt-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Subtle dotted grid & radial gradient blobs */}
      <div aria-hidden="true" className="bg-hero-grid pointer-events-none absolute inset-0 opacity-75" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-24 size-[420px] rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 size-[420px] rounded-full bg-accent/10 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* LEFT COLUMN (Text) — order-2 on mobile, order-1 on desktop */}
        <div className="order-2 lg:order-1 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary-soft px-3.5 py-1.5 text-xs font-bold text-primary">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>New arrivals · Genuine warranty</span>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.25rem,4vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-foreground">
            Next-Gen Performance,{" "}
            <span className="text-gradient-brand">Genuine Tech</span>
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-text-muted sm:text-lg">
            Genuine product, official warranty, fast delivery across Bangladesh — explore verified laptops, PC components, and pro gear.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onClick={() => router.push(`/products/${slideKey}`)}
              className="rounded-xl px-7"
            >
              Shop now <ArrowRight className="size-4" />
            </Button>
            <Link
              href="/products?discountOnly=true"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "rounded-xl bg-surface/80 backdrop-blur-sm")}
            >
              View deals
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            {[
              { icon: ShieldCheck, label: "Official Warranty" },
              { icon: Truck, label: "Fast Delivery" },
              { icon: CreditCard, label: "Secure Payment" },
            ].map((chip) => {
              const Icon = chip.icon;
              return (
                <span
                  key={chip.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/85 px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs backdrop-blur-sm"
                >
                  <Icon className="size-3.5 text-primary" aria-hidden="true" />
                  {chip.label}
                </span>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN (Product Spotlight) — order-1 on mobile, order-2 on desktop */}
        <div
          className="order-1 lg:order-2 lg:col-span-6"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null || slides.length < 2) return;
            const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(delta) < 40) return;
            if (delta > 0) {
              setIndex((i) => (i - 1 + slides.length) % slides.length);
            } else {
              setIndex((i) => (i + 1) % slides.length);
            }
          }}
        >
          <div className="relative overflow-hidden rounded-[24px] border border-border bg-surface/85 p-4 shadow-card backdrop-blur-xl sm:p-6">
            {/* Soft glowing gradient circle behind image */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-linear-to-tr from-primary/25 via-primary-2/20 to-accent/25 blur-3xl"
            />

            {/* Floating mini-card: Rating */}
            <div className="animate-float-slow pointer-events-none absolute right-5 top-5 z-20 hidden items-center gap-1.5 rounded-2xl border border-border bg-surface/90 px-3 py-2 text-xs font-bold shadow-card backdrop-blur-md sm:flex">
              <Star className="size-3.5 fill-warning text-warning" />
              <span>{rating > 0 ? `${rating.toFixed(1)} Rated` : "Top Rated"}</span>
            </div>

            {/* Floating mini-card: Stock */}
            <div
              className="animate-float-slow pointer-events-none absolute left-5 top-20 z-20 hidden items-center gap-1.5 rounded-2xl border border-border bg-surface/90 px-3 py-2 text-xs font-semibold shadow-card backdrop-blur-md sm:flex"
              style={{ animationDelay: "1.2s" }}
            >
              <span className="size-2 rounded-full bg-success" />
              <span>{stock > 0 ? `In Stock · ${stock} left` : "Restocking soon"}</span>
            </div>

            {/* Offer / New Arrival Badge ON the image */}
            <div className="absolute left-5 top-5 z-20">
              {discountPercent > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-linear-to-r from-danger to-rose-500 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide text-white shadow-lg">
                  {`-${discountPercent}% OFF`}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-brand px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide text-white shadow-lg">
                  NEW ARRIVAL
                </span>
              )}
            </div>

            {/* Spotlight image area */}
            <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface-2/60">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.id}
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative h-full w-full"
                >
                  <Link href={`/products/${slideKey}`} className="relative block h-full w-full">
                    <ProductImage
                      src={images[0]}
                      alt={activeSlide.title}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 560px"
                      className="object-contain p-6 drop-shadow-[0_18px_28px_rgba(15,23,42,0.18)]"
                    />
                  </Link>
                </motion.div>
              </AnimatePresence>

              {/* Slide arrows */}
              {slides.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous featured product"
                    onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)}
                    className="absolute left-2.5 top-1/2 z-20 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/85 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-surface"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next featured product"
                    onClick={() => setIndex((i) => (i + 1) % slides.length)}
                    className="absolute right-2.5 top-1/2 z-20 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/85 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-surface"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </>
              ) : null}
            </div>

            {/* Overlapping glass info card at bottom of spotlight */}
            <div className="relative z-20 -mt-8 mx-2 rounded-2xl border border-border/90 bg-surface/90 p-4 shadow-card backdrop-blur-xl sm:mx-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    {activeSlide.brand ?? activeSlide.category_name ?? "Featured"}
                  </p>
                  <Link
                    href={`/products/${slideKey}`}
                    className="mt-0.5 block truncate font-display text-base font-bold text-foreground hover:text-primary sm:text-lg"
                  >
                    {activeSlide.title}
                  </Link>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-xl font-extrabold text-foreground">
                      {formatBDT(currentPrice)}
                    </span>
                    {discountPrice ? (
                      <span className="text-xs text-text-muted line-through">
                        {formatBDT(price)}
                      </span>
                    ) : null}
                  </div>
                </div>

                <Button
                  size="sm"
                  disabled={stock <= 0}
                  onClick={() => handleAddToCart(activeSlide)}
                  className={cn(
                    "shrink-0 rounded-xl px-4",
                    isAdded && "bg-none bg-success text-white",
                  )}
                >
                  {isAdded ? (
                    <>
                      <Check className="size-4" /> Added
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="size-4" /> Add to cart
                    </>
                  )}
                </Button>
              </div>

              {/* Dots + Progress bar */}
              {slides.length > 1 ? (
                <div className="mt-3 flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-1.5">
                    {slides.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Show slide ${i + 1}: ${s.title}`}
                        onClick={() => setIndex(i)}
                        className={cn(
                          "h-1.5 rounded-full transition-all",
                          i === safeIndex ? "w-7 bg-gradient-brand" : "w-1.5 bg-border hover:bg-text-muted",
                        )}
                      />
                    ))}
                  </div>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <motion.div
                      key={`${safeIndex}-${paused ? "paused" : "play"}`}
                      className="h-full origin-left bg-gradient-brand"
                      initial={{ scaleX: 0 }}
                      animate={paused || prefersReduced ? { scaleX: 1 } : { scaleX: 1 }}
                      transition={
                        paused || prefersReduced
                          ? { duration: 0 }
                          : { duration: AUTOPLAY_SECONDS, ease: "linear" }
                      }
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
