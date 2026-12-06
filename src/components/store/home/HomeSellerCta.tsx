import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Reveal } from "@/components/shared/MotionPrimitives";
import { cn } from "@/lib/utils";

export function HomeSellerCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-emerald-600 via-teal-600 to-emerald-500 p-8 text-white shadow-card sm:p-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/15 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                <Store className="size-3.5" /> Partner marketplace
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
                Sell on ShopEase
              </h2>
              <p className="mt-2 text-sm text-white/90 sm:text-base">
                Open your verified storefront and reach thousands of buyers across Bangladesh looking for genuine hardware and laptops.
              </p>
            </div>
            <Link
              href="/seller/signup"
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-none bg-white text-emerald-700 shadow-lg hover:bg-white/95",
              )}
            >
              Become a seller <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
