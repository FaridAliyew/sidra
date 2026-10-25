import type { Metadata } from "next";
import { ProductVariantsInventory } from "../../../_components/ProductVariantsInventory";

export const metadata: Metadata = { title: "Variants & Inventory | SIDRA Seller Center" };

export default function ProductVariantsInventoryPage() {
  return <ProductVariantsInventory />;
}
