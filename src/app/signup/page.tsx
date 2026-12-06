"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api/client";
import { customerSignupSchema, type CustomerSignupValues } from "@/lib/schemas/auth";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function passwordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CustomerSignupValues>({
    resolver: zodResolver(customerSignupSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  const password = watch("password");
  const strength = passwordStrength(password);

  const onSubmit = async (values: CustomerSignupValues) => {
    setLoading(true);
    try {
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
      toast.success("Account created. Welcome to ShopEase!");
      router.push("/");
    } catch (error) {
      const apiError = error as { status?: number; message?: string; retryAfter?: number };
      if (apiError.status === 429) {
        const seconds = apiError.retryAfter ?? 60;
        toast.error(`Too many attempts. Try again in ${seconds} seconds.`);
      } else {
        const message = apiError.message ?? "Unable to create account. Please try again.";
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

  const strengthLabel = ["Too weak", "Weak", "Fair", "Good", "Strong", "Very strong"];

  return (
    <div className="grid min-h-dvh grid-cols-1 md:grid-cols-2">
      <AuthBrandPanel />
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12 sm:px-12 lg:px-16">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-bold tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-text-muted">Join ShopEase for genuine PC parts and laptops.</p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">Full name</label>
              <Input id="name" autoComplete="name" placeholder="Aarav Rahman" {...register("name")} />
              {errors.name ? <p className="text-sm text-danger">{errors.name.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
              {errors.email ? <p className="text-sm text-danger">{errors.email.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="phone" className="text-sm font-medium">Phone (+880)</label>
              <Input id="phone" type="tel" autoComplete="tel" placeholder="01712345678" {...register("phone")} />
              {errors.phone ? <p className="text-sm text-danger">{errors.phone.message}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium">Password</label>
                <Input id="password" type="password" autoComplete="new-password" placeholder="Min. 8 characters" {...register("password")} />
              </div>
              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium">Confirm</label>
                <Input id="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat password" {...register("confirmPassword")} />
              </div>
            </div>
            {password ? (
              <div className="space-y-1.5">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1.5 flex-1 rounded-full transition-colors",
                        i <= strength ? "bg-primary" : "bg-surface-2",
                      )}
                    />
                  ))}
                </div>
                <p className="text-xs text-text-muted">{strengthLabel[strength] ?? ""}</p>
              </div>
            ) : null}
            <label className="flex items-start gap-2 text-sm text-text-muted">
              <input type="checkbox" className="mt-0.5 size-4 rounded border-border" {...register("terms")} />
              <span>I agree to the Terms of Service and Privacy Policy</span>
            </label>
            {errors.terms ? <p className="text-sm text-danger">{errors.terms.message}</p> : null}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : null}
              Create account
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
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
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
