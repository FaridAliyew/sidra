import type { Metadata } from "next";
import { OrdersView } from "@/components/account/orders/OrdersView";

export const metadata: Metadata = { title: "My Orders | Sidra" };

export default function OrdersPage() {
  return <OrdersView />;
}


