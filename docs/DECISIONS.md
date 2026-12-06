# DECISIONS

- 2026-12-01: Project scaffold is a bare create-next-app (Next 16.4.6, React 19.3, Tailwind 4.3.3, TS 5.9.3). All source (src/app, src/components, src/lib, src/stores, src/hooks, src/types) must be created from scratch.
- 2026-12-01: Seller image upload uses backend `POST /api/seller/products/:id/images` (Supabase Storage per docs/API_MAP.md), NOT ImgBB; `POST /api/uploads/images` also exists for seller/admin.
- 2026-12-01: Coupons endpoint missing (`/api/cart/coupon` is listed under Additions but no route found in API_MAP) — will log in BLOCKERS when cart coupon UI is built; use fallback (hide/disable).
- 2026-12-01: Admin login is at hidden `/admin-login`; admin auth via email+password only (Better Auth admin not configured).
- 2026-12-06: Seller-submitted products are stored inactive and unapproved until an admin approves them. Customer receipt is recorded as an order-status-history event; sellers can mark their items delivered only after that confirmation.
