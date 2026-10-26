import type { Metadata } from "next";
import { ProductComplianceHold } from "../../../_components/ProductComplianceHold";

export const metadata: Metadata = { title: "Compliance Hold / Recall | SIDRA Seller Center" };

export default async function ComplianceHoldPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return <ProductComplianceHold key={productId} productId={productId} />;
}
