"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { RequireAuth } from "@/components/shared/RequireAuth";
import { LayoutDashboard, Package, ShoppingBag, Star, BarChart2, Store, Settings, Box } from "lucide-react";

const SELLER_NAV = [
  { href: "/seller", label: "Overview", icon: LayoutDashboard },
  { href: "/seller/products", label: "Products", icon: Package },
  { href: "/seller/inventory", label: "Inventory", icon: Box },
  { href: "/seller/orders", label: "Orders", icon: ShoppingBag },
  { href: "/seller/reviews", label: "Reviews", icon: Star },
  { href: "/seller/earnings", label: "Earnings", icon: BarChart2 },
  { href: "/seller/shop", label: "Shop profile", icon: Store },
  { href: "/seller/settings", label: "Settings", icon: Settings },
] as const;

export default function SellerLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/seller/signup" || pathname === "/seller/login") {
    return children;
  }

  return (
    <RequireAuth requiredRole="seller">
      <DashboardShell role="seller" navItems={SELLER_NAV} title="Seller dashboard">{children}</DashboardShell>
    </RequireAuth>
  );
}
