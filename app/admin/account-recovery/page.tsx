import type { Metadata } from "next";
import { AccountAccess } from "../_components/AccountAccess";

export const metadata: Metadata = { title: "Account Recovery | SIDRA" };

export default function AccountRecoveryPage() {
  return <AccountAccess kind="recovery" />;
}
