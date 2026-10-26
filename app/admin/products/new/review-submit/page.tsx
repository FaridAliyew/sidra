import type { Metadata } from "next";
import { ProductReviewSubmit } from "../../../_components/ProductReviewSubmit";

export const metadata: Metadata = { title: "Review & Submit | SIDRA Seller Center" };

export default function ProductReviewSubmitPage() {
  return <ProductReviewSubmit />;
}
