import type { Metadata } from "next";
import { SupportNotices } from "../_components/SupportNotices";

export const metadata: Metadata = { title: "Support & Official Notices | SIDRA Seller Center" };

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { section } = await searchParams;
  const initialTab = section === "notices" ? "Official Notices" : section === "applications" ? "Applications / Appeals" : section === "agreements" ? "Agreement Notices" : "Support Cases";
  return <SupportNotices key={initialTab} initialTab={initialTab} />;
}
