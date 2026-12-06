"use client";

import { useState, type ComponentProps, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api/client";

interface ProductCategory {
  id: string;
  name: string;
}

interface ProductFormValues {
  title: string;
  brand: string;
  category_id: string;
  sku: string;
  price: string;
  discount_price: string;
  stock_quantity: string;
  low_stock_threshold: string;
  short_description: string;
  description: string;
  warranty: string;
  images: string;
  features: string;
}

const initialValues: ProductFormValues = {
  title: "",
  brand: "",
  category_id: "",
  sku: "",
  price: "",
  discount_price: "",
  stock_quantity: "0",
  low_stock_threshold: "5",
  short_description: "",
  description: "",
  warranty: "",
  images: "",
  features: "",
};

export function SellerProductForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [values, setValues] = useState(initialValues);
  const [formError, setFormError] = useState("");
  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: () => apiFetch<ProductCategory[]>("/categories"),
  });
  const categories = Array.isArray(categoriesQuery.data) ? categoriesQuery.data : [];

  const createProduct = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch("/seller/products", { method: "POST", body }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller", "products"] }),
        queryClient.invalidateQueries({ queryKey: ["seller", "dashboard"] }),
      ]);
      toast.success("Product submitted. It will appear in the store after admin approval.");
      router.push("/seller/products");
      router.refresh();
    },
    onError: (error) => {
      setFormError(error instanceof Error ? error.message : "Could not submit the product.");
    },
  });

  const update = (field: keyof ProductFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFormError("");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const price = Number(values.price);
    const discount = values.discount_price.trim() ? Number(values.discount_price) : null;
    if (discount !== null && discount >= price) {
      setFormError("Discount price must be lower than the regular price.");
      return;
    }

    const images = values.images
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean);
    if (images.length > 5 || images.some((url) => !/^https?:\/\/\S+$/i.test(url))) {
      setFormError("Enter up to 5 valid http(s) image URLs, one per line.");
      return;
    }

    createProduct.mutate({
      title: values.title.trim(),
      brand: values.brand.trim() || undefined,
      category_id: values.category_id,
      sku: values.sku.trim(),
      price,
      discount_price: discount,
      stock_quantity: Number(values.stock_quantity),
      low_stock_threshold: Number(values.low_stock_threshold),
      short_description: values.short_description.trim() || undefined,
      description: values.description.trim() || undefined,
      warranty: values.warranty.trim() || undefined,
      images,
      features: values.features
        .split(/\r?\n/)
        .map((feature) => feature.trim())
        .filter(Boolean),
      is_active: false,
    });
  };

  const field = (
    key: keyof ProductFormValues,
    label: string,
    props: ComponentProps<typeof Input> = {},
  ) => (
    <label className="block space-y-1.5 text-sm font-medium">
      {label}
      <Input
        {...props}
        value={values[key]}
        onChange={(event) => update(key, event.target.value)}
      />
    </label>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href="/seller/products" className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-foreground">
          <ArrowLeft className="size-4" />
          Back to products
        </Link>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">Submit a product</h1>
        <p className="mt-1 text-sm text-text-muted">
          Complete the product details. An admin must approve it before customers can see it.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-6 rounded-2xl border border-border bg-surface p-5 sm:p-7">
        <section className="grid gap-4 sm:grid-cols-2">
          {field("title", "Product name", { required: true, minLength: 3, maxLength: 220, placeholder: "e.g. Gaming laptop" })}
          {field("brand", "Brand", { maxLength: 100, placeholder: "Brand name" })}
          <label className="block space-y-1.5 text-sm font-medium">
            Category
            <select
              required
              value={values.category_id}
              onChange={(event) => update("category_id", event.target.value)}
              disabled={categoriesQuery.isPending || categories.length === 0}
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/30 disabled:opacity-50"
            >
              <option value="">
                {categoriesQuery.isPending ? "Loading categories…" : "Select a category"}
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          {field("sku", "SKU", { required: true, minLength: 2, maxLength: 100, placeholder: "Unique product code" })}
          {field("price", "Price (৳)", { type: "number", required: true, min: 0.01, step: "0.01", placeholder: "0.00" })}
          {field("discount_price", "Discount price (৳)", { type: "number", min: 0.01, step: "0.01", placeholder: "Optional" })}
          {field("stock_quantity", "Available stock", { type: "number", required: true, min: 0, step: 1 })}
          {field("low_stock_threshold", "Low-stock alert at", { type: "number", min: 0, step: 1 })}
          {field("warranty", "Warranty", { maxLength: 120, placeholder: "e.g. 1 year" })}
        </section>

        <label className="block space-y-1.5 text-sm font-medium">
          Short description
          <Textarea
            value={values.short_description}
            onChange={(event) => update("short_description", event.target.value)}
            maxLength={500}
            rows={2}
            placeholder="A short summary for product cards"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Full description
          <Textarea
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            maxLength={10000}
            rows={5}
            placeholder="Product details and condition"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Features <span className="font-normal text-text-muted">(one per line)</span>
          <Textarea
            value={values.features}
            onChange={(event) => update("features", event.target.value)}
            rows={3}
            placeholder={"Fast performance\nManufacturer warranty"}
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Product image URLs <span className="font-normal text-text-muted">(up to 5, one per line)</span>
          <Textarea
            value={values.images}
            onChange={(event) => update("images", event.target.value)}
            rows={3}
            placeholder="https://example.com/product-image.jpg"
          />
        </label>

        {categoriesQuery.isError ? (
          <p role="alert" className="text-sm text-danger">Could not load categories. Refresh and try again.</p>
        ) : null}
        {categories.length === 0 && !categoriesQuery.isPending && !categoriesQuery.isError ? (
          <p role="alert" className="text-sm text-danger">There are no active categories yet. Ask an admin to add one.</p>
        ) : null}
        {formError ? <p role="alert" className="text-sm text-danger">{formError}</p> : null}

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <Link
            href="/seller/products"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-surface-2 px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface"
          >
            Cancel
          </Link>
          <Button type="submit" disabled={createProduct.isPending || categories.length === 0}>
            {createProduct.isPending ? <Loader2 className="animate-spin" /> : <Send />}
            {createProduct.isPending ? "Submitting…" : "Submit for approval"}
          </Button>
        </div>
      </form>
    </div>
  );
}
