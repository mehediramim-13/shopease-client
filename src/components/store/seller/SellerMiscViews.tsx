"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export function SellerInventoryView() {
  const { data } = useQuery({ queryKey: ["seller", "products"], queryFn: () => apiFetch<Record<string, unknown>[]>("/seller/products") });
  const realProducts = Array.isArray(data) ? data : [];
  const hasRealProducts = realProducts.length > 0;
  
  const SAMPLE_PRODUCTS = [
    { id: "PRD-001", title: "NVIDIA GeForce RTX 4070 Ti 12GB", stock: 15, low_stock_threshold: 5 },
    { id: "PRD-002", title: "AMD Ryzen 7 7800X3D Processor", stock: 8, low_stock_threshold: 3 },
    { id: "PRD-003", title: "Corsair Vengeance 32GB DDR5-6000", stock: 25, low_stock_threshold: 5 },
    { id: "PRD-004", title: "Samsung 990 Pro 2TB NVMe SSD", stock: 3, low_stock_threshold: 5 },
    { id: "PRD-005", title: "ASUS ROG Strix Z790-E Motherboard", stock: 5, low_stock_threshold: 2 },
  ];
  
  const displayProducts = hasRealProducts ? realProducts : SAMPLE_PRODUCTS;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Inventory</h1>
      {!hasRealProducts && (
        <div className="rounded-xl border border-border bg-surface-2 p-4 text-sm text-text-muted">
          <p>Showing sample inventory. Real data will appear here after adding products.</p>
        </div>
      )}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border"><th className="px-4 py-3 text-left font-medium text-text-muted">Product</th><th className="px-4 py-3 text-left font-medium text-text-muted">Stock</th><th className="px-4 py-3 text-left font-medium text-text-muted">Threshold</th></tr></thead>
          <tbody>
            {displayProducts.map((p: Record<string, unknown>) => (
              <tr key={String(p.id)} className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-medium">{String(p.title ?? "")}</td>
                <td className="px-4 py-3">{String(p.stock ?? 0)}</td>
                <td className="px-4 py-3">{String(p.low_stock_threshold ?? "—")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SellerOrdersView() {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["seller", "orders"],
    queryFn: () => apiFetch<Record<string, unknown>[]>("/seller/orders"),
    refetchInterval: 30_000,
  });
  const rows = Array.isArray(data) ? data : [];
  const groupedOrders = new Map<string, { order: Record<string, unknown>; items: Record<string, unknown>[] }>();
  for (const item of rows) {
    const orderId = String(item.order_id ?? "");
    if (!orderId) continue;
    const group = groupedOrders.get(orderId);
    if (group) group.items.push(item);
    else groupedOrders.set(orderId, { order: item, items: [item] });
  }
  const orders = Array.from(groupedOrders.entries());
  const updateOrder = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/seller/orders/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: { status },
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller", "orders"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "orders"] }),
        queryClient.invalidateQueries({ queryKey: ["seller", "dashboard"] }),
      ]);
      toast.success("Order status updated.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not update order."),
  });
  const nextStatus: Record<string, { status: string; label: string }> = {
    placed: { status: "confirmed", label: "Confirm order" },
    confirmed: { status: "packed", label: "Mark packed" },
    packed: { status: "shipped", label: "Mark shipped" },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Orders</h1>
        <p className="mt-1 text-sm text-text-muted">Orders refresh automatically every 30 seconds.</p>
      </div>
      {isError ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm">
          <p className="font-semibold text-danger">Could not load your orders.</p>
          <Button className="mt-3" variant="secondary" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : isPending ? (
        <p className="text-sm text-text-muted">Loading orders…</p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="font-semibold">No customer orders yet</p>
          <p className="mt-1 text-sm text-text-muted">Orders containing your products will appear here.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map(([orderId, group]) => {
            const order = group.order;
            const itemStatus = String(group.items[0]?.item_status ?? order.order_status ?? "placed");
            const currentAction = nextStatus[itemStatus];
            const customerReceived = Boolean(order.customer_received_at);
            const canComplete = itemStatus === "shipped" && customerReceived;
            const paymentWaiting =
              order.payment_method !== "cod" && order.payment_status !== "paid";
            const address = (
              order.address_snapshot && typeof order.address_snapshot === "object"
                ? order.address_snapshot
                : {}
            ) as Record<string, unknown>;
            const itemTotal = group.items.reduce(
              (total, item) => total + Number(item.line_total ?? 0),
              0,
            );
            const action = currentAction ?? (canComplete
              ? { status: "delivered", label: "Complete order" }
              : null);

            return (
              <li key={orderId} className="space-y-4 rounded-2xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">Order #{String(order.order_number ?? orderId)}</p>
                    <p className="mt-1 text-sm capitalize text-text-muted">
                      {itemStatus} · {group.items.length} item(s) · ৳ {itemTotal.toLocaleString("en-BD")}
                    </p>
                  </div>
                  {action ? (
                    <Button
                      onClick={() => updateOrder.mutate({ id: orderId, status: action.status })}
                      disabled={updateOrder.isPending || paymentWaiting}
                    >
                      {updateOrder.isPending && updateOrder.variables?.id === orderId
                        ? "Updating…"
                        : action.label}
                    </Button>
                  ) : null}
                </div>

                <ul className="divide-y divide-border rounded-xl border border-border px-4">
                  {group.items.map((item) => (
                    <li key={String(item.id)} className="flex justify-between gap-4 py-3 text-sm">
                      <span>{String(item.title_snapshot ?? "Product")} × {String(item.quantity ?? 1)}</span>
                      <span className="whitespace-nowrap">৳ {Number(item.line_total ?? 0).toLocaleString("en-BD")}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap justify-between gap-3 text-sm text-text-muted">
                  <span>
                    Deliver to: {[
                      address.full_name,
                      address.phone,
                      address.address_line,
                      address.area,
                      address.district,
                    ].filter(Boolean).join(" · ") || "Address unavailable"}
                  </span>
                  {paymentWaiting ? <span className="text-warning">Waiting for online payment</span> : null}
                  {itemStatus === "shipped" && !customerReceived ? (
                    <span>Waiting for customer to confirm receipt</span>
                  ) : null}
                  {canComplete ? <span className="text-success">Customer confirmed receipt</span> : null}
                  {itemStatus === "delivered" ? <span className="text-success">Completed</span> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function SellerReviewsView() {
  const { data } = useQuery({ queryKey: ["seller", "reviews"], queryFn: () => apiFetch<Record<string, unknown>[]>("/seller/reviews") });
  const realReviews = Array.isArray(data) ? data : [];
  const hasRealReviews = realReviews.length > 0;
  
  const SAMPLE_REVIEWS = [
    { id: "REV-001", rating: 5, comment: "Excellent graphics card, runs cool and quiet!", product: "RTX 4070 Ti" },
    { id: "REV-002", rating: 4, comment: "Great CPU for gaming, but runs a bit hot.", product: "Ryzen 7 7800X3D" },
    { id: "REV-003", rating: 5, comment: "Fast RAM, easy to install, XMP worked instantly.", product: "Corsair 32GB DDR5" },
    { id: "REV-004", rating: 3, comment: "Good SSD but packaging was damaged.", product: "Samsung 990 Pro 2TB" },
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
      <ul className="space-y-3">
        {displayReviews.map((r: Record<string, unknown>) => (
          <li key={String(r.id)} className="rounded-2xl border border-border bg-surface p-4">
            <p className="font-medium text-sm text-text-muted">{String(r.product ?? "")}</p>
            <p className="text-sm">{String(r.comment ?? "")}</p>
            <p className="mt-1 text-xs text-text-muted">Rating: {String(r.rating ?? "—")}/5</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SellerEarningsView() {
  const { data } = useQuery({ queryKey: ["seller", "earnings"], queryFn: () => apiFetch<Record<string, unknown>>("/seller/earnings") });
  const d = (data ?? {}) as Record<string, unknown>;
  const hasRealData = Object.keys(d).length > 0;
  
  const SAMPLE_EARNINGS = {
    total_revenue: 1254500,
    this_month: 185000,
    pending_payout: 45000,
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Earnings</h1>
      {!hasRealData && (
        <div className="rounded-xl border border-border bg-surface-2 p-4 text-sm text-text-muted">
          <p>Showing sample earnings. Real data will appear here after sales.</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total revenue", value: hasRealData ? (d.total_revenue ?? d.revenue ?? 0) : SAMPLE_EARNINGS.total_revenue },
          { label: "This month", value: hasRealData ? (d.this_month ?? d.monthly_revenue ?? 0) : SAMPLE_EARNINGS.this_month },
          { label: "Pending payout", value: hasRealData ? (d.pending_payout ?? d.pending ?? 0) : SAMPLE_EARNINGS.pending_payout },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-text-muted">{k.label}</p>
            <p className="mt-2 font-display text-2xl font-bold">৳ {Number(k.value).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SellerShopView() {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery({ queryKey: ["seller", "profile"], queryFn: () => apiFetch<Record<string, unknown>>("/seller/profile") });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    if (profile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(String(profile.shop_name ?? profile.name ?? ""));
      setDescription(String(profile.description ?? ""));
      setPhone(String(profile.phone ?? ""));
      setAddress(String(profile.address ?? ""));
    }
  }, [profile]);

  const mutation = useMutation({
    mutationFn: async () => apiFetch("/seller/profile", { method: "PATCH", body: { shop_name: name, description, phone, address } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller", "profile"] });
      toast.success("Shop profile updated.");
    },
    onError: (err: Error) => toast.error(err.message || "Could not update shop."),
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Shop profile</h1>
      <form className="space-y-4 rounded-2xl border border-border bg-surface p-6" onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Shop name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Phone</label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Address</label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
        <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving..." : "Save changes"}</Button>
      </form>
    </div>
  );
}

export function SellerSettingsView() {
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
    onSuccess: () => toast.success("Settings saved."),
    onError: (err: Error) => toast.error(err.message || "Could not save settings."),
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
