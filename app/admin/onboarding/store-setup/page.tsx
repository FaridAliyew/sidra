import type { Metadata } from "next";
import { StoreSetup } from "../../_components/StoreSetup";

export const metadata: Metadata = { title: "Store Setup | SIDRA Seller Center" };

export default function StoreSetupPage() {
  return <StoreSetup />;
}
