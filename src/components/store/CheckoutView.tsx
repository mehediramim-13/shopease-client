"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { getProductsByIds } from "@/lib/api/products";
import { syncGuestCart } from "@/lib/api/cart";
import { formatBDT, getProductPrice } from "@/lib/formatters";
import { useUser } from "@/lib/auth";
import { useCartStore } from "@/stores/useCartStore";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useMounted } from "@/hooks/useMounted";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Banknote, CreditCard, Smartphone, MapPin, Plus } from "lucide-react";
import { ApiError } from "@/lib/api/client";

const PAYMENT_METHODS = [
  { id: "cod", label: "Cash on Delivery", icon: Banknote, description: "Pay when your order arrives." },
  { id: "bkash", label: "bKash", icon: Smartphone, description: "Pay with your bKash wallet." },
  { id: "nagad", label: "Nagad", icon: Smartphone, description: "Pay with your Nagad wallet." },
  { id: "visa", label: "Visa", icon: CreditCard, description: "Pay with your Visa card." },
  { id: "mastercard", label: "Mastercard", icon: CreditCard, description: "Pay with your Mastercard." },
  { id: "test", label: "Test payment", icon: CreditCard, description: "Sandbox test payment." },
];

interface Address {
  id: string;
  full_name: string;
  name?: string;
  phone: string;
  division?: string;
  district?: string;
  address_line: string;
  address?: string;
  notes?: string;
  isDefault?: boolean;
}

interface OrderBody {
  items: Array<{ productId: string; qty: number }>;
  addressId: string;
  paymentMethod: string;
}

interface PaymentInitialization {
  GatewayPageURL?: string;
  gatewayUrl?: string;
  url?: string;
}

