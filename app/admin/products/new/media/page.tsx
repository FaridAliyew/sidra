import type { Metadata } from "next";
import { ProductMedia } from "../../../_components/ProductMedia";

export const metadata: Metadata = { title: "Product Media | SIDRA Seller Center" };

export default function ProductMediaPage() {
  return <ProductMedia />;
}
