"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ArrowLeft, Check, CircleHelp, CreditCard, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Link from "next/link";

interface PaymentResultProps {
  mode: "success" | "fail" | "cancel";
  orderId?: string;
}

export function PaymentResult({ mode, orderId }: PaymentResultProps) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  const { data, isPending } = useQuery({
    queryKey: ["payments", "status", orderId],
    queryFn: () => apiFetch<Record<string, unknown>>(`/payments/status/${orderId}`),
    enabled: Boolean(orderId),
    refetchInterval: mode === "success" ? 3000 : false,
  });

  const payment = data?.payment as Record<string, unknown> | null | undefined;
  const order = data?.order as Record<string, unknown> | null | undefined;
  const status = (
    data?.status ??
    data?.paymentStatus ??
    data?.payment_status ??
    payment?.status ??
    order?.payment_status ??
    ""
  ).toString().toLowerCase();

  const retry = async () => {
    if (!orderId || retrying) return;
    setRetrying(true);
    try {
      const result = await apiFetch<Record<string, unknown>>("/payments/init", {
        method: "POST",
        body: { orderId },
      });
      const url = (
        result.GatewayPageURL ??
        result.gatewayUrl ??
        result.gateway_url ??
        result.url
      ) as string | undefined;
      if (!url) {
        throw new Error("The payment service did not return a checkout link.");
      }
      window.location.assign(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not retry payment.");
      setRetrying(false);
    }
  };

  if (mode === "success") {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-success/15">
          <Check className="size-10 text-success" aria-hidden="true" />
        </div>
        <h1 className="mt-6 font-display text-4xl font-bold tracking-tight">Order placed</h1>
        <p className="mt-3 text-text-muted">
          {orderId ? `Your order #${orderId} has been received.` : "Your order has been received."}
        </p>
        {orderId ? <p className="mt-2 text-sm text-text-muted">Payment status: {isPending ? "checking..." : status || "pending"}</p> : null}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {orderId ? <Button onClick={() => router.push(`/account/orders/${orderId}`)}>Track order</Button> : null}
          <Button variant="secondary" onClick={() => router.push("/products")}>Continue shopping</Button>
        </div>
      </div>
    );
  }

  if (mode === "fail") {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
        <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xl shadow-danger/5">
          <div className="relative overflow-hidden border-b border-danger/10 bg-gradient-to-br from-danger/10 via-background to-background px-6 py-10 text-center sm:px-12 sm:py-14">
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 size-56 rounded-full bg-danger/10 blur-3xl" />
            <div className="relative mx-auto flex size-20 items-center justify-center rounded-full border border-danger/15 bg-background shadow-lg shadow-danger/10">
              <XCircle className="size-10 text-danger" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <p className="relative mt-6 text-xs font-bold uppercase tracking-[0.2em] text-danger">Payment not completed</p>
            <h1 className="relative mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">We couldn&apos;t process that payment</h1>
            <p className="relative mx-auto mt-3 max-w-lg text-sm leading-6 text-text-muted sm:text-base">
              Don&apos;t worry—your order details are still here. You can try the payment again or choose another payment method from your orders.
            </p>
          </div>

          <div className="grid gap-6 px-6 py-7 sm:grid-cols-[1fr_auto] sm:items-center sm:px-10">
            <div className="space-y-4">
              {orderId ? (
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-background p-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <CreditCard className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-text-muted">Order reference</p>
                    <p className="mt-1 break-all font-mono text-sm font-semibold text-foreground">#{orderId}</p>
                  </div>
                </div>
              ) : null}
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
                <span>Your order is saved. No payment is recorded until it is confirmed.</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:min-w-48">
              {orderId ? (
                <Button onClick={retry} disabled={retrying} size="lg" className="w-full">
                  <RefreshCw className={retrying ? "animate-spin" : ""} aria-hidden="true" />
                  {retrying ? "Connecting..." : "Try payment again"}
                </Button>
              ) : null}
              <Button variant="secondary" size="lg" className="w-full" onClick={() => router.push("/account/orders")}>
                View my orders
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border bg-background/70 px-6 py-4 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-10">
            <Link href="/checkout" className="inline-flex items-center gap-2 font-medium text-text-muted transition-colors hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Return to checkout
            </Link>
            <Link href="/contact" className="inline-flex items-center gap-2 font-medium text-primary transition-colors hover:text-primary/80">
              <CircleHelp className="size-4" aria-hidden="true" />
              Need help? Contact support
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // cancel
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <XCircle className="mx-auto size-12 text-warning" aria-hidden="true" />
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">Payment cancelled</h1>
      <p className="mt-3 text-text-muted">You cancelled the payment. Your order is still saved and you can retry anytime.</p>
      {orderId ? <p className="mt-2 text-sm text-text-muted">Order: #{orderId}</p> : null}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {orderId ? (
          <Button onClick={retry} disabled={retrying}>
            {retrying ? "Starting retry..." : "Retry payment"}
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => router.push("/products")}>Continue shopping</Button>
      </div>
    </div>
  );
}
