import type { Metadata } from "next";
import { LiveProductEditor } from "../../../_components/LiveProductEditor";

export const metadata: Metadata = { title: "Edit Product | SIDRA Seller Center" };

export default async function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return <LiveProductEditor key={productId} productId={productId} />;
}
