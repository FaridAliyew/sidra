import type { Metadata } from "next";
import { AddProductBasic } from "../../../_components/AddProductBasic";

export const metadata: Metadata = {
  title: "Basic Product Form Preview | SIDRA Seller Center",
};

export default function BasicProductPreviewPage() {
  return <AddProductBasic />;
}
