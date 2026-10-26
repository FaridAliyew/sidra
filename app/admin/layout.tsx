import type { Metadata } from "next";
import styles from "./AdminInteractions.module.css";

export const metadata: Metadata = {
  title: "Sign in to Seller Center | SIDRA",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={styles.scope}>{children}</div>;
}
