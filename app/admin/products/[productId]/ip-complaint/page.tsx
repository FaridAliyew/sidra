import type { Metadata } from "next";
import { ProductIpObjection } from "../../../_components/ProductIpObjection";

export const metadata: Metadata = { title: "IP Complaint / Objection | SIDRA Seller Center" };

export default async function IpComplaintPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return <ProductIpObjection key={productId} productId={productId} />;
}
