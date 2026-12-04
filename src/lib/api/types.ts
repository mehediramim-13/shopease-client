export type Role = "customer" | "seller" | "admin";

export type SellerStatus = "none" | "pending" | "approved" | "rejected";

export interface User {
  id: string;
  email: string;
  name?: string | null;
  phone?: string | null;
  image?: string | null;
  role?: Role;
  sellerStatus?: SellerStatus;
  seller_status?: SellerStatus;
}

export interface Session {
  user?: User;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  parent_id?: string | null;
  is_active?: boolean;
  sort_order?: number;
  product_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id: string;
  seller_id?: string;
  slug?: string;
  title: string;
  short_description?: string | null;
  brand?: string | null;
  category_id?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  shop_name?: string | null;
  shop_slug?: string | null;
  price?: number | string | null;
  discount_price?: number | string | null;
  sku?: string | null;
  stock?: number | string | null;
  stock_quantity?: number | string | null;
  low_stock_threshold?: number | string | null;
  status?: string;
  is_active?: boolean;
  is_featured?: boolean;
  images?: string[] | null;
  specifications?: Record<string, string | number> | null;
  features?: string[] | null;
  rating?: number | string | null;
  avg_rating?: number | string | null;
  reviews_count?: number | string | null;
  rating_count?: number | string | null;
  sold_count?: number | string | null;
  created_at?: string;
  updated_at?: string;
  endDate?: string;
  description?: string | null;
  warranty?: string | null;
}

export interface ProductReview {
  id: string;
  product_id?: string;
  user_id?: string;
  user_name?: string | null;
  user_image?: string | null;
  user?: { id?: string; name?: string | null; image?: string | null } | null;
  rating?: number | string;
  comment?: string | null;
  created_at?: string;
  helpful?: number;
  is_hidden?: boolean;
}

export type ProductReviewsResponse =
  | ProductReview[]
  | {
      reviews?: ProductReview[];
      rating?: number | string;
      avg_rating?: number | string;
      reviews_count?: number;
      rating_count?: number;
    };

export interface Shop {
  id?: string;
  user_id?: string;
  name?: string;
  shop_name?: string;
  slug?: string;
  shop_slug?: string;
  description?: string | null;
  logo?: string | null;
  banner?: string | null;
  phone?: string | null;
  address?: string | null;
  district?: string | null;
  rating?: number | string;
  avg_rating?: number | string;
  products_count?: number;
  review_count?: number;
}

export interface SiteConfig {
  features?: {
    passwordReset?: boolean;
    emailVerification?: boolean;
    imgbbUpload?: boolean;
    sellerAutoApprove?: boolean;
    productApprovalRequired?: boolean;
    googleAuth?: boolean;
  };
  shipping?: {
    insideDhaka?: number;
    outsideDhaka?: number;
    freeDeliveryThreshold?: number | null;
  };
  currency?: string;
}

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: ApiMeta;
  errors?: Array<{ path?: string; message?: string }>;
}

export interface ApiErrorShape {
  message?: string;
  error?: string;
  code?: string;
  details?: unknown;
  errors?: Array<{ path?: string; message?: string }>;
  retryAfter?: number;
}
