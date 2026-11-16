import type { Metadata } from "next";
import { LiveSellerDashboard } from "../_components/LiveSellerDashboard";

export const metadata: Metadata = { title: "Overview | SIDRA Seller Center" };

export default function SellerDashboardPage() {
  return <LiveSellerDashboard />;
}
