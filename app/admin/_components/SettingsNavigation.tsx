import Link from "next/link";

export function SettingsNavigation({ current, onInfo }: { current: "security" | "agreement"; onInfo: (title: string, text: string) => void }) {
  return <nav aria-label="Settings sections">
    <Link href="/admin/settings">Account &amp; Profile</Link>
    <Link href="/admin/store-profile">Store Information</Link>
    <Link href="/admin/onboarding/business-information">Business Verification</Link>
    <Link href="/admin/finance">Bank &amp; Payout</Link>
    <button type="button" onClick={() => onInfo("Users & Permissions", "Staff delegation is coming in a future release.")}>Users &amp; Permissions</button>
    <Link href="/admin/settings" aria-current={current === "security" ? "page" : undefined}>Security</Link>
    <Link href="/admin/settings/agreement" aria-current={current === "agreement" ? "page" : undefined}>Seller Agreement &amp; Fees</Link>
    <Link href="/admin/support?section=notices">Notifications</Link>
    <Link href="/admin/settings/system-states">System States &amp; Recovery</Link>
    <button type="button" onClick={() => onInfo("Privacy & Data", "The privacy policy and data service are not connected yet.")}>Privacy &amp; Data</button>
  </nav>;
}
