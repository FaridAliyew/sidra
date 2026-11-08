import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CancelOrderView } from "@/components/account/orders/CancelOrderView";
import { getCancelOrder } from "@/components/account/orders/cancel-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Cancel Order #${id} | Sidra` };
}

export default async function CancelOrderPage({ params }: Props) {
  const { id } = await params;
  const order = getCancelOrder(id);
  if (!order) notFound();
  return <CancelOrderView order={order} />;
}
