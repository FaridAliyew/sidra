import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrackOrderView } from "@/components/account/orders/TrackOrderView";
import { getTrackingView } from "@/components/account/orders/track-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Track Order #${id} | Sidra` };
}

export default async function TrackOrderPage({ params }: Props) {
  const { id } = await params;
  const data = getTrackingView(id);
  if (!data) notFound();
  return <TrackOrderView data={data} />;
}