import type { Metadata } from "next";
import { SellerDashboard } from "../_components/SellerDashboard";

export const metadata: Metadata = { title: "Overview | SIDRA Seller Center" };

export default function SellerDashboardPage() {
  return <SellerDashboard />;
}
