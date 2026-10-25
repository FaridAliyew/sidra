import type { Metadata } from "next";
import { JewelleryDocuments } from "../../_components/JewelleryDocuments";

export const metadata: Metadata = {
  title: "Jewellery & Trade Documents | SIDRA Seller Center",
};

export default function JewelleryDocumentsPage() {
  return <JewelleryDocuments />;
}
