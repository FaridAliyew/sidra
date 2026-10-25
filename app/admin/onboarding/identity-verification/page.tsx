import type { Metadata } from "next";
import { IdentityVerification } from "../../_components/IdentityVerification";

export const metadata: Metadata = {
  title: "Identity Verification | SIDRA Seller Center",
};

export default function IdentityVerificationPage() {
  return <IdentityVerification />;
}
