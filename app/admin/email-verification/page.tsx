import type { Metadata } from "next";
import { AccountAccess } from "../_components/AccountAccess";

export const metadata: Metadata = { title: "Email Verification | SIDRA" };

export default function EmailVerificationPage() {
  return <AccountAccess kind="verification" />;
}
