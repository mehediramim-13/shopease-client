"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useUser } from "@/lib/auth";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { user, isPending } = useUser();

  useEffect(() => {
    if (isPending) return;

    if (!user) {
      router.replace("/login?error=google_failed");
      return;
    }

    router.replace(
      user.role === "admin" ? "/admin" : user.role === "seller" ? "/seller" : "/",
    );
  }, [isPending, router, user]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-sm text-text-muted" role="status">
        <Loader2 className="size-5 animate-spin" />
        Completing sign-in…
      </div>
    </main>
  );
}
