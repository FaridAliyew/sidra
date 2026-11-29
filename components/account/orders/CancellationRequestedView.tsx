"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { CancelItem, CancelOrder } from "./cancel-data";
import type { CancellationStatus } from "./cancellation-status-data";
import { ArrowRightIcon, CardIcon, CheckIcon } from "./details-icons";
import { CalendarIcon, CheckCircleIcon, ClockIcon, HeadsetIcon, XCircleIcon } from "./cancel-icons";
import { Panel } from "./FlowPanel";
import { fetchCancellationStatus } from "@/lib/api/orders";

const money = (n: number, c: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);

const BOX = "rounded-xl border border-line bg-white/70 p-4 sm:p-5";
const BTN =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md border px-5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const BTN_DARK = `${BTN} border-ink bg-ink text-white hover:bg-ink/85`;
const BTN_LIGHT = `${BTN} border-ink/80 bg-white text-ink hover:bg-sand`;

function ItemList({ items, currency }: { items: CancelItem[]; currency: string }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((it) => (
        <li key={it.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-sand">
            <img src={it.image} alt={`${it.brand} ${it.name}`} className="size-full object-cover" loading="lazy" />
          </div>
          <div className="min-w-0 flex-1 text-xs leading-snug">
            <p className="font-serif text-[13px] text-muted">{it.brand}</p>
            <p className="font-serif text-base text-ink">{it.name}</p>
            <p className="text-muted">{it.variant}</p>
            <p className="text-muted">Qty: {it.quantity}</p>
          </div>
          <p className="text-base font-semibold text-ink">{money(it.price * it.quantity, currency)}</p>
        </li>
      ))}
    </ul>
  );
}

function RefundBody({ order, refund }: { order: CancelOrder; refund: number }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-4 sm:gap-8 lg:block lg:space-y-3">
        <div className="flex items-start gap-3">
          <CardIcon className="mt-0.5 shrink-0 text-ink" />
          <div className="text-xs">
            <p className="text-muted">Payment method</p>
            <p className="text-sm text-ink">{order.payment.brand} •••• {order.payment.last4}</p>
          </div>
        </div>
        <div className="text-xs">
          <p className="text-muted">Refund amount</p>
          <p className="font-serif text-2xl text-ink">{money(refund, order.currency)}</p>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        If your cancellation request is accepted, the refund will be issued to your original payment method. Depending on your
        bank, it may take {order.payment.refundDays} business days to appear in your account.
      </p>
    </div>
  );
}

function HelpCard({ className = "" }: { className?: string }) {
  return (
    <section aria-label="Support" className={`${BOX} flex items-center gap-4 ${className}`}>
      <HeadsetIcon width={36} height={36} strokeWidth={1.2} className="shrink-0 text-ink" />
      <div className="text-sm">
        <p className="font-serif text-base text-ink">Need help?</p>
        <p className="text-xs text-muted">Our support team is here for you.</p>
        <Link href="/support" className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink underline underline-offset-2">
          Contact Support <ArrowRightIcon width={13} height={13} />
        </Link>
      </div>
    </section>
  );
}

const NEXT_STEPS = [
  { title: "We review your request", text: "Our team will check your order status and item eligibility." },
  { title: "You'll get an email", text: "We'll notify you as soon as the request is processed." },
  { title: "Order updated", text: "If cancelled, your refund will be initiated. If not, your order will continue and you can use our returns process after delivery." },
];

interface Props {
  order: CancelOrder;
  items: CancelItem[];
  status: CancellationStatus;
}

