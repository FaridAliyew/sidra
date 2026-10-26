import type { Metadata } from "next";
import { FinancePayouts } from "../_components/FinancePayouts";

export const metadata: Metadata = { title: "Finance & Payouts | SIDRA Seller Center" };

export default function FinancePage() {
  return <FinancePayouts />;
}
