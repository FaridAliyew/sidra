import type { Metadata } from "next";
import { PayoutAccount } from "../../_components/PayoutAccount";

export const metadata: Metadata = {
  title: "Payout Account | SIDRA Seller Center",
};

export default function PayoutAccountPage() {
  return <PayoutAccount />;
}
