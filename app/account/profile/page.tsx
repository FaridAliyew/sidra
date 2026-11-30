import type { Metadata } from "next";
import { ProfilePreferencesView } from "@/components/account/profile/ProfilePreferencesView";

export const metadata: Metadata = { title: "Profile & Preferences | Sidra" };

export default function ProfilePage() {
  return <ProfilePreferencesView />;
}
