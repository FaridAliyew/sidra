import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReturnDetail } from "../../_components/ReturnDetail";
import { sampleReturns } from "../../_components/seller-returns-model";

export const metadata: Metadata = { title: "Return Detail | SIDRA Seller Center" };

export default async function ReturnDetailPage({ params }: { params: Promise<{ returnId: string }> }) {
  const { returnId } = await params;
  const item = sampleReturns.find((entry) => entry.id === returnId);
  if (!item) notFound();
  return <ReturnDetail key={item.id} item={item} />;
}
