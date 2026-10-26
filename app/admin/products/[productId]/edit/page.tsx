import type { Metadata } from "next";
import { EditProductBasic } from "../../../_components/EditProductBasic";

export const metadata: Metadata = { title: "Edit Product | SIDRA Seller Center" };

export default async function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return <EditProductBasic key={productId} productId={productId} />;
}
