import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const AUTH_ROUTES = ["/login", "/signup", "/seller/signup", "/seller/login", "/admin-login"];

async function getSessionUser(request: NextRequest) {
  const cookie = request.headers.get("cookie");
  if (!cookie) return null;
  try {
    const res = await fetch(`${API_URL}/api/auth/get-session`, {
      headers: { cookie },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: unknown } | null;
    return (data?.user ?? null) as Record<string, unknown> | null;
  } catch {
    return null;
  }
}

function isAuthRoute(pathname: string) {
  return AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

function sellerApplicationRoute(user: Record<string, unknown>) {
  const status = user.sellerStatus ?? user.seller_status;
  if (status === "pending") return "/seller/signup?application=pending";
  if (status === "rejected") return "/seller/signup?application=rejected";
  return "/seller/signup?upgrade=true";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const user = await getSessionUser(request);
  const role = typeof user?.role === "string" ? (user.role as string) : undefined;

  if (pathname === "/seller/signup") {
    if (role === "seller") {
      return NextResponse.redirect(new URL("/seller/dashboard", request.url));
    }
    return NextResponse.next();
  }
  if (pathname === "/seller/login" && role === "seller") {
    return NextResponse.redirect(new URL("/seller/dashboard", request.url));
  }
  if (pathname === "/seller/login" && role === "customer" && user) {
    return NextResponse.redirect(new URL(sellerApplicationRoute(user), request.url));
  }

  const isSellerArea =
    (pathname === "/seller" || pathname.startsWith("/seller/")) &&
    pathname !== "/seller/login";
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminArea) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  if (isSellerArea) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (user && role !== "seller") {
      if (role === "customer") {
        return NextResponse.redirect(
          new URL(sellerApplicationRoute(user), request.url),
        );
      }
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  if (pathname.startsWith("/account") && !isAuthRoute(pathname)) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\..*).*)"],
};
