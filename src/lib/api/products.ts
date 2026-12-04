import { apiFetch, apiFetchWithMeta } from "./client";
import type {
  ApiMeta,
  Category,
  Product,
  ProductReview,
  ProductReviewsResponse,
  SiteConfig,
} from "./types";
import { toNumber } from "@/lib/formatters";

export interface ProductReviewsData {
  reviews: ProductReview[];
  rating: number;
  reviewsCount: number;
  unavailable?: boolean;
}

export interface ProductFiltersResponse {
  brands?: Array<{ brand: string; count: number }>;
  priceRange?: { min?: string | number; max?: string | number };
  ratings?: Array<{ rating: number; count: number }>;
  specifications?: Record<string, Array<{ value: string; count: number }>>;
}

export async function getProducts(
  query?: Record<string, string | number | boolean | undefined>,
): Promise<{ data: Product[]; meta?: ApiMeta }> {
  const res = await apiFetchWithMeta<Product[]>("/products", { query });
  return {
    data: Array.isArray(res.data) ? res.data : [],
    meta: res.meta,
  };
}

export async function getAllProducts(limit = 100): Promise<Product[]> {
  const safeLimit = Math.min(100, Math.max(1, limit));
  const res = await apiFetch<Product[]>("/products", { query: { limit: safeLimit } });
  return Array.isArray(res) ? res : [];
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const res = await apiFetch<Product[]>("/products/featured");
  return Array.isArray(res) ? res : [];
}

export async function getFlashDeals(): Promise<Product[]> {
  const res = await apiFetch<Product[]>("/products/flash-deals");
  return Array.isArray(res) ? res : [];
}

export async function getNewArrivals(): Promise<Product[]> {
  const res = await apiFetch<Product[]>("/products/new-arrivals");
  return Array.isArray(res) ? res : [];
}

export async function getBestSellers(): Promise<Product[]> {
  const res = await apiFetch<Product[]>("/products/best-sellers");
  return Array.isArray(res) ? res : [];
}

export async function getCategories(): Promise<Category[]> {
  const res = await apiFetch<Category[]>("/categories");
  return Array.isArray(res) ? res : [];
}

export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    return await apiFetch<SiteConfig>("/config");
  } catch {
    return {};
  }
}

export async function getProductFilters(): Promise<ProductFiltersResponse> {
  try {
    return await apiFetch<ProductFiltersResponse>("/products/filters");
  } catch {
    return {};
  }
}

export async function getProductBySlug(slug: string): Promise<Product> {
  return apiFetch<Product>(`/products/${slug}`);
}

export async function getRelatedProducts(slug: string): Promise<Product[]> {
  try {
    const res = await apiFetch<Product[]>(`/products/${slug}/related`);
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  const cleanIds = ids.map((id) => id.trim()).filter(Boolean);
  if (cleanIds.length === 0) return [];

  const products = await apiFetch<Product[]>("/products/by-ids", {
    query: { ids: cleanIds.join(","), slugs: cleanIds.join(",") },
  });
  if (!Array.isArray(products)) {
    throw new Error("The product lookup response was not a list.");
  }
  return products;
}

export async function getProductReviews(slug: string): Promise<ProductReviewsData> {
  try {
    const data = await apiFetch<ProductReviewsResponse | ProductReview[]>(`/products/${slug}/reviews`);
    const list = Array.isArray(data) ? data : Array.isArray(data?.reviews) ? data.reviews : [];
    const avgFromPayload = !Array.isArray(data)
      ? toNumber(data?.rating ?? data?.avg_rating, 0)
      : 0;
    const rating =
      avgFromPayload > 0
        ? avgFromPayload
        : list.length > 0
          ? list.reduce((sum, r) => sum + toNumber(r.rating, 0), 0) / list.length
          : 0;
    const reviewsCount =
      !Array.isArray(data) && (data?.reviews_count !== undefined || data?.rating_count !== undefined)
        ? toNumber(data?.reviews_count ?? data?.rating_count, list.length)
        : list.length;
    return { reviews: list, rating, reviewsCount };
  } catch {
    return { reviews: [], rating: 0, reviewsCount: 0, unavailable: true };
  }
}
