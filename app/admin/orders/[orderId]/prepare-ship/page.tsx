import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrepareShipment } from "../../../_components/PrepareShipment";
import { sampleOrders } from "../../../_components/seller-orders-model";

export const metadata: Metadata = { title: "Prepare & Ship Order | SIDRA Seller Center" };

export default async function PrepareShipmentPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const order = sampleOrders.find((item) => item.id === orderId);
  if (!order) notFound();
  return <PrepareShipment key={order.id} order={order} />;
}
