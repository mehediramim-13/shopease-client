"use client";

import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { useCartStore } from "@/stores/useCartStore";
import type { Product } from "@/lib/api/types";
import { ProductCard } from "@/components/store/ProductCard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";

export function WishlistView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const addItem = useCartStore((s) => s.addItem);
  const { data: wishlist } = useQuery({ queryKey: ["wishlist"], queryFn: () => apiFetch<Record<string, unknown>[]>("/wishlist") });
  const removeMutation = useMutation({
    mutationFn: async (id: string) => apiFetch(`/wishlist/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
  });

  const list = Array.isArray(wishlist) ? wishlist : [];

  if (list.length === 0) {
    return <EmptyState icon={Heart} title="Your wishlist is empty" description="Save products you love and come back to them anytime." action={<Button onClick={() => router.push("/products")}>Browse products</Button>} />;
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Wishlist</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((w: Record<string, unknown>) => {
          const product = (w.product ?? w) as Product;
          const id = String(w.id ?? product.id);
          return (
            <div key={id} className="relative">
              <ProductCard product={product} />
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => { addItem(product, 1); toast.success("Added to cart"); }}>
                  Move to cart
                </Button>
                <Button size="sm" variant="ghost" onClick={() => removeMutation.mutate(id)}>Remove</Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
