"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { Package } from "lucide-react";
import { OrderTimeline } from "@/components/shared/OrderTimeline";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";
import Link from "next/link";

interface OrderDetailViewProps {
  id: string;
}

export function OrderDetailView({ id }: OrderDetailViewProps) {
  const queryClient = useQueryClient();
  const { data: order, isPending } = useQuery({ queryKey: ["order", id], queryFn: () => apiFetch<Record<string, unknown>>(`/orders/${id}`) });

  const cancelMutation = useMutation({
    mutationFn: async () => apiFetch(`/orders/${id}/cancel`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      toast.success("Order cancelled.");
    },
    onError: (err: Error) => toast.error(err.message || "Could not cancel order."),
  });
  const receiptMutation = useMutation({
    mutationFn: () => apiFetch(`/orders/${id}/received`, { method: "POST" }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["order", id] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
      ]);
      toast.success("Receipt confirmed. The seller can now complete the order.");
    },
    onError: (err: Error) => toast.error(err.message || "Could not confirm receipt."),
  });

  if (isPending) return <p className="text-sm text-text-muted">Loading order...</p>;
  if (!order) return <EmptyState icon={Package} title="Order not found" description="We could not find this order." />;

  const items = (order.items ?? order.order_items ?? []) as Record<string, unknown>[];
  const status = (order.status ?? "placed").toString();
  const cancelled = status.toLowerCase() === "cancelled" || status.toLowerCase() === "canceled";

  const handlePrint = () => {
    if (typeof window !== "undefined") window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold tracking-tight">Order #{String(order.id)}</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint}>Print invoice</Button>
          {!cancelled && (status.toLowerCase() === "placed" || status.toLowerCase() === "pending") ? (
            <Button variant="destructive" onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}>
              {cancelMutation.isPending ? "Cancelling..." : "Cancel order"}
            </Button>
          ) : null}
          {status.toLowerCase() === "shipped" && !order.customer_received_at ? (
            <Button onClick={() => receiptMutation.mutate()} disabled={receiptMutation.isPending}>
              {receiptMutation.isPending ? "Confirming…" : "I received my order"}
            </Button>
          ) : null}
        </div>
      </div>

      <OrderTimeline status={status} cancelled={cancelled} />
      {order.customer_received_at ? (
        <p className="rounded-xl border border-success/20 bg-success/5 p-4 text-sm text-success">
          You confirmed receipt. The seller will mark the order complete.
        </p>
      ) : null}

      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-semibold">Items</h2>
        <ul className="mt-4 divide-y divide-border">
          {items.map((it: Record<string, unknown>, idx: number) => (
            <li key={idx} className="flex items-center justify-between py-3">
              <div>
                <p className="font-semibold">{String(it.title ?? it.product_title ?? it.product_id ?? "")}</p>
                <p className="text-sm text-text-muted">Qty {String(it.qty ?? it.quantity ?? 1)}</p>
              </div>
              <p className="font-semibold">৳ {Number(it.price ?? it.unit_price ?? 0).toLocaleString()}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-semibold">Delivery address</h2>
          <p className="mt-2 text-sm text-text-muted">{String(order.address ?? order.shipping_address ?? "—")}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-semibold">Payment</h2>
          <p className="mt-2 text-sm text-text-muted">{String(order.payment_method ?? "—")}</p>
          <p className="text-sm text-text-muted">Status: {String(order.payment_status ?? "—")}</p>
          <p className="mt-2 font-display text-lg font-bold">Total: ৳ {Number(order.total ?? order.grand_total ?? 0).toLocaleString()}</p>
        </div>
      </div>

      <Link href="/account/orders" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Back to orders</Link>
    </div>
  );
}
