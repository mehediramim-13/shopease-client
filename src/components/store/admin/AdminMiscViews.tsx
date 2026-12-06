"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiFetch } from "@/lib/api/client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Check, Loader2, Mail, MapPin, RefreshCw, Store, X } from "lucide-react";

function Table({ columns, rows }: { columns: string[]; rows: unknown[][] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            {columns.map((c) => (
              <th key={c} className="px-4 py-3 text-left font-medium text-text-muted">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border last:border-0">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3">{String(cell ?? "")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminOverview() {
  const dashboardQuery = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => apiFetch<{
      totals?: { revenue?: number | string | null; order_count?: number | string | null } | null;
      newCustomers?: number | string | null;
    }>("/admin/dashboard"),
    refetchInterval: 30_000,
  });
  const productCountQuery = useQuery({
    queryKey: ["admin", "product-count"],
    queryFn: getAdminProductCount,
    refetchInterval: 30_000,
  });
  const sellerCountQuery = useQuery({
    queryKey: ["admin", "seller-count"],
    queryFn: async () => {
      const sellers = await apiFetch<Array<{ seller_status?: string }>>("/admin/sellers");
      return sellers.filter((seller) => seller.seller_status === "approved").length;
    },
    refetchInterval: 30_000,
  });
  const totals = dashboardQuery.data?.totals;
  const kpis = [
    {
      label: "Revenue (30d)",
      value: dashboardQuery.isPending || dashboardQuery.isError || totals?.revenue == null
        ? "—"
        : `৳ ${Number(totals.revenue).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`,
    },
    {
      label: "Orders (30d)",
      value: dashboardQuery.isPending || dashboardQuery.isError
        ? "—"
        : formatDashboardCount(totals?.order_count),
    },
    {
      label: "New customers (30d)",
      value: dashboardQuery.isPending || dashboardQuery.isError
        ? "—"
        : formatDashboardCount(dashboardQuery.data?.newCustomers),
    },
    {
      label: "Approved sellers",
      value: sellerCountQuery.isPending || sellerCountQuery.isError
        ? "—"
        : formatDashboardCount(sellerCountQuery.data),
    },
    {
      label: "Products",
      value: productCountQuery.isPending || productCountQuery.isError
        ? "—"
        : formatDashboardCount(productCountQuery.data),
    },
  ];
  const hasError =
    dashboardQuery.isError || productCountQuery.isError || sellerCountQuery.isError;

  return (
    <div className="space-y-6">
      {hasError && (
        <p role="alert" className="rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
          Some dashboard stats could not be loaded. They will retry automatically.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-text-muted">{k.label}</p>
            <p className="mt-2 font-display text-2xl font-bold">{String(k.value)}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { href: "/admin/products", label: "Products" },
          { href: "/admin/categories", label: "Categories" },
          { href: "/admin/inventory", label: "Inventory" },
          { href: "/admin/orders", label: "Orders" },
          { href: "/admin/customers", label: "Customers" },
          { href: "/admin/sellers", label: "Sellers" },
          { href: "/admin/reviews", label: "Reviews" },
          { href: "/admin/coupons", label: "Coupons" },
          { href: "/admin/contact", label: "Contact messages" },
          { href: "/admin/settings", label: "Settings" },
          { href: "/admin/profile", label: "Profile" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:bg-surface-2">
            <p className="font-semibold">{l.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

const ADMIN_PRODUCTS_PAGE_SIZE = 100;

async function getAdminProductCount() {
  let page = 1;
  let count = 0;

  while (true) {
    const products = await apiFetch<Record<string, unknown>[]>("/admin/products", {
      query: { page, limit: ADMIN_PRODUCTS_PAGE_SIZE },
    });
    if (!Array.isArray(products)) {
      throw new Error("The admin products endpoint returned an invalid response.");
    }

    count += products.length;
    if (products.length < ADMIN_PRODUCTS_PAGE_SIZE) return count;
    page += 1;
  }
}

function formatDashboardCount(value: number | string | null | undefined) {
  const count = Number(value);
  return Number.isFinite(count) ? count.toLocaleString("en-BD") : "—";
}

export function AdminProductsView() {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/products"),
  });
  const products = Array.isArray(data) ? data : [];
  const approveProduct = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/admin/products/${encodeURIComponent(id)}/approve`, { method: "PATCH" }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
      ]);
      toast.success("Product approved and published to the store.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not approve this product."),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Products</h1>
        <p className="mt-1 text-sm text-text-muted">Review seller submissions and approve products before publishing.</p>
      </div>
      {isError ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm">
          <p className="font-semibold text-danger">Could not load products.</p>
          <Button className="mt-3" variant="secondary" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : isPending ? (
        <p className="text-sm text-text-muted">Loading products…</p>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="font-semibold">No products have been submitted.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-text-muted">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Seller</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Review</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const approved = product.is_approved === true;
                return (
                  <tr key={String(product.id)} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{String(product.title ?? "—")}</p>
                      <p className="mt-1 text-xs text-text-muted">{String(product.sku ?? "")}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{String(product.shop_name ?? product.seller_name ?? "Seller")}</p>
                      <p className="mt-1 text-xs text-text-muted">{String(product.seller_email ?? product.seller_id ?? "—")}</p>
                    </td>
                    <td className="px-4 py-3">৳ {Number(product.price ?? 0).toLocaleString("en-BD")}</td>
                    <td className="px-4 py-3">{String(product.stock_quantity ?? 0)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        approved ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                      }`}>
                        {approved ? "Approved" : "Pending review"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {!approved ? (
                        <Button
                          size="sm"
                          onClick={() => approveProduct.mutate(String(product.id))}
                          disabled={approveProduct.isPending}
                        >
                          {approveProduct.isPending && approveProduct.variables === String(product.id)
                            ? <Loader2 className="animate-spin" />
                            : <Check />}
                          Approve & publish
                        </Button>
                      ) : <span className="text-xs text-text-muted">Live</span>}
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

export function AdminCategoriesView() {
  const { data } = useQuery({ queryKey: ["admin", "categories"], queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/categories") });
  const list = Array.isArray(data) ? data : [];
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Categories</h1>
      <Table columns={["ID", "Name", "Slug"]} rows={list.map((c) => [c.id, c.name, c.slug])} />
    </div>
  );
}

export function AdminInventoryView() {
  const { data } = useQuery({ queryKey: ["admin", "low-stock"], queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/low-stock") });
  const list = Array.isArray(data) ? data : [];
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Inventory (low stock)</h1>
      <Table columns={["ID", "Title", "Stock"]} rows={list.map((p) => [p.id, p.title, p.stock ?? 0])} />
    </div>
  );
}

export function AdminOrdersView() {
  const { data, error, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/orders"),
    refetchInterval: 30_000,
  });
  const orders = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Orders</h1>
          <p className="mt-1 text-sm text-text-muted">Customer orders refresh automatically every 30 seconds.</p>
        </div>
        <Button variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
          <RefreshCw className={isFetching ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>

      {isError ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm">
          <p className="font-semibold text-danger">
            {error instanceof ApiError && error.status === 401
              ? "Your admin session was not accepted by the API."
              : error instanceof ApiError && error.status === 403
                ? "This account does not have permission to view admin orders."
                : "Orders could not be loaded."}
          </p>
          <p className="mt-1 text-text-muted">
            {error instanceof Error ? error.message : "Unknown API error"}
            {error instanceof ApiError ? ` (HTTP ${error.status})` : ""}
          </p>
          {error instanceof ApiError && error.status === 401 && (
            <Link
              href="/login?next=%2Fadmin%2Forders"
              className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90"
            >
              Sign in again
            </Link>
          )}
          <Button className="mt-3" variant="secondary" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : isPending ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
          <Loader2 className="mx-auto mb-2 size-5 animate-spin" />
          Loading customer orders…
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center">
          <p className="font-semibold">No customer orders yet</p>
          <p className="mt-1 text-sm text-text-muted">New orders will appear here automatically.</p>
        </div>
      ) : (
        <Table
          columns={["Order", "Customer", "Status", "Total", "Payment", "Date"]}
          rows={orders.map((order) => {
            const createdAt = order.created_at ? new Date(String(order.created_at)) : null;
            return [
              order.order_number ?? order.id ?? "—",
              [order.customer_name, order.customer_email].filter(Boolean).join(" · ") || "—",
              order.status ?? "placed",
              `৳ ${Number(order.total ?? 0).toLocaleString("en-BD")}`,
              order.payment_status ?? "pending",
              createdAt && !Number.isNaN(createdAt.getTime())
                ? createdAt.toLocaleDateString()
                : "—",
            ];
          })}
        />
      )}
    </div>
  );
}

export function AdminCustomersView() {
  const { data } = useQuery({ queryKey: ["admin", "customers"], queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/customers") });
  const realCustomers = Array.isArray(data) ? data : [];
  const hasRealCustomers = realCustomers.length > 0;
  
  const SAMPLE_CUSTOMERS = [
    { id: "USR-001", name: "Rahim Uddin", email: "rahim@example.com", active: true },
    { id: "USR-002", name: "Karim Hassan", email: "karim@example.com", active: true },
    { id: "USR-003", name: "Fatima Begum", email: "fatima@example.com", active: true },
    { id: "USR-004", name: "Abdul Karim", email: "abdul@example.com", active: false },
  ];
  
  const displayCustomers = hasRealCustomers ? realCustomers : SAMPLE_CUSTOMERS;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Customers</h1>
      {!hasRealCustomers && (
        <div className="rounded-xl border border-border bg-surface-2 p-4 text-sm text-text-muted">
          <p>Showing sample customers. Real customers will appear here after registration.</p>
        </div>
      )}
      <Table columns={["ID", "Name", "Email", "Active"]} rows={displayCustomers.map((c) => [c.id, c.name, c.email, c.active ? "Yes" : "No"])} />
    </div>
  );
}

export function AdminSellersView() {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["admin", "sellers"],
    queryFn: () => apiFetch<SellerApplication[]>("/admin/sellers"),
  });
  const applications = Array.isArray(data) ? data : [];
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "approved" | "rejected" }) =>
      apiFetch(`/admin/sellers/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: { status },
      }),
    onSuccess: (_result, variables) => {
      toast.success(
        variables.status === "approved"
          ? "Seller application approved."
          : "Seller application rejected.",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "sellers"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "seller-count"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("inconsistent types deduced for parameter $2")) {
        toast.error(
          "Approval failed because the backend seller_status enum query has a type mismatch. The backend SQL needs a type cast.",
        );
        return;
      }
      toast.error(message || "Could not update seller application.");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Seller applications</h1>
          <p className="mt-1 text-sm text-text-muted">
            Review applications and approve sellers before they can list products.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void refetch()} disabled={isPending}>
          <RefreshCw className={isPending ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>

      {isError ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm">
          <p className="font-semibold text-danger">Seller applications could not be loaded.</p>
          <p className="mt-1 text-text-muted">Check your connection and try again.</p>
          <Button className="mt-3" variant="secondary" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : isPending ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
          <Loader2 className="mx-auto mb-2 size-5 animate-spin" />
          Loading seller applications…
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center">
          <Store className="mx-auto size-9 text-text-muted" />
          <h2 className="mt-3 font-semibold">No seller applications yet</h2>
          <p className="mt-1 text-sm text-text-muted">New applications will appear here for review.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-text-muted">
                <th className="px-5 py-3 font-medium">Seller / shop</th>
                <th className="px-5 py-3 font-medium">Contact</th>
                <th className="px-5 py-3 font-medium">District</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((seller) => {
                const status = (seller.seller_status ?? "pending").toLowerCase();
                const pending = status === "pending" || status === "rejected";
                return (
                  <tr key={seller.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-foreground">{seller.shop_name || "Shop name unavailable"}</p>
                      <p className="mt-1 text-xs text-text-muted">{seller.name || seller.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="inline-flex items-center gap-1.5 text-text-muted">
                        <Mail className="size-3.5" />{seller.email}
                      </p>
                      {seller.phone ? <p className="mt-1 text-xs text-text-muted">{seller.phone}</p> : null}
                    </td>
                    <td className="px-5 py-4 text-text-muted">
                      {seller.district ? (
                        <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" />{seller.district}</span>
                      ) : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                        status === "approved"
                          ? "bg-success/10 text-success"
                          : status === "rejected"
                            ? "bg-danger/10 text-danger"
                            : "bg-warning/10 text-warning"
                      }`}>
                        {status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {pending ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => statusMutation.mutate({ id: seller.id, status: "approved" })}
                            disabled={statusMutation.isPending}
                          >
                            {statusMutation.isPending && statusMutation.variables?.id === seller.id
                              ? <Loader2 className="animate-spin" />
                              : <Check />}
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => statusMutation.mutate({ id: seller.id, status: "rejected" })}
                            disabled={statusMutation.isPending}
                          >
                            <X /> Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-text-muted">
                          {seller.is_active ? "Active" : "Not active"}
                        </span>
                      )}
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

interface SellerApplication {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  seller_status?: string | null;
  is_active?: boolean;
  shop_name?: string | null;
  shop_slug?: string | null;
  district?: string | null;
}

export function AdminReviewsView() {
  const { data } = useQuery({ queryKey: ["admin", "reviews"], queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/reviews") });
  const realReviews = Array.isArray(data) ? data : [];
  const hasRealReviews = realReviews.length > 0;
  
  const SAMPLE_REVIEWS = [
    { id: "REV-001", rating: 5, comment: "Excellent product, fast delivery!" },
    { id: "REV-002", rating: 4, comment: "Good quality, but packaging could be better." },
    { id: "REV-003", rating: 5, comment: "Best price in Bangladesh for RTX 4070." },
    { id: "REV-004", rating: 3, comment: "Average experience, delivery was late." },
  ];
  
  const displayReviews = hasRealReviews ? realReviews : SAMPLE_REVIEWS;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Reviews</h1>
      {!hasRealReviews && (
        <div className="rounded-xl border border-border bg-surface-2 p-4 text-sm text-text-muted">
          <p>Showing sample reviews. Real reviews will appear here when customers leave feedback.</p>
        </div>
      )}
      <Table columns={["ID", "Rating", "Comment"]} rows={displayReviews.map((r) => [r.id, r.rating ?? "—", r.comment ?? ""])} />
    </div>
  );
}

export function AdminCouponsView() {
  const { data } = useQuery({ queryKey: ["admin", "coupons"], queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/coupons") });
  const realCoupons = Array.isArray(data) ? data : [];
  const hasRealCoupons = realCoupons.length > 0;
  
  const SAMPLE_COUPONS = [
    { id: "CPN-001", code: "WELCOME10", discount: "10%", active: true },
    { id: "CPN-002", code: "EID20", discount: "20%", active: true },
    { id: "CPN-003", code: "FLASH50", discount: "৳500", active: false },
  ];
  
  const displayCoupons = hasRealCoupons ? realCoupons : SAMPLE_COUPONS;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Coupons</h1>
      {!hasRealCoupons && (
        <div className="rounded-xl border border-border bg-surface-2 p-4 text-sm text-text-muted">
          <p>Showing sample coupons. Real coupons will appear here after creation.</p>
        </div>
      )}
      <Table columns={["ID", "Code", "Discount", "Active"]} rows={displayCoupons.map((c) => [c.id, c.code, c.discount, c.active ? "Yes" : "No"])} />
    </div>
  );
}

export function AdminContactView() {
  const { data } = useQuery({ queryKey: ["admin", "contact"], queryFn: () => apiFetch<Record<string, unknown>[]>("/admin/contact") });
  const realContacts = Array.isArray(data) ? data : [];
  const hasRealContacts = realContacts.length > 0;
  
  const SAMPLE_CONTACTS = [
    { id: "MSG-001", name: "Ahmed Khan", email: "ahmed@example.com", message: "When will RTX 4080 be back in stock?" },
    { id: "MSG-002", name: "Sadia Rahman", email: "sadia@example.com", message: "My order ORD-2024-001 hasn't shipped yet." },
    { id: "MSG-003", name: "Mohammad Ali", email: "mohammad@example.com", message: "Do you offer bulk discounts for PC builds?" },
  ];
  
  const displayContacts = hasRealContacts ? realContacts : SAMPLE_CONTACTS;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Contact messages</h1>
      {!hasRealContacts && (
        <div className="rounded-xl border border-border bg-surface-2 p-4 text-sm text-text-muted">
          <p>Showing sample messages. Real messages will appear here when customers contact support.</p>
        </div>
      )}
      <Table columns={["ID", "Name", "Email", "Message"]} rows={displayContacts.map((m) => [m.id, m.name, m.email, m.message])} />
    </div>
  );
}

export function AdminSettingsView() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const { data: user } = useQuery({ queryKey: ["me"], queryFn: () => apiFetch<Record<string, unknown>>("/me") });
  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(String(user.name ?? ""));
      setPhone(String(user.phone ?? ""));
    }
  }, [user]);
  const mutation = useMutation({
    mutationFn: async () => apiFetch("/me", { method: "PATCH", body: { name, phone } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success("Settings saved.");
    },
    onError: (err: Error) => toast.error(err.message || "Could not save."),
  });
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1>
      <form className="space-y-4 rounded-2xl border border-border bg-surface p-6" onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Phone</label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving..." : "Save"}</Button>
      </form>
    </div>
  );
}
