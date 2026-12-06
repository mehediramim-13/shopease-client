import { createAuthClient } from "better-auth/react";
import type { QueryClient } from "@tanstack/react-query";
import type { User } from "@/lib/api/types";
import { useCartStore } from "@/stores/useCartStore";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000",
  fetchOptions: {
    credentials: "include",
  },
  emailAndPassword: {},
});

export async function getSession() {
  const data = await authClient.getSession();
  return data.data;
}

export function useSession() {
  return authClient.useSession();
}

export function useUser(): { user: User | null; isPending: boolean } {
  const { data: session, isPending } = useSession();
  const user = (session?.user as User | undefined) ?? null;
  return { user, isPending };
}

function errorMessage(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return undefined;
}

export async function signOutAndClearClientState(queryClient: QueryClient) {
  try {
    const result: unknown = await authClient.signOut();
    if (
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      result.error
    ) {
      throw new Error(errorMessage(result.error) ?? "Sign out request failed.");
    }
  } finally {
    useCartStore.getState().resetAll();
    await useCartStore.persist.clearStorage();
    queryClient.clear();
  }
}
