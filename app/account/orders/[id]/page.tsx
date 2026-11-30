import type { Metadata } from "next";
import { OrderDetailsClient } from "@/components/account/orders/OrderDetailsClient";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order #${decodeURIComponent(id)} | Sidra` };
}

export default async function OrderDetailsPage({ params }: Props) {
  const { id } = await params;
  return <OrderDetailsClient orderId={decodeURIComponent(id)} />;
}
