import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CancellationRequestedView } from "@/components/account/orders/CancellationRequestedView";
import { getCancelOrder } from "@/components/account/orders/cancel-data";
import { getCancellationStatus } from "@/components/account/orders/cancellation-status-data";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Cancellation Status #${id} | Sidra` };
}

export default async function CancellationStatusPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const order = getCancelOrder(id);
  if (!order) notFound();

  const ids = (first(sp.items) ?? "").split(",").filter(Boolean);
  const items = order.items.filter((i) => ids.includes(i.id));
  if (items.length === 0) redirect(`/account/orders/${id}`);

  return <CancellationRequestedView order={order} items={items} status={getCancellationStatus(id)} />;
}
