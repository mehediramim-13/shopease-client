"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import Link from "next/link";
import { Package, ShoppingBag, Star, TrendingUp } from "lucide-react";

interface SellerDashboard {
  summary?: {
    revenue?: number | string | null;
    orders?: number | string | null;
  } | null;
}

interface SellerReview {
  rating?: number | string | null;
}

function formatCount(value: number | string | null | undefined) {
  const count = Number(value);
  return Number.isFinite(count) ? count.toLocaleString("en-BD") : "—";
}

export function SellerOverview() {
  const dashboardQuery = useQuery({
    queryKey: ["seller", "dashboard"],
    queryFn: () => apiFetch<SellerDashboard>("/seller/dashboard"),
    refetchInterval: 30_000,
  });
  const productsQuery = useQuery({
    queryKey: ["seller", "products"],
    queryFn: () => apiFetch<Record<string, unknown>[]>("/seller/products"),
    refetchInterval: 30_000,
  });
  const reviewsQuery = useQuery({
    queryKey: ["seller", "reviews"],
    queryFn: () => apiFetch<SellerReview[]>("/seller/reviews"),
    refetchInterval: 30_000,
  });

  const summary = dashboardQuery.data?.summary;
  const reviews = Array.isArray(reviewsQuery.data) ? reviewsQuery.data : [];
  const ratings = reviews
    .map((review) => Number(review.rating))
    .filter(Number.isFinite);
  const averageRating = ratings.length
    ? (ratings.reduce((total, rating) => total + rating, 0) / ratings.length).toFixed(1)
    : "—";

  const kpis = [
    {
      label: "Revenue",
      value: dashboardQuery.isPending || dashboardQuery.isError
        ? "—"
        : summary?.revenue == null
          ? "—"
          : `৳ ${Number(summary.revenue).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`,
      icon: TrendingUp,
    },
    {
      label: "Orders",
      value: dashboardQuery.isPending || dashboardQuery.isError
        ? "—"
        : formatCount(summary?.orders),
      icon: ShoppingBag,
    },
    {
      label: "Products",
      value: productsQuery.isPending || productsQuery.isError
        ? "—"
        : formatCount(productsQuery.data?.length),
      icon: Package,
    },
    {
      label: "Rating",
      value: reviewsQuery.isPending || reviewsQuery.isError ? "—" : averageRating,
      icon: Star,
    },
  ];

  const hasError =
    dashboardQuery.isError || productsQuery.isError || reviewsQuery.isError;

  return (
    <div className="space-y-6">
      {hasError && (
        <p role="alert" className="rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
          Some dashboard stats could not be loaded. They will retry automatically.
        </p>
      )}
      <div className="flex items-center justify-between">
        <Link href="/seller/products"><ButtonLink label="Manage products" /></Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center gap-3">
              <k.icon className="size-5 text-primary" />
              <p className="text-sm text-text-muted">{k.label}</p>
            </div>
            <p className="mt-2 font-display text-2xl font-bold">{k.value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { href: "/seller/products", label: "Products" },
          { href: "/seller/inventory", label: "Inventory" },
          { href: "/seller/orders", label: "Orders" },
          { href: "/seller/reviews", label: "Reviews" },
          { href: "/seller/earnings", label: "Earnings" },
          { href: "/seller/shop", label: "Shop profile" },
          { href: "/seller/settings", label: "Settings" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:bg-surface-2">
            <p className="font-semibold">{l.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ButtonLink({ label }: { label: string }) {
  return <span className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">{label}</span>;
}
