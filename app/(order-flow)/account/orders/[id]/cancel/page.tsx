import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CancelOrderView } from "@/components/account/orders/CancelOrderView";
import { getCancelOrder } from "@/components/account/orders/cancel-data";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Cancel Order #${id} | Sidra` };
}

export default async function CancelOrderPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const order = getCancelOrder(id);
  if (!order) notFound();

  const initial = {
    items: (first(sp.items) ?? "").split(",").filter(Boolean),
    reason: first(sp.reason) ?? "",
    note: first(sp.note) ?? "",
  };
  return <CancelOrderView order={order} initial={initial} />;
}