export function CancellationRequestedView({ order, items, status: initialStatus }: Props) {
  const [status, setStatus] = useState<CancellationStatus>(initialStatus);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setStatus(initialStatus);
    (async () => {
      try {
        const res = await fetchCancellationStatus(order.id, initialStatus);
        if (!active) return;
        setStatus(res.status);
        setFeedback({ type: "success", text: res.message });
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Could not refresh cancellation status.",
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [order.id, initialStatus]);

  const refund = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const crumbs: { label: string; href?: string; cls: string }[] = [
    { label: "Home", href: "/", cls: "hidden sm:inline-flex" },
    { label: "My Account", href: "/account", cls: "hidden lg:inline-flex" },
    { label: "Orders", href: "/account/orders", cls: "inline-flex" },
    { label: "Order Details", href: `/account/orders/${order.id}`, cls: "inline-flex" },
    { label: "Cancellation Status", cls: "inline-flex" },
  ];

  const steps = [
    { title: "Request received", text: status.requestedShort, state: "done" },
    { title: "SIDRA reviews", text: "We're reviewing your request.", state: "active" },
    { title: "Outcome", text: "We'll notify you by email.", state: "pending" },
  ] as const;

  const circle: Record<(typeof steps)[number]["state"], string> = {
    done: "border-ink bg-ink text-white",
    active: "border-ink bg-white text-ink ring-4 ring-sand",
    pending: "border-[#D9BFA3] bg-sand text-muted",
  };

  return (
    <>
      <section className="relative flex min-h-[200px] items-center overflow-hidden bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] lg:min-h-[240px]">
        <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right" />
        <div className="relative mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center text-[11px] text-muted">
              {crumbs.map((c) => (
                <li key={c.label} className={`${c.cls} items-center after:mx-1.5 after:content-['›'] last:after:content-none`}
                  aria-current={c.href ? undefined : "page"}>
                  {c.href ? <Link href={c.href}>{c.label}</Link> : <span className="text-ink">{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.25em] text-ink/70">Order management</p>
          <h1 className="mt-1 font-serif text-4xl text-ink sm:text-5xl">Cancellation Requested</h1>
          <p className="mt-1 max-w-[16rem] text-sm text-ink/80 sm:max-w-md">We&rsquo;ve received your request and are reviewing it.</p>
        </div>
        <p className="absolute right-10 top-1/2 hidden max-w-[11rem] -translate-y-1/2 font-serif text-xl leading-snug text-ink lg:block">
          A clear answer, every step of the way.
        </p>
      </section>

      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="space-y-5 lg:rounded-xl lg:border lg:border-line lg:bg-white/60 lg:p-6">
            {loading && (
              <p role="status" className="text-xs text-muted">Loading cancellation status...</p>
            )}

            {feedback && !loading && (
              <div
                role="status"
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
                  feedback.type === "success"
                    ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
                    : "border-[#B3261E]/40 bg-[#B3261E]/10 text-[#B3261E]"
                }`}
              >
                <span>{feedback.text}</span>
                <button type="button" onClick={() => setFeedback(null)} className="ml-3 font-medium underline">
                  Dismiss
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand/70 px-4 py-3 sm:px-5">
              <div>
                <p className="font-serif text-lg text-ink">Order #{order.id}</p>
                <p className="text-xs text-muted">Placed on {order.placedOn}</p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[#E7C9A8] bg-white/60 px-3 py-2">
                <ClockIcon width={22} height={22} className="shrink-0 text-ink" />
                <div className="text-xs leading-tight">
                  <p className="font-semibold text-ink">Cancellation Requested</p>
                  <p className="text-muted">We&rsquo;ll update you within 1–2 hours.</p>
                </div>
              </div>
            </div>

            <section aria-labelledby="status-title" className="hidden gap-5 rounded-xl bg-sand/70 p-5 lg:flex">
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white/60 text-ink">
                <ClockIcon width={34} height={34} strokeWidth={1.3} />
              </span>
              <div>
                <h2 id="status-title" className="font-serif text-2xl text-ink">Cancellation Requested</h2>
                <p className="mt-1 max-w-xl text-sm text-ink/80">
                  Your cancellation request has been received and is currently under review. We will notify you by email once the
                  request has been processed.
                </p>
                <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3 text-xs">
                  <Meta icon={<CalendarIcon />} label="Requested on" value={status.requestedOn} />
                  <Meta icon={<ClockIcon />} label="Expected response" value={status.response} />
                </dl>
              </div>
            </section>

            <ol aria-label="Cancellation progress" className="space-y-5 lg:grid lg:grid-cols-3 lg:space-y-0 lg:py-2">
              {steps.map((s, i) => (
                <li key={s.title} aria-current={s.state === "active" ? "step" : undefined}
                  className="relative flex gap-3 lg:flex-col lg:items-center lg:text-center">
                  {i < steps.length - 1 && (
                    <span aria-hidden
                      className={`absolute -bottom-5 left-4 top-9 w-px lg:bottom-auto lg:left-[calc(50%+24px)] lg:right-[calc(-50%+24px)] lg:top-4 lg:h-px lg:w-auto ${i === 0 ? "bg-ink" : "bg-line"}`} />
                  )}
                  <span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full border text-sm ${circle[s.state]}`}>
                    {s.state === "done" ? <CheckIcon width={15} height={15} strokeWidth={2.4} /> : i + 1}
                  </span>
                  <span className="text-sm leading-snug lg:mt-2">
                    <span className="block font-semibold text-ink">{s.title}</span>
                    <span className="block text-xs text-muted lg:text-sm">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="lg:hidden">
              <Panel title="Item requested for cancellation" className="border-t border-line">
                <ItemList items={items} currency={order.currency} />
              </Panel>
              <Panel title="Refund & Payment Information" defaultOpen={false} className="border-t border-line">
                <RefundBody order={order} refund={refund} />
              </Panel>
            </div>

            <Panel title="What happens next?" defaultOpen={false} className="border-t border-line lg:border-0">
              <ol className="space-y-4 lg:grid lg:grid-cols-3 lg:space-y-0 lg:divide-x lg:divide-line">
                {NEXT_STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-3 lg:px-4 lg:first:pl-0 lg:last:pr-0">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sand text-xs text-ink">{i + 1}</span>
                    <span className="text-xs leading-snug">
                      <span className="block text-sm font-semibold text-ink">{s.title}</span>
                      <span className="text-muted">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Panel>

            <Panel title="Possible outcomes" defaultOpen={false} className="border-y border-line lg:border-0">
              <div className="grid gap-3 lg:grid-cols-2">
                <Outcome icon={<CheckCircleIcon width={30} height={30} />} title="Cancelled"
                  text="Your order will be cancelled and a refund will be initiated to your original payment method." />
                <Outcome icon={<XCircleIcon width={30} height={30} />} title="Unable to cancel"
                  text="If the order has already entered the fulfillment process, we may not be able to cancel it. In this case, your order will continue and you can return it after delivery." />
              </div>
            </Panel>

            <HelpCard className="lg:hidden" />

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:flex-nowrap">
              <Link href={`/account/orders/${order.id}`} className={`${BTN_DARK} sm:min-w-[180px] sm:flex-1`}>View Order Details</Link>
              <Link href="/support" className={`${BTN_LIGHT} sm:min-w-[160px] sm:flex-1`}>Contact Support</Link>
              <Link href="/account/orders" className="w-full text-center text-sm text-ink underline underline-offset-2 lg:w-auto">Back to Orders</Link>
            </div>
          </div>

          <aside className="hidden space-y-4 lg:block">
            <section aria-labelledby="item-title" className={BOX}>
              <h2 id="item-title" className="mb-3 font-serif text-lg text-ink">Item requested for cancellation</h2>
              <ItemList items={items} currency={order.currency} />
            </section>
            <section aria-labelledby="refund-title" className={BOX}>
              <h2 id="refund-title" className="mb-3 font-serif text-lg text-ink">Refund &amp; Payment Information</h2>
              <RefundBody order={order} refund={refund} />
            </section>
            <HelpCard />
          </aside>
        </div>
      </div>
    </>
  );
}

function Meta({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-ink">{icon}</span>
      <div>
        <dt className="text-muted">{label}</dt>
        <dd className="text-ink">{value}</dd>
      </div>
    </div>
  );
}

function Outcome({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex gap-3 rounded-xl border border-line bg-sand/50 p-4">
      <span className="shrink-0 text-ink">{icon}</span>
      <div className="text-xs leading-relaxed text-muted">
        <p className="font-serif text-base text-ink">{title}</p>
        <p>{text}</p>
      </div>
    </div>
  );
}