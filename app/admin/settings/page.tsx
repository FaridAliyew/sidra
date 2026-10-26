import type { Metadata } from "next";
import { SettingsSecurity } from "../_components/SettingsSecurity";

export const metadata: Metadata = { title: "Settings & Security | SIDRA Seller Center" };

export default function SettingsPage() {
  return <SettingsSecurity />;
}
