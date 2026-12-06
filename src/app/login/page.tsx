"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { authClient } from "@/lib/auth";
import { apiFetch } from "@/lib/api/client";
import { getSiteConfig } from "@/lib/api/products";
import type { User } from "@/lib/api/types";
import { loginSchema, type LoginValues } from "@/lib/schemas/auth";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getSafeNext(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = getSafeNext(searchParams.get("next"));
  const [loading, setLoading] = useState(false);

  // Handle Google OAuth error callback
  useEffect(() => {
    const error = searchParams.get("error");
    if (error === "google_failed") {
      toast.error("Google sign-in failed. Please try again or use email/password.");
      // Clean up the URL
      router.replace("/login" + (nextUrl ? `?next=${encodeURIComponent(nextUrl)}` : ""), { scroll: false });
    } else if (error) {
      toast.error(`Sign-in error: ${error}`);
      router.replace("/login" + (nextUrl ? `?next=${encodeURIComponent(nextUrl)}` : ""), { scroll: false });
    }
  }, [searchParams, router, nextUrl]);

  const { data: config } = useQuery({
    queryKey: ["config"],
    queryFn: getSiteConfig,
    staleTime: 5 * 60 * 1000,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setLoading(true);
    try {
      await apiFetch("/auth/sign-in/email", {
        method: "POST",
        body: { email: values.email, password: values.password, rememberMe: true },
      });
      const session = await authClient.getSession();
      const user = (session.data?.user ?? null) as User | null;
      const sellerStatus = user?.sellerStatus ?? user?.seller_status;
      if (user?.role === "admin") {
        toast.success("Welcome back to ShopEase");
        router.push("/admin");
      } else if (user?.role === "seller") {
        toast.success("Welcome back to your seller account");
        router.push("/seller/dashboard");
      } else if (sellerStatus === "pending") {
        toast.info("Your seller application is pending admin approval.");
        router.push("/seller/signup?application=pending");
      } else if (
        sellerStatus === "rejected" &&
        nextUrl?.startsWith("/seller")
      ) {
        toast.error("Your seller application was declined. You can review or resubmit it.");
        router.push("/seller/signup?application=rejected");
      } else if (nextUrl?.startsWith("/seller")) {
        toast.info("This is a customer account. Submit a seller application to access the seller dashboard.");
        router.push("/seller/signup?upgrade=true");
      } else {
        toast.success("Welcome back to ShopEase");
        router.push(nextUrl ?? "/");
      }
      router.refresh();
    } catch (error) {
      const apiError = error as { status?: number; message?: string; retryAfter?: number };
      if (apiError.status === 429) {
        const seconds = apiError.retryAfter ?? 60;
        toast.error(`Too many attempts. Try again in ${seconds} seconds.`);
      } else {
        const message =
          apiError.message ?? "Unable to sign in. Please try again.";
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const result = await apiFetch<{ url: string }>("/auth/sign-in/social", {
        method: "POST",
        body: {
          provider: "google",
          callbackURL: `${appUrl}/auth/callback`,
          errorCallbackURL: `${appUrl}/login?error=google_failed`,
          newUserCallbackURL: `${appUrl}/auth/callback`,
        },
      });
      if (result?.url) {
        window.location.href = result.url;
      }
    } catch (error) {
      console.error("Could not start Google sign-in:", error);
      toast.error("Google sign-in could not be started. Please try again.");
    }
  };

  const passwordResetEnabled = config?.features?.passwordReset === true;

  return (
    <div className="grid min-h-dvh grid-cols-1 md:grid-cols-2">
      <AuthBrandPanel />
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12 sm:px-12 lg:px-16">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-3.5" /> Back to store
          </Link>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Sign in to shop genuine PC parts and laptops.
          </p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email ? <p className="text-sm text-danger">{errors.email.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">Password</label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={!!errors.password}
                {...register("password")}
              />
              {errors.password ? <p className="text-sm text-danger">{errors.password.message}</p> : null}
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-sm text-text-muted">
                <input type="checkbox" className="size-4 rounded border-border accent-primary" defaultChecked /> Remember me
              </label>
              {passwordResetEnabled ? (
                <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                  Forgot password?
                </Link>
              ) : null}
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : null}
              Sign in
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs text-text-muted">OR</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button type="button" variant="outline" size="lg" className="w-full" onClick={google}>
            Continue with Google
          </Button>

          <p className="mt-8 text-center text-sm text-text-muted">
            New to ShopEase?{" "}
            <Link href="/signup" className="font-semibold text-primary hover:underline">Create an account</Link>
          </p>
          <p className="mt-2 text-center text-sm text-text-muted">
            Want to sell?{" "}
            <Link href="/seller/signup" className="font-semibold text-primary hover:underline">Become a seller</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
