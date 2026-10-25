import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in to Seller Center | SIDRA",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
