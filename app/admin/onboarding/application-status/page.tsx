import type { Metadata } from "next";
import { SellerApplicationStatus } from "../../_components/SellerApplicationStatus";

export const metadata: Metadata = { title: "Seller Application Status | SIDRA Seller Center" };

export default function ApplicationStatusPage() {
  return <SellerApplicationStatus />;
}
