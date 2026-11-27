import type { Metadata } from "next";
import { LiveInventoryManagement } from "../_components/LiveInventoryManagement";

export const metadata: Metadata = { title: "Inventory Management | SIDRA Seller Center" };

export default function InventoryManagementPage() {
  return <LiveInventoryManagement />;
}
