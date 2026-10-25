import type { Metadata } from "next";
import { ReviewSubmit } from "../../_components/ReviewSubmit";

export const metadata: Metadata = { title: "Review & Submit | SIDRA Seller Center" };

export default function ReviewSubmitPage() {
  return <ReviewSubmit />;
}
