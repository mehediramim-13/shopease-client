import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo/Logo";
import { ThemeToggle } from "@/components/store/ThemeToggle";
import { cn } from "@/lib/utils";

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "All products", href: "/products" },
  { label: "Flash deals", href: "/products?discountOnly=true" },
  { label: "Compare", href: "/compare" },
  { label: "About us", href: "/about" },
  { label: "Become a seller", href: "/seller/signup" },
];

const CATEGORIES = [
  { label: "Laptops", href: "/category/laptops" },
  { label: "PC Components", href: "/category/pc-components" },
  { label: "Monitors", href: "/category/monitors" },
  { label: "Accessories", href: "/category/accessories" },
  { label: "Networking", href: "/category/networking" },
];

const CUSTOMER_SERVICE = [
  { label: "FAQ & Help", href: "/faq" },
  { label: "Track order", href: "/account/track" },
  { label: "Shipping & delivery", href: "/shipping" },
  { label: "Returns & refunds", href: "/returns" },
  { label: "Contact support", href: "/contact" },
];

const PAYMENT_METHODS = ["Cash on Delivery", "bKash", "Nagad", "Visa", "Mastercard"];

export function Footer({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t border-border bg-surface pb-20 md:pb-0", className)}>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-text-muted">
            Genuine PC components, laptops, and tech essentials with official manufacturer warranty and fast delivery across all 64 districts of Bangladesh.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <ThemeToggle />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-medium text-text-muted">
              <ShieldCheck className="size-3.5 text-success" /> Verified Sellers
            </span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((pm) => (
              <span
                key={pm}
                className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-text-muted"
              >
                {pm}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Quick links</h3>
          <ul className="mt-4 space-y-2.5">
            {QUICK_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-text-muted transition-colors hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Categories</h3>
          <ul className="mt-4 space-y-2.5">
            {CATEGORIES.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-text-muted transition-colors hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Customer service</h3>
          <ul className="mt-4 space-y-2.5">
            {CUSTOMER_SERVICE.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-text-muted transition-colors hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-5 space-y-2 border-t border-border pt-4 text-xs text-text-muted">
            <li className="flex items-center gap-2">
              <Mail className="size-3.5 text-primary" /> support@shopease.com
            </li>
            <li className="flex items-center gap-2">
              <Phone className="size-3.5 text-primary" /> +880 1700-000000
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-3.5 text-primary" /> Dhaka, Bangladesh
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border bg-background/60 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-text-muted sm:px-6 lg:flex-row lg:px-8">
          <p>© {new Date().getFullYear()} ShopEase. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-primary">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-primary">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
