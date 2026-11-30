"use client";

import Link from "next/link";
import type { AccountAddressSummary, LocalizationPreferenceData } from "@/lib/api/account";
import type { SavedPaymentMethod } from "@/lib/api/checkout";

const MapPinIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
);
const CreditCardIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>
);
const UserIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
);
const LockIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
);
const ArrowRightIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
);
const ChevronRightIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
);

interface Tile {
  title: string;
  href: string;
  icon: React.ElementType;
  action: string;
  lines: React.ReactNode[];
}

const Row = ({ label, badge }: { label: string; badge: string }) => (
  <span className="flex items-center justify-between gap-2">
    <span>{label}</span>
    <span className="rounded bg-ok-bg px-1.5 py-0.5 text-[10px] text-ok-fg">{badge}</span>
  </span>
);

interface ManagementGridProps {
  defaultAddress?: AccountAddressSummary | null;
  defaultPayment?: SavedPaymentMethod | null;
  profile?: { fullName?: string; email?: string };
  localization?: LocalizationPreferenceData | null;
  activeSessionsCount?: number;
}

export default function ManagementGrid({
  defaultAddress,
  defaultPayment,
  profile,
  localization,
  activeSessionsCount,
}: ManagementGridProps) {
  const addressLines: React.ReactNode[] = defaultAddress
    ? [
        <span key="a" className="text-muted">
          {defaultAddress.title || "Default address"}
        </span>,
        defaultAddress.street || defaultAddress.recipientName || "",
        [defaultAddress.city, defaultAddress.region, defaultAddress.postalCode]
          .filter(Boolean)
          .join(", "),
      ].filter(Boolean)
    : [
        <span key="a" className="text-muted">No default address saved</span>,
        "Add a delivery address for faster checkout.",
      ];

  const paymentLines: React.ReactNode[] = defaultPayment
    ? [
        <span key="c" className="flex items-center gap-2 font-medium">
          <span aria-label={defaultPayment.brand} className="relative h-4 w-6">
            <i className="absolute left-0 h-4 w-4 rounded-full bg-red-500" />
            <i className="absolute right-0 h-4 w-4 rounded-full bg-orange-400/90" />
          </span>
          {defaultPayment.maskedNumber}
        </span>,
        <span key="d" className="text-muted">
          {defaultPayment.defaultMethod ? "Default payment method" : defaultPayment.brand}
        </span>,
      ]
    : [
        <span key="c" className="text-muted">No saved payment method</span>,
        <span key="d" className="text-muted">Add a card during checkout or in settings</span>,
      ];

  const langLabel = localization?.language || "English";
  const currLabel = localization?.currency || "USD";

  const profileLines: React.ReactNode[] = [
    <b key="n" className="font-medium">{profile?.fullName || "Sidra Member"}</b>,
    profile?.email || "—",
    <span key="l" className="text-muted">
      Language: {langLabel} | Currency: {currLabel}
    </span>,
  ];

  const sessionsBadge =
    typeof activeSessionsCount === "number"
      ? `${activeSessionsCount} active`
      : "Protected";

  const tiles: Tile[] = [
    {
      title: "Addresses",
      href: "/account/addresses",
      icon: MapPinIcon,
      action: "Manage Addresses",
      lines: addressLines,
    },
    {
      title: "Payment Methods",
      href: "/account/payments",
      icon: CreditCardIcon,
      action: "Manage Payments",
      lines: paymentLines,
    },
    {
      title: "Profile & Preferences",
      href: "/account/profile",
      icon: UserIcon,
      action: "Edit Profile",
      lines: profileLines,
    },
    {
      title: "Security",
      href: "/account/security",
      icon: LockIcon,
      action: "Manage Security",
      lines: [
        <Row key="p" label="Password" badge="Active" />,
        <Row key="t" label="Active sessions" badge={sessionsBadge} />,
      ],
    },
  ];

  return (
    <section aria-labelledby="mgmt" className="mt-6">
      <h2 id="mgmt" className="mb-3 hidden font-serif text-xl sm:block">Account Management</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {tiles.map(({ title, href, icon: Icon, action, lines }) => (
          <Link
            key={title}
            href={href}
            className="group flex items-center gap-3 rounded-lg border border-line bg-white p-4 sm:items-start sm:p-5"
          >
            <Icon className="h-5 w-5 shrink-0 text-ink/80" aria-hidden />
            <div className="min-w-0 flex-1 text-xs leading-5">
              <h3 className="font-serif text-base">{title}</h3>
              <div className="mt-1 space-y-0.5 [&>*:nth-child(n+3)]:hidden sm:[&>*:nth-child(n+3)]:block">
                {lines.map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
              </div>
              <span className="mt-3 hidden items-center gap-1 font-medium group-hover:underline sm:inline-flex">
                {action} <ArrowRightIcon className="h-3 w-3" aria-hidden />
              </span>
            </div>
            <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted sm:hidden" aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );
}
