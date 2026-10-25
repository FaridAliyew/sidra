import type { Metadata } from "next";
import { ProductPricingDiscount } from "../../../_components/ProductPricingDiscount";

export const metadata: Metadata = { title: "Pricing & Discount | SIDRA Seller Center" };

export default function ProductPricingDiscountPage() {
  return <ProductPricingDiscount />;
}
