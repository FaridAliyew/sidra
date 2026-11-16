import type { Metadata } from "next";
import { LiveProductEditor } from "../../_components/LiveProductEditor";

export const metadata: Metadata = { title: "Add Product | SIDRA Seller Center" };

export default function AddProductPage() {
  return <LiveProductEditor />;
}
