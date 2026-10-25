import type { Metadata } from "next";
import { SellerProducts } from "../_components/SellerProducts";

export const metadata: Metadata = { title: "Products | SIDRA Seller Center" };

export default function SellerProductsPage() {
  return <SellerProducts />;
}
