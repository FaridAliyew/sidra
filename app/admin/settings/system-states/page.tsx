import type { Metadata } from "next";
import { SystemStatesRecovery } from "../../_components/SystemStatesRecovery";

export const metadata: Metadata = { title: "System States & Recovery | SIDRA Seller Center" };

export default function SystemStatesPage() {
  return <SystemStatesRecovery />;
}
