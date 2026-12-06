"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/lib/auth";
import { useCartStore } from "@/stores/useCartStore";

export function AuthSessionBootstrap() {
  const { user, isPending } = useUser();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isPending) return;

    const userId = user?.id ?? null;
    if (useCartStore.getState().userId !== userId) {
      queryClient.clear();
      useCartStore.getState().setUserId(userId);
    }
  }, [isPending, queryClient, user?.id]);

  return null;
}