export function CheckoutView() {
  useRequireAuth({});
  const mounted = useMounted();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isPending: authPending } = useUser();
  const cartUserId = useCartStore((s) => s.userId);
  const cartReady = !authPending && cartUserId === (user?.id ?? null);
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clear);

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: "",
    phone: "",
    division: "",
    district: "",
    address: "",
    notes: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const ids = items.map((i) => i.productId);
  const { data: products, isPending } = useQuery({
    queryKey: ["products", "by-ids", ids.join(",")],
    queryFn: () => getProductsByIds(ids),
    enabled: mounted && cartReady && items.length > 0,
  });

  const { data: addresses } = useQuery({
    queryKey: ["addresses"],
    queryFn: () => apiFetch<Address[]>("/me/addresses"),
    enabled: mounted && cartReady,
  });

  const productsList = products ?? [];
  const addressesList = addresses ?? [];

  const subtotal = items.reduce((sum, item) => {
    const p = productsList.find((pr) => (pr.slug ?? pr.id) === item.productId || pr.id === item.productId);
    const current = p ? getProductPrice(p).currentPrice : 0;
    return sum + current * item.qty;
  }, 0);

  useEffect(() => {
    if (mounted && cartReady && items.length === 0) {
      router.replace("/cart");
    }
  }, [cartReady, mounted, items.length, router]);

  const saveAddressMutation = useMutation({
    mutationFn: (addr: Omit<Address, "id" | "isDefault">) => apiFetch<Address>("/me/addresses", { method: "POST", body: addr }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      setAddressId(saved.id);
      setSelectedAddress(saved);
      setShowNewAddressForm(false);
      setFieldErrors({});
      toast.success("Address saved. You can now proceed to payment.");
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError && err.errors) {
        const newErrors = Object.fromEntries(
          err.errors
            .filter((e): e is { path: string; message: string } => !!e.path && !!e.message)
            .map((e) => [e.path, e.message]),
        );
        setFieldErrors(newErrors);
      }
      toast.error(err instanceof Error ? err.message : "Could not save address.");
    },
  });

  const validateNewAddress = () => {
    const errors: Record<string, string> = {};
    if (!newAddress.name.trim()) errors.name = "Full name is required";
    if (!newAddress.phone.trim()) errors.phone = "Phone is required";
    if (!newAddress.address.trim()) errors.address = "Full address is required";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveNewAddress = () => {
    if (validateNewAddress()) {
      saveAddressMutation.mutate({
        full_name: newAddress.name,
        phone: newAddress.phone,
        division: newAddress.division,
        district: newAddress.district,
        address_line: newAddress.address,
        notes: newAddress.notes,
      });
    }
  };

  const handleAddressSelect = (addr: Address) => {
    console.log("Address clicked:", addr.id, addr);
    setSelectedAddress(addr);
    setAddressId(addr.id);
    setShowNewAddressForm(false);
    setFieldErrors({});
    setStep(2);
  };

  const placeOrder = async () => {
    if (!addressId) {
      toast.error("Please select or add a delivery address.");
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    setFieldErrors({});

    try {
      // Build product map for slug -> UUID resolution
      const productMap = new Map<string, { id: string; slug?: string }>();
      for (const p of productsList) {
        if (p.id) {
          productMap.set(p.id, { id: p.id, slug: p.slug });
          if (p.slug) productMap.set(p.slug, { id: p.id, slug: p.slug });
        }
      }
      await syncGuestCart(items, productMap);

      const orderItems = items.map((i) => {
        const matched = productsList.find((p) => (p.slug ?? p.id) === i.productId || p.id === i.productId);
        return { productId: matched?.id ?? i.productId, qty: i.qty };
      });

      const orderBody: OrderBody = {
        items: orderItems,
        addressId,
        paymentMethod,
      };

      const order = await apiFetch<{ id?: string; orderId?: string } | string>("/orders", {
        method: "POST",
        body: orderBody,
      });

      const orderId = typeof order === "string" ? order : (order.id ?? order.orderId ?? "");
      if (!orderId) {
        toast.error("Order placed but no order ID was returned. Please check your orders.");
        return;
      }

      clearCart();
      queryClient.invalidateQueries({ queryKey: ["cart"] });

      if (paymentMethod === "cod") {
        router.push(`/payment/success?orderId=${encodeURIComponent(orderId)}&method=cod`);
        return;
      }

      const payment = await apiFetch<PaymentInitialization>("/payments/init", {
        method: "POST",
        body: { orderId, method: paymentMethod },
      });

      const gatewayUrl = payment.GatewayPageURL ?? payment.gatewayUrl ?? payment.url;
      if (gatewayUrl) {
        window.location.assign(gatewayUrl);
      } else {
        router.push(`/payment/fail?orderId=${encodeURIComponent(orderId)}`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const newErrors = Object.fromEntries(
          err.errors
            .filter((e): e is { path: string; message: string } => !!e.path && !!e.message)
            .map((e) => [e.path, e.message]),
        );
        setFieldErrors(newErrors);
        if (Object.keys(newErrors).length > 0) {
          toast.error("Please fix the errors below.");
        } else {
          toast.error(err.message);
        }
      } else {
        toast.error(err instanceof Error ? err.message : "Could not place your order. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const canProceedToPayment = addressId !== null;
  const canPlaceOrder = addressId !== null && !submitting && !isPending;

  const steps = [
    { id: 1, label: "Address" },
    { id: 2, label: "Payment" },
    { id: 3, label: "Review" },
  ];

  if (!mounted || !cartReady) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Checkout</h1>
        <p className="mt-1 text-sm text-text-muted">Complete your order in three simple steps.</p>
      </div>

      <ol className="flex items-center gap-3 text-sm">
        {steps.map((s, idx) => (
          <li key={s.id} className="flex items-center gap-3">
            <span className={`flex size-8 items-center justify-center rounded-full font-semibold ${step >= s.id ? "bg-gradient-brand text-white" : "bg-surface-2 text-text-muted"}`}>
              {s.id}
            </span>
            <span className={step >= s.id ? "font-semibold" : "text-text-muted"}>{s.label}</span>
            {idx < steps.length - 1 ? <span className="h-px w-6 bg-border" /> : null}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="font-display text-xl font-bold">Delivery address</h2>

          {addressesList.length > 0 && (
            <div className="mt-5 space-y-3">
              <p className="text-sm font-medium">Saved addresses</p>
              <div className="space-y-3" role="radiogroup" aria-label="Select delivery address">
                {addressesList.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => handleAddressSelect(addr)}
                    className={`w-full flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                      addressId === addr.id
                        ? "border-primary bg-primary-soft"
                        : "border-border bg-surface hover:bg-surface-2"
                    }`}
                    role="radio"
                    aria-checked={addressId === addr.id}
                  >
                    <div
                      className={`mt-1 size-4 shrink-0 rounded-full border-2 flex items-center justify-center ${
                        addressId === addr.id ? "border-primary bg-primary" : "border-border bg-surface"
                      }`}
                      aria-hidden="true"
                    >
                      {addressId === addr.id && <div className="size-1.5 rounded-full bg-white" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{addr.full_name ?? addr.name}</p>
                        {addr.isDefault && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-primary-soft text-primary">Default</span>
                        )}
                      </div>
                      <p className="text-sm text-text-muted">{addr.phone}</p>
                      <p className="text-sm text-text-muted">
                        {addr.address_line ?? addr.address}{addr.district ? `, ${addr.district}` : ""}{addr.division ? `, ${addr.division}` : ""}
                      </p>
                      {addr.notes && <p className="text-xs text-text-muted mt-1">Notes: {addr.notes}</p>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between">
            <span className="text-sm text-text-muted">
              {addressesList.length === 0 ? "No saved addresses." : "Or add a new one"}
            </span>
            <Button
              variant={showNewAddressForm ? "secondary" : "outline"}
              size="sm"
              onClick={() => setShowNewAddressForm(!showNewAddressForm)}
            >
              <Plus className="mr-2 size-4" /> {showNewAddressForm ? "Cancel" : "Add new address"}
            </Button>
          </div>

          {showNewAddressForm && (
            <div className="mt-5 rounded-xl border border-border bg-surface-2 p-5 space-y-4">
              <h3 className="font-display text-lg font-semibold">New address</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="co-name">Full name</Label>
                  <Input
                    id="co-name"
                    value={newAddress.name}
                    onChange={(e) => {
                      setNewAddress({ ...newAddress, name: e.target.value });
                      if (fieldErrors.name) clearFieldError("name");
                    }}
                    className={fieldErrors.name ? "border-danger" : ""}
                  />
                  {fieldErrors.name && <p className="mt-1 text-sm text-danger">{fieldErrors.name}</p>}
                </div>
                <div>
                  <Label htmlFor="co-phone">Phone</Label>
                  <Input
                    id="co-phone"
                    value={newAddress.phone}
                    onChange={(e) => {
                      setNewAddress({ ...newAddress, phone: e.target.value });
                      if (fieldErrors.phone) clearFieldError("phone");
                    }}
                    className={fieldErrors.phone ? "border-danger" : ""}
                  />
                  {fieldErrors.phone && <p className="mt-1 text-sm text-danger">{fieldErrors.phone}</p>}
                </div>
                <div>
                  <Label htmlFor="co-division">Division</Label>
                  <Input
                    id="co-division"
                    value={newAddress.division}
                    onChange={(e) => setNewAddress({ ...newAddress, division: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="co-district">District</Label>
                  <Input
                    id="co-district"
                    value={newAddress.district}
                    onChange={(e) => setNewAddress({ ...newAddress, district: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="co-address">Full address</Label>
                  <Input
                    id="co-address"
                    value={newAddress.address}
                    onChange={(e) => {
                      setNewAddress({ ...newAddress, address: e.target.value });
                      if (fieldErrors.address) clearFieldError("address");
                    }}
                    className={fieldErrors.address ? "border-danger" : ""}
                  />
                  {fieldErrors.address && <p className="mt-1 text-sm text-danger">{fieldErrors.address}</p>}
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="co-notes">Notes (optional)</Label>
                  <Input
                    id="co-notes"
                    value={newAddress.notes}
                    onChange={(e) => setNewAddress({ ...newAddress, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={handleSaveNewAddress} disabled={saveAddressMutation.isPending}>
                  {saveAddressMutation.isPending ? "Saving..." : "Save address"}
                </Button>
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <Button onClick={() => (canProceedToPayment ? setStep(2) : undefined)} disabled={!canProceedToPayment}>
              Continue to payment
            </Button>
            {addressId === null && (
              <p className="mt-2 text-sm text-text-muted text-center w-full">Select a saved address or add a new one to continue.</p>
            )}
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="font-display text-xl font-bold">Payment method</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id)}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  paymentMethod === m.id ? "border-primary bg-primary-soft" : "border-border bg-surface hover:bg-surface-2"
                }`}
              >
                <m.icon className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold">{m.label}</p>
                  <p className="text-sm text-text-muted">{m.description}</p>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-6 flex justify-between">
            <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
            <Button onClick={() => setStep(3)}>Review order</Button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="font-display text-xl font-bold">Review and place order</h2>
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-primary" />
                <p className="text-sm font-semibold">Deliver to</p>
              </div>
              {selectedAddress && (
                <>
                  <p className="mt-1 text-sm text-text-muted">{selectedAddress.full_name ?? selectedAddress.name} · {selectedAddress.phone}</p>
                  <p className="text-sm text-text-muted">
                    {selectedAddress.address_line ?? selectedAddress.address}{selectedAddress.district ? `, ${selectedAddress.district}` : ""}{selectedAddress.division ? `, ${selectedAddress.division}` : ""}
                  </p>
                  {selectedAddress.notes && <p className="text-xs text-text-muted mt-1">Notes: {selectedAddress.notes}</p>}
                </>
              )}
            </div>
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <p className="text-sm font-semibold">Payment</p>
              <p className="mt-1 text-sm text-text-muted">{PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <p className="text-sm font-semibold">Items ({items.length})</p>
              <p className="mt-1 text-sm text-text-muted">Subtotal: {formatBDT(subtotal)}</p>
            </div>
          </div>
          <div className="mt-6 flex justify-between">
            <Button variant="ghost" onClick={() => setStep(2)} disabled={submitting}>Back</Button>
            <Button onClick={placeOrder} disabled={!canPlaceOrder}>
              {submitting ? "Placing order..." : "Place order"}
            </Button>
          </div>
          {addressId === null && (
            <p className="mt-2 text-sm text-danger text-center">Please go back and select an address before placing your order.</p>
          )}
        </section>
      )}
    </div>
  );
}