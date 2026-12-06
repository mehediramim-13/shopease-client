"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "./Breadcrumbs";
import { useSession, useUser, signOutAndClearClientState } from "@/lib/auth";
import { apiFetch } from "@/lib/api/client";
import { LogOut, Menu, X, ChevronDown, Bell, Sun, Moon, Monitor, Settings, CheckCheck } from "lucide-react";
import { useTheme } from "next-themes";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

interface DashboardShellProps {
  children: ReactNode;
  role: "seller" | "admin";
  navItems: readonly NavItem[];
  title: string;
}

interface DashboardNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function DashboardShell({ children, role, navItems, title }: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { setTheme, resolvedTheme } = useTheme();
  const { isPending } = useSession();
  const { user, isPending: userPending } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsQuery = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () => apiFetch<DashboardNotification[]>("/notifications"),
    enabled: Boolean(user?.id),
    refetchInterval: 30_000,
  });
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((notification) => !notification.is_read).length;
  const markNotificationRead = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] }),
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update notification."),
  });
  const markAllNotificationsRead = useMutation({
    mutationFn: () => apiFetch("/notifications/read-all", { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] }),
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update notifications."),
  });

  const isSeller = role === "seller";
  const accentBorder = isSeller ? "border-emerald-500" : "border-violet-500";
  const accentBg = isSeller ? "bg-emerald-500" : "bg-violet-500";
  const accentText = isSeller ? "text-emerald-600 dark:text-emerald-400" : "text-violet-600 dark:text-violet-400";
  const accentBgSoft = isSeller ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-violet-50 dark:bg-violet-900/20";

  const signOut = async () => {
    try {
      await signOutAndClearClientState(queryClient);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      router.push("/");
      router.refresh();
    }
  };

  if (isPending || userPending) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const initial = (user?.name ?? user?.email ?? "U").trim()[0]?.toUpperCase() ?? "U";

  return (
    <div className="min-h-dvh bg-background flex">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-full w-64 border-r border-border bg-surface transition-transform duration-300 md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <Link href={isSeller ? "/seller" : "/admin"} className="flex items-center gap-2">
              <div className={cn("size-8 rounded-xl flex items-center justify-center", accentBg)}>
                <Monitor className="size-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl text-foreground">ShopEase</span>
            </Link>
            <button
              type="button"
              className="md:hidden p-2 rounded-lg hover:bg-surface-2"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-1" aria-label="Dashboard navigation">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? `${accentBgSoft} ${accentText} ${accentBorder}`
                      : "text-text-muted hover:bg-surface-2 hover:text-foreground"
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="size-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className={cn("ml-auto px-2 py-0.5 text-xs font-medium rounded-full", accentBgSoft, accentText)}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User card */}
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-3">
              <div className={cn("size-10 rounded-full flex items-center justify-center font-bold text-sm", accentBg, "text-white")}>
                {initial}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium text-sm text-foreground">{user?.name ?? "User"}</p>
                <p className="truncate text-xs text-text-muted capitalize">{role}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        {/* Topbar */}
        <header aria-label={`${title} dashboard header`} className="sticky top-0 z-30 h-16 border-b border-border bg-surface/80 backdrop-blur-sm">
          <div className="flex h-full items-center justify-between px-4">
            {/* Left: Mobile menu */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                className="md:hidden p-2 rounded-lg hover:bg-surface-2"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
              >
                <Menu className="size-5" />
              </button>
            </div>

            {/* Right: Theme toggle, Notifications, User menu */}
            <div className="flex items-center gap-2">
              {/* Theme toggle */}
              <button
                type="button"
                className="p-2 rounded-lg hover:bg-surface-2 transition-colors"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label="Toggle theme"
              >
                {resolvedTheme === "dark" ? <Sun className="size-5 text-amber-500" /> : <Moon className="size-5 text-slate-600" />}
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  className="relative rounded-lg p-2 transition-colors hover:bg-surface-2"
                  onClick={() => setNotificationsOpen((open) => !open)}
                  aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
                  aria-expanded={notificationsOpen}
                >
                  <Bell className="size-5" />
                  {unreadCount > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </button>

                {notificationsOpen ? (
                  <>
                    <button
                      type="button"
                      className="fixed inset-0 z-40 cursor-default"
                      aria-label="Close notifications"
                      onClick={() => setNotificationsOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
                      <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <div>
                          <p className="font-semibold">Notifications</p>
                          <p className="text-xs text-text-muted">{unreadCount} unread</p>
                        </div>
                        {unreadCount > 0 ? (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline disabled:opacity-50"
                            onClick={() => markAllNotificationsRead.mutate()}
                            disabled={markAllNotificationsRead.isPending}
                          >
                            <CheckCheck className="size-3.5" />
                            Mark all read
                          </button>
                        ) : null}
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notificationsQuery.isPending ? (
                          <p className="p-5 text-center text-sm text-text-muted">Loading notifications…</p>
                        ) : notificationsQuery.isError ? (
                          <div className="p-5 text-center">
                            <p className="text-sm text-danger">Could not load notifications.</p>
                            <button
                              type="button"
                              className="mt-2 text-xs font-semibold text-primary hover:underline"
                              onClick={() => void notificationsQuery.refetch()}
                            >
                              Try again
                            </button>
                          </div>
                        ) : notifications.length === 0 ? (
                          <p className="p-6 text-center text-sm text-text-muted">You&apos;re all caught up.</p>
                        ) : (
                          notifications.map((notification) => (
                            <button
                              key={notification.id}
                              type="button"
                              className={cn(
                                "block w-full border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-surface-2",
                                !notification.is_read && "bg-primary-soft/40",
                              )}
                              onClick={() => {
                                if (!notification.is_read) markNotificationRead.mutate(notification.id);
                                setNotificationsOpen(false);
                                if (role === "admin" && notification.type === "seller_application") {
                                  router.push("/admin/sellers");
                                } else if (role === "admin" && notification.type === "product_review") {
                                  router.push("/admin/products");
                                } else if (role === "seller" && notification.type === "order_update") {
                                  router.push("/seller/orders");
                                }
                              }}
                            >
                              <span className="flex items-start gap-2">
                                {!notification.is_read ? <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" /> : null}
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-semibold">{notification.title}</span>
                                  <span className="mt-1 block text-xs leading-5 text-text-muted">{notification.message}</span>
                                  <span className="mt-1 block text-[11px] text-text-muted">
                                    {new Date(notification.created_at).toLocaleString()}
                                  </span>
                                </span>
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>

              {/* User menu */}
              <div className="relative">
                <button
                  type="button"
                  className={cn(
                    "flex items-center gap-2 rounded-full border border-border bg-primary-soft text-primary px-3 py-1.5 hover:bg-primary-soft/80",
                    "h-10"
                  )}
                  onClick={() => setUserMenuOpen((o) => !o)}
                  aria-label="Account menu"
                  aria-expanded={userMenuOpen}
                >
                  <span className="text-sm font-bold">{initial}</span>
                  <ChevronDown className="size-4" />
                </button>

                {userMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-border bg-surface p-2 shadow-card">
                      <div className="border-b border-border px-3 py-2.5">
                        <p className="truncate text-sm font-semibold text-foreground">{user?.name ?? "Account"}</p>
                        <p className="truncate text-xs text-text-muted">{user?.email}</p>
                      </div>
                      <div className="py-1">
                        <button
                          type="button"
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-2"
                          onClick={() => { setUserMenuOpen(false); router.push(isSeller ? "/seller/settings" : "/admin/profile"); }}
                        >
                          <Settings className="size-4" />
                          {isSeller ? "Settings" : "Profile"}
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
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Breadcrumbs hideHome />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}