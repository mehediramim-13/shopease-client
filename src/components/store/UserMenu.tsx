"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Heart, LogIn, LogOut, Settings, ShieldCheck, ShoppingBag, Store, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { useSession, useUser, signOutAndClearClientState } from "@/lib/auth";
import { useWishlistStore } from "@/stores/useWishlistStore";
import { useMounted } from "@/hooks/useMounted";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function UserMenu({ className }: { className?: string }) {
  const mounted = useMounted();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const wishlist = useWishlistStore((s) => s.productIds);
  const { isPending } = useSession();
  const { user, isPending: userPending } = useUser();

  const role = user?.role ?? "customer";

  const signOut = async () => {
    try {
      await signOutAndClearClientState(queryClient);
      toast.success("Signed out");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setOpen(false);
      router.push("/");
      router.refresh();
    }
  };

  if (!mounted || isPending || userPending) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <div className="h-9 w-16 animate-pulse rounded-full bg-surface-2" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className={cn("flex items-center gap-1.5", className)}>
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "rounded-full")}
        >
          <LogIn className="size-4" />
          <span className="hidden sm:inline">Log in</span>
        </Link>
        <Link
          href="/signup"
          className={cn(buttonVariants({ size: "sm" }), "hidden rounded-full sm:inline-flex")}
        >
          Sign up
        </Link>
      </div>
    );
  }

  const initial = (user.name ?? user.email ?? "U").trim()[0]?.toUpperCase() ?? "U";

  return (
    <div className={cn("relative", className)}>
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full border border-border bg-primary-soft text-primary"
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
      >
        <span className="text-sm font-bold">{initial}</span>
      </Button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-border bg-surface p-2 shadow-card">
            <div className="border-b border-border px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-foreground">{user.name ?? "Account"}</p>
              <p className="truncate text-xs text-text-muted">{user.email}</p>
            </div>

            <div className="py-1">
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-2"
                onClick={() => {
                  setOpen(false);
                  router.push("/account");
                }}
              >
                <UserIcon className="size-4 text-primary" /> My Account
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-2"
                onClick={() => {
                  setOpen(false);
                  router.push("/account/orders");
                }}
              >
                <ShoppingBag className="size-4 text-primary" /> Orders
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-2"
                onClick={() => {
                  setOpen(false);
                  router.push("/account/wishlist");
                }}
              >
                <Heart className="size-4 text-danger" /> Wishlist ({wishlist.length})
              </button>

              {role === "seller" ? (
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-emerald-600 hover:bg-surface-2 dark:text-emerald-400"
                  onClick={() => {
                    setOpen(false);
                    router.push("/seller");
                  }}
                >
                  <Store className="size-4" /> Seller dashboard
                </button>
              ) : null}

              {role === "admin" ? (
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-violet-600 hover:bg-surface-2 dark:text-violet-400"
                  onClick={() => {
                    setOpen(false);
                    router.push("/admin");
                  }}
                >
                  <ShieldCheck className="size-4" /> Admin dashboard
                </button>
              ) : null}

              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-2"
                onClick={() => {
                  setOpen(false);
                  router.push("/account/profile");
                }}
              >
                <Settings className="size-4 text-text-muted" /> Settings
              </button>
            </div>

            <div className="border-t border-border pt-1">
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-danger hover:bg-danger/10"
                onClick={signOut}
              >
                <LogOut className="size-4" /> Sign out
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
