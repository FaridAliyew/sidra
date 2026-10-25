import type { Metadata } from "next";
import { AddProductBasic } from "../../_components/AddProductBasic";

export const metadata: Metadata = { title: "Add Product | SIDRA Seller Center" };

export default function AddProductPage() {
  return <AddProductBasic />;
}
