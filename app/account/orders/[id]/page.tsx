import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetailsView } from "@/components/account/orders/OrderDetailsView";
import { getOrderDetails } from "@/components/account/orders/details-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order #${id} | Sidra` };
}

export default async function OrderDetailsPage({ params }: Props) {
  const { id } = await params;
  const order = getOrderDetails(id);
  if (!order) notFound();
  return <OrderDetailsView order={order} />;
}