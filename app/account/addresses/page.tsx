import type { Metadata } from "next";
import { AddressesView } from "@/components/account/addresses/AddressesView";

export const metadata: Metadata = { title: "Addresses | Sidra" };

export default function AddressesPage() {
  return <AddressesView />;
}
