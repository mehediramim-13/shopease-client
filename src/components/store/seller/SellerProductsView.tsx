"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function SellerProductsView() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["seller", "products"],
    queryFn: () => apiFetch<Record<string, unknown>[]>("/seller/products"),
  });
  const products = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold tracking-tight">Products</h1>
        <Link href="/seller/products/new"><Button>Add product</Button></Link>
      </div>
      {isError ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm">
          <p className="font-semibold text-danger">Could not load your products.</p>
          <Button className="mt-3" variant="secondary" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : isPending ? (
        <p className="text-sm text-text-muted">Loading products…</p>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="font-semibold">No products submitted yet</p>
          <p className="mt-1 text-sm text-text-muted">Add a product to send it to admin for review.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-3 text-left font-medium text-text-muted">Product</th>
                <th className="px-4 py-3 text-left font-medium text-text-muted">SKU</th>
                <th className="px-4 py-3 text-left font-medium text-text-muted">Price</th>
                <th className="px-4 py-3 text-left font-medium text-text-muted">Stock</th>
                <th className="px-4 py-3 text-left font-medium text-text-muted">Review status</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const approved = product.is_approved === true;
                const active = product.is_active === true;
                return (
                  <tr key={String(product.id)} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">{String(product.title ?? "—")}</td>
                    <td className="px-4 py-3 text-text-muted">{String(product.sku ?? "—")}</td>
                    <td className="px-4 py-3">৳ {Number(product.price ?? 0).toLocaleString("en-BD")}</td>
                    <td className="px-4 py-3">{String(product.stock_quantity ?? 0)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        !approved
                          ? "bg-warning/10 text-warning"
                          : active
                            ? "bg-success/10 text-success"
                            : "bg-surface-2 text-text-muted"
                      }`}>
                        {!approved ? "Pending admin approval" : active ? "Approved · active" : "Approved · inactive"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
