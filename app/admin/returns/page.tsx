import type { Metadata } from "next";
import { SellerReturns } from "../_components/SellerReturns";

export const metadata: Metadata = { title: "Returns & Refunds | SIDRA Seller Center" };

export default function ReturnsPage() {
  return <SellerReturns />;
}
