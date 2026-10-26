import type { Metadata } from "next";
import { SellerOrders } from "../_components/SellerOrders";

export const metadata: Metadata = { title: "Orders | SIDRA Seller Center" };

export default function OrdersPage() {
  return <SellerOrders />;
}
