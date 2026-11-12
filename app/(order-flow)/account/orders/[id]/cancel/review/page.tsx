import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ReviewCancellationView } from "@/components/account/orders/ReviewCancellationView";
import { getCancelOrder, REASONS } from "@/components/account/orders/cancel-data";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Review Cancellation #${id} | Sidra` };
}

export default async function ReviewCancellationPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const order = getCancelOrder(id);
  if (!order) notFound();

  const ids = (first(sp.items) ?? "").split(",").filter(Boolean);
  const items = order.items.filter((i) => ids.includes(i.id));
  const reason = REASONS.find((r) => r.id === first(sp.reason));
  const note = (first(sp.note) ?? "").slice(0, 500);

  // Nothing (valid) selected -> send the user back to step 1
  if (items.length === 0 || !reason) redirect(`/account/orders/${id}/cancel`);

  const back = new URLSearchParams({ items: ids.join(","), reason: reason.id });
  if (note) back.set("note", note);

  return (
    <ReviewCancellationView
      order={order}
      items={items}
      reasonLabel={reason.label}
      note={note}
      backHref={`/account/orders/${id}/cancel?${back.toString()}`}
    />
  );
}
