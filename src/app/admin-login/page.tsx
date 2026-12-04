"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { authClient, signOutAndClearClientState } from "@/lib/auth";
import { apiFetch } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { loginSchema, type LoginValues } from "@/lib/schemas/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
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
        body: { email: values.email, password: values.password },
      });
      const session = await authClient.getSession();
      const user = (session.data?.user ?? null) as User | null;
      if (user?.role !== "admin") {
        await signOutAndClearClientState(queryClient);
        toast.error("Invalid credentials");
        return;
      }
      toast.success("Admin signed in");
      router.push("/admin");
    } catch (error) {
      const message = (error as { message?: string })?.message ?? "Unable to sign in. Please try again.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-[#0b0f1a] px-6 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.12),transparent_55%)]"
      />
      <div className="relative w-full max-w-md">
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-8 shadow-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">Admin sign in</h1>
          <p className="mt-2 text-sm text-slate-400">Restricted area. Authorized staff only.</p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-slate-200">Email</label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@shopease.com"
                className="border-white/10 bg-[#0b0f1a] text-white placeholder:text-slate-500"
                {...register("email")}
              />
              {errors.email ? <p className="text-sm text-danger">{errors.email.message}</p> : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-slate-200">Password</label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="border-white/10 bg-[#0b0f1a] text-white placeholder:text-slate-500"
                {...register("password")}
              />
              {errors.password ? <p className="text-sm text-danger">{errors.password.message}</p> : null}
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : null}
              Sign in
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
