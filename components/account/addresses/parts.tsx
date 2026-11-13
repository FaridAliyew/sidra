import { CardIcon, HeadsetIcon, RefreshIcon, ShieldIcon } from "./icons";

export function ArrowRight() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
    </svg>
  );
}

const ITEMS = [
  { icon: ShieldIcon, title: "Authentic & Verified", text: "100% genuine products" },
  { icon: CardIcon, title: "Secure Payments", text: "Encrypted & protected" },
  { icon: RefreshIcon, title: "Easy Returns", text: "Within 30 days" },
  { icon: HeadsetIcon, title: "Dedicated Support", text: "We're here to help" },
];

export function TrustStrip() {
  return (
    <ul className="hidden grid-cols-4 gap-6 border-t border-line pt-6 lg:grid">
      {ITEMS.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex items-center gap-3">
          <Icon width={26} height={26} strokeWidth={1.3} className="shrink-0 text-ink" />
          <div>
            <p className="text-xs font-semibold text-ink">{title}</p>
            <p className="text-xs text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
