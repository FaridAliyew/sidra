import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetails } from "../../_components/OrderDetails";
import { sampleOrders } from "../../_components/seller-orders-model";

export const metadata: Metadata = { title: "Order Details | SIDRA Seller Center" };

export default async function OrderDetailsPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const order = sampleOrders.find((item) => item.id === orderId);
  if (!order) notFound();
  return <OrderDetails order={order} />;
}
