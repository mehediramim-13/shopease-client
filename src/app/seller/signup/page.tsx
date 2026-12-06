"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api/client";
import { authClient, useUser } from "@/lib/auth";
import { sellerSignupSchema, type SellerSignupValues } from "@/lib/schemas/auth";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function SellerSignupPage() {
  const router = useRouter();
  const { user, isPending: sessionPending } = useUser();
  const [loading, setLoading] = useState(false);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    setError,
    formState: { errors },
  } = useForm<SellerSignupValues>({
    resolver: zodResolver(sellerSignupSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      shopName: "",
      shopDescription: "",
      division: "",
      district: "",
      businessAddress: "",
      tradeLicence: "",
      nid: "",
      agree: false,
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({
      ...getValues(),
      name: user.name ?? "",
      email: user.email,
      phone: user.phone ?? "",
    });
  }, [getValues, reset, user]);

  useEffect(() => {
    if (!sessionPending && user?.role === "seller") {
      router.replace("/seller/dashboard");
    }
  }, [router, sessionPending, user?.role]);

  const onSubmit = async (values: SellerSignupValues) => {
    if (!user && !values.password) {
      setError("password", {
        type: "manual",
        message: "Password must be at least 8 characters",
      });
      return;
    }
    if (!user && values.confirmPassword !== values.password) {
      setError("confirmPassword", {
        type: "manual",
        message: "Passwords do not match",
      });
      return;
    }

    setLoading(true);
    try {
      let applicant = user;
      if (!applicant) {
        await apiFetch("/auth/sign-up/email", {
          method: "POST",
          body: {
            name: values.name,
            email: values.email,
            password: values.password,
            phone: values.phone,
          },
        });
        await apiFetch("/auth/sign-in/email", {
          method: "POST",
          body: { email: values.email, password: values.password, rememberMe: true },
        });
        const session = await authClient.getSession();
        applicant = (session.data?.user ?? null) as typeof user;
        if (!applicant) {
          throw new Error("Account created, but sign-in could not be confirmed. Please sign in and apply again.");
        }
      }

      if (applicant.role === "admin") {
        throw new Error("Admin accounts cannot submit seller applications.");
      }
      const sellerStatus = applicant.sellerStatus ?? applicant.seller_status;
      if (applicant.role === "seller" && sellerStatus === "approved") {
        router.push("/seller/dashboard");
        router.refresh();
        return;
      }
      if (sellerStatus === "pending") {
        setApplicationSubmitted(true);
        toast.info("Your seller application is pending admin approval.");
        return;
      }

      const application = await apiFetch<{ seller_status: string }>("/seller/apply", {
        method: "POST",
        body: {
          shopName: values.shopName,
          description: values.shopDescription,
          phone: values.phone,
          address: values.businessAddress,
          district: values.district,
          division: values.division,
          tradeLicense: values.tradeLicence,
          nidNumber: values.nid,
        },
      });
      if (application.seller_status === "approved") {
        toast.success("Your seller account is approved.");
        router.push("/seller/dashboard");
        router.refresh();
      } else {
        setApplicationSubmitted(true);
        toast.success("Seller application submitted. Waiting for admin approval.");
      }
    } catch (error) {
      const apiError = error as { status?: number; message?: string; retryAfter?: number };
      if (apiError.status === 429) {
        const seconds = apiError.retryAfter ?? 60;
        toast.error(`Too many attempts. Try again in ${seconds} seconds.`);
      } else {
        const message = apiError.message ?? "Unable to submit seller application.";
        if (/already exists|already registered/i.test(message)) {
          toast.error("An account already uses this email. Sign in, then submit your seller application.");
          return;
        }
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
          callbackURL: `${appUrl}/seller/signup`,
          errorCallbackURL: `${appUrl}/login?next=%2Fseller%2Fsignup&error=google_failed`,
          newUserCallbackURL: `${appUrl}/seller/signup`,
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

  if (sessionPending || user?.role === "seller") {
    return (
      <div className="grid min-h-dvh grid-cols-1 md:grid-cols-2">
        <AuthBrandPanel accent="seller" />
        <div className="flex min-h-dvh flex-col justify-center gap-4 bg-background px-6 sm:px-12 lg:px-16">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-40 w-full max-w-md" />
        </div>
      </div>
    );
  }

  const sellerStatus = user?.sellerStatus ?? user?.seller_status;
  if (user?.role === "admin" || applicationSubmitted || sellerStatus === "pending") {
    const isAdmin = user?.role === "admin";
    return (
      <div className="grid min-h-dvh grid-cols-1 md:grid-cols-2">
        <AuthBrandPanel accent="seller" />
        <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8">
            <h1 className="font-display text-2xl font-bold">
              {isAdmin ? "Admin account" : "Application received"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-text-muted">
              {isAdmin
                ? "Sign in with a customer account to apply to become a seller."
                : "Your seller application is pending admin approval. You can continue shopping while it is reviewed."}
            </p>
            <Button
              className="mt-6 w-full"
              onClick={() => router.push("/")}
            >
              Continue to ShopEase
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 md:grid-cols-2">
      <AuthBrandPanel accent="seller" />
      <div className="flex min-h-dvh flex-col items-center justify-center overflow-y-auto bg-background px-6 py-12 sm:px-12 lg:px-16">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-bold tracking-tight">Open your shop</h1>
          <p className="mt-2 text-sm text-text-muted">
            Register your business and apply to sell genuine PC parts and laptops on ShopEase.
          </p>
          {sellerStatus === "rejected" ? (
            <p className="mt-3 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
              Your previous seller application was declined. You can update your shop details and submit a new application.
            </p>
          ) : null}

          <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            {user ? (
              <p className="rounded-xl border border-border bg-surface p-3 text-sm text-text-muted">
                Applying with <span className="font-semibold text-foreground">{user.email}</span>
              </p>
            ) : null}
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">Owner full name</label>
              <Input id="name" autoComplete="name" placeholder="Aarav Rahman" readOnly={Boolean(user)} {...register("name")} />
              {errors.name ? <p className="text-sm text-danger">{errors.name.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" readOnly={Boolean(user)} {...register("email")} />
              {errors.email ? <p className="text-sm text-danger">{errors.email.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="phone" className="text-sm font-medium">Phone (+880)</label>
              <Input id="phone" type="tel" autoComplete="tel" placeholder="01712345678" {...register("phone")} />
              {errors.phone ? <p className="text-sm text-danger">{errors.phone.message}</p> : null}
            </div>
            {!user ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-medium">Password</label>
                  <Input id="password" type="password" autoComplete="new-password" placeholder="Min. 8 characters" {...register("password")} />
                  {errors.password ? <p className="text-sm text-danger">{errors.password.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <label htmlFor="confirmPassword" className="text-sm font-medium">Confirm password</label>
                  <Input id="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat password" {...register("confirmPassword")} />
                  {errors.confirmPassword ? <p className="text-sm text-danger">{errors.confirmPassword.message}</p> : null}
                </div>
              </div>
            ) : null}
            <div className="space-y-2">
              <label htmlFor="shopName" className="text-sm font-medium">Shop name</label>
              <Input id="shopName" autoComplete="organization" placeholder="Dhaka PC Hub" {...register("shopName")} />
              {errors.shopName ? <p className="text-sm text-danger">{errors.shopName.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="shopDescription" className="text-sm font-medium">Shop description</label>
              <Input id="shopDescription" autoComplete="off" placeholder="What do you sell?" {...register("shopDescription")} />
              {errors.shopDescription ? <p className="text-sm text-danger">{errors.shopDescription.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="businessAddress" className="text-sm font-medium">Business address</label>
              <Input id="businessAddress" autoComplete="street-address" placeholder="Street address, area" {...register("businessAddress")} />
              {errors.businessAddress ? <p className="text-sm text-danger">{errors.businessAddress.message}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="division" className="text-sm font-medium">Division</label>
                <Input id="division" autoComplete="address-level2" placeholder="Dhaka" {...register("division")} />
              </div>
              <div className="space-y-2">
                <label htmlFor="district" className="text-sm font-medium">District</label>
                <Input id="district" autoComplete="address-level2" placeholder="Dhaka" {...register("district")} />
                {errors.district ? <p className="text-sm text-danger">{errors.district.message}</p> : null}
              </div>
            </div>
            <label className="flex items-start gap-2 text-sm text-text-muted">
              <input type="checkbox" className="mt-0.5 size-4 rounded border-border" {...register("agree")} />
              <span>I agree to the seller terms and shop guidelines</span>
            </label>
            {errors.agree ? <p className="text-sm text-danger">{errors.agree.message}</p> : null}

            <Button type="submit" size="lg" className="w-full" disabled={loading || sessionPending}>
              {loading ? <Loader2 className="animate-spin" /> : null}
              {user ? "Submit seller application" : "Create account and apply"}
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
            Already have a ShopEase account?{" "}
            <Link href="/seller/login" className="font-semibold text-primary hover:underline">Sign in to apply</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
