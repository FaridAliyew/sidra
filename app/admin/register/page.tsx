import type { Metadata } from "next";
import { SellerRegistration } from "../_components/SellerRegistration";

export const metadata: Metadata = { title: "Create Seller Account | SIDRA" };

export default function RegisterPage() {
  return <SellerRegistration />;
}
