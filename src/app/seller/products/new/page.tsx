import type { Metadata } from "next";
import { SellerProductForm } from "@/components/store/seller/SellerProductForm";

export const metadata: Metadata = { title: "Add product | Seller" };

export default function NewSellerProductPage() {
  return <SellerProductForm />;
}
