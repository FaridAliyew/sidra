import type { Metadata } from "next";
import { SellerAgreement } from "../../_components/SellerAgreement";

export const metadata: Metadata = { title: "Seller Agreement & Fees | SIDRA Seller Center" };

export default function SellerAgreementPage() {
  return <SellerAgreement />;
}
