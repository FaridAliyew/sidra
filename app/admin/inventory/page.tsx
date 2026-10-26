import type { Metadata } from "next";
import { InventoryManagement } from "../_components/InventoryManagement";

export const metadata: Metadata = { title: "Inventory Management | SIDRA Seller Center" };

export default function InventoryManagementPage() {
  return <InventoryManagement />;
}
