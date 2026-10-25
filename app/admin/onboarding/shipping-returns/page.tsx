import type { Metadata } from "next";
import { ShippingReturns } from "../../_components/ShippingReturns";

export const metadata: Metadata = {
  title: "Shipping & Returns | SIDRA Seller Center",
};

export default function ShippingReturnsPage() {
  return <ShippingReturns />;
}
