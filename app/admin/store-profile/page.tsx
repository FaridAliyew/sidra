import type { Metadata } from "next";
import { StoreBrandProfile } from "../_components/StoreBrandProfile";

export const metadata: Metadata = { title: "Store / Brand Profile | SIDRA Seller Center" };

export default function StoreProfilePage() {
  return <StoreBrandProfile />;
}
