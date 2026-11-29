"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import type { CancelItem, CancelOrder } from "./cancel-data";
import { ArrowRightIcon, CardIcon, CheckIcon } from "./details-icons";
import { ChevronDownIcon } from "./track-icons";
import { ClockIcon, HeadsetIcon, InfoIcon, LeafIcon, LockIcon } from "./cancel-icons";
import { submitOrderCancellation } from "@/lib/api/orders";

const money = (n: number, c: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);

const BOX = "rounded-xl border border-line bg-white/70";
const BTN =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md border px-5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50";
const BTN_DARK = `${BTN} border-ink bg-ink text-white hover:bg-ink/85`;
const BTN_LIGHT = `${BTN} border-ink/80 bg-white text-ink hover:bg-sand`;

function Panel({ title, defaultOpen = true, className = "", children }: { title: string; defaultOpen?: boolean; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={className}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between py-3 text-left font-serif text-base text-ink lg:pointer-events-none lg:py-0 lg:text-lg">
          {title}
          <ChevronDownIcon width={16} height={16} className={`transition-transform lg:hidden ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={id} className={`${open ? "block" : "hidden"} pb-3 lg:mt-3 lg:block lg:pb-0`}>{children}</div>
    </section>
  );
}

function SummaryRows({ order, refund }: { order: CancelOrder; refund: number }) {
  const c = order.currency;
  const s = order.summary;
  const remaining = Math.max(s.total - refund, 0);
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-muted">Original order total</dt><dd>{money(s.total, c)}</dd></div>
      <div className="flex justify-between"><dt className="text-muted">Items to cancel</dt><dd>−{money(refund, c)}</dd></div>
      <div className="flex justify-between border-y border-line py-2"><dt className="font-semibold text-ink">Remaining order total</dt><dd className="font-semibold text-ink">{money(remaining, c)}</dd></div>
      <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{s.shipping === 0 ? "Free" : money(s.shipping, c)}</dd></div>
      <div className="flex justify-between"><dt className="text-muted">Tax</dt><dd>{money(s.tax, c)}</dd></div>
      <div className="flex items-baseline justify-between border-t border-line pt-3">
        <dt className="font-serif text-lg text-ink">Total after cancellation</dt>
        <dd className="text-xl font-semibold text-ink">{money(remaining, c)}</dd>
      </div>
    </dl>
  );
}

const STEPS = [
  { title: "Request submitted", text: "We will confirm that we have received your request." },
  { title: "SIDRA reviews", text: "We'll check if the order can still be cancelled." },
  { title: "Cancelled / Unable to cancel", text: "We'll notify you by email and update your order status." },
];

interface Props {
  order: CancelOrder;
  items: CancelItem[];
  reasonLabel: string;
  note: string;
  backHref: string;
}

export function ReviewCancellationView({ order, items, reasonLabel, note, backHref }: Props) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const c = order.currency;
  const refund = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setFeedback(null);

    const payload = {
      items: items.map((i) => i.id),
      reason: reasonLabel,
      ...(note.trim() ? { note: note.trim() } : {}),
    };

    try {
      const res = await submitOrderCancellation(order.id, payload);
      setFeedback({ type: "success", text: res.message });
      router.push(`/account/orders/${order.id}/cancel/status?items=${items.map((i) => i.id).join(",")}`);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not confirm cancellation request.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="relative flex min-h-[200px] items-center overflow-hidden bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] lg:min-h-[240px]">
        <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right" />
        <div className="relative mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-[11px] text-muted">
            <Link href="/">Home</Link> <span aria-hidden>›</span>{" "}
            <Link href="/account" className="hidden sm:inline">My Account</Link>
            <span aria-hidden className="hidden sm:inline"> › </span>
            <Link href="/account/orders">Orders</Link> <span aria-hidden>›</span>{" "}
            <Link href={`/account/orders/${order.id}`} className="hidden sm:inline">Order Details</Link>
            <span aria-hidden className="hidden sm:inline"> › </span>
            <Link href={backHref}>Cancel Order</Link> <span aria-hidden>›</span>{" "}
            <span aria-current="page" className="text-ink">Review</span>
          </nav>
          <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.25em] text-ink/70">Order management</p>
          <h1 className="mt-1 font-serif text-4xl text-ink sm:text-5xl">Review Cancellation</h1>
          <p className="mt-1 max-w-[16rem] text-sm text-ink/80 sm:max-w-md">Please review your request before confirming.</p>
        </div>
        <p className="absolute right-10 top-1/2 hidden max-w-[11rem] -translate-y-1/2 font-serif text-xl leading-snug text-ink lg:block">
          Sometimes plans change. We&rsquo;re here for you.
        </p>
      </section>

      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="space-y-5 lg:rounded-xl lg:border lg:border-line lg:bg-white/60 lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand/70 px-4 py-3 sm:px-5">
              <div>
                <p className="font-serif text-lg text-ink">Order #{order.id}</p>
                <p className="text-xs text-muted">Placed on {order.placedOn}</p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[#E7C9A8] bg-white/60 px-3 py-2">
                <ClockIcon width={22} height={22} className="shrink-0 text-ink" />
                <div className="text-xs leading-tight">
                  <p className="font-semibold text-ink">{order.statusLabel}</p>
                  <p className="text-muted">{order.statusNote}</p>
                </div>
              </div>
            </div>

            <Panel title="Items to cancel" className="border-t border-line lg:border-0">
              <ul className="divide-y divide-line">
                {items.map((it) => (
                  <li key={it.id} className="flex items-center gap-3 py-3 sm:gap-4">
                    <span aria-hidden className="hidden size-5 shrink-0 place-items-center rounded border border-ink bg-ink text-white lg:grid">
                      <CheckIcon width={14} height={14} strokeWidth={2.4} />
                    </span>
                    <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-sand sm:size-[72px]">
                      <img src={it.image} alt={`${it.brand} ${it.name}`} className="size-full object-cover" loading="lazy" />
                    </div>
                    <div className="min-w-0 flex-1 text-xs leading-snug">
                      <p className="font-serif text-[13px] text-muted">{it.brand}</p>
                      <p className="font-serif text-base text-ink sm:text-lg">{it.name}</p>
                      <p className="text-muted">{it.variant}</p>
                      <p className="mt-1 text-sm font-semibold text-ink sm:hidden">Qty: {it.quantity} &nbsp; {money(it.price, c)}</p>
                      <div className="mt-2 lg:hidden"><Tag item={it} /></div>
                    </div>
                    <div className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
                      <div className="flex items-baseline gap-6">
                        <span className="text-xs text-muted">Qty: {it.quantity}</span>
                        <span className="text-base font-semibold text-ink">{money(it.price, c)}</span>
                      </div>
                      <div className="hidden lg:block"><Tag item={it} /></div>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Reason for cancellation" className="border-t border-line lg:border-0">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sand text-ink"><LeafIcon /></span>
                <p className="flex-1 text-sm font-semibold text-ink">{reasonLabel}</p>
                <Link href={backHref} className="text-xs text-ink underline underline-offset-2">Change reason</Link>
              </div>
              {note && (
                <div className="mt-3 lg:pl-[3.25rem]">
                  <p className="mb-1 text-xs text-muted">Your note (optional)</p>
                  <p className="rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink">{note}</p>
                </div>
              )}
            </Panel>

            <Panel title="Refund details" className="border-t border-line lg:border-0">
              <dl className="grid gap-4 rounded-xl border border-line bg-white/60 p-4 lg:grid-cols-3 lg:gap-0 lg:divide-x lg:divide-line lg:p-0">
                <RefundCell icon={<LockIcon width={26} height={26} />} label="Refund amount" value={money(refund, c)} big />
                <RefundCell icon={<CardIcon width={26} height={26} />} label="Original payment method" value={`${order.payment.brand} •••• ${order.payment.last4}`} />
                <RefundCell icon={<ClockIcon width={26} height={26} />} label="Estimated processing time" value={`${order.payment.refundDays} business days`} sub="after cancellation is approved." />
              </dl>
            </Panel>

            <div className="lg:hidden">
              <Panel title="Order Summary" defaultOpen={false} className="border-y border-line">
                <SummaryRows order={order} refund={refund} />
              </Panel>
            </div>

            <div className="flex gap-3 rounded-xl bg-sand/80 p-4 text-xs leading-relaxed text-muted">
              <InfoIcon width={24} height={24} className="mt-0.5 shrink-0 text-ink" />
              <div>
                <p className="text-sm font-semibold text-ink">Please note</p>
                <p>
                  Submitting a cancellation request does not guarantee immediate cancellation, especially if your order has already
                  entered the fulfillment process. After you submit the request, the status will be &ldquo;Cancellation Requested&rdquo;
                  while we review whether the order can still be stopped.
                </p>
              </div>
            </div>

            {/* What happens next */}
            <section aria-labelledby="next-title">
              <h3 id="next-title" className="font-serif text-base text-ink lg:text-lg">What happens next?</h3>
              <ol className="mt-4 flex items-start">
                {STEPS.flatMap((s, i) => [
                  <li key={s.title} className="flex w-24 flex-col items-center text-center sm:w-28 lg:w-auto lg:max-w-[200px] lg:flex-row lg:items-start lg:gap-3 lg:text-left">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#D9BFA3] bg-sand text-sm text-ink">{i + 1}</span>
                    <span className="mt-2 text-xs leading-snug lg:mt-0">
                      <span className="block font-semibold text-ink">{s.title}</span>
                      <span className="hidden text-muted lg:block">{s.text}</span>
                    </span>
                  </li>,
                  i < STEPS.length - 1 && (
                    <li key={`c${i}`} aria-hidden className="mx-1 mt-4 flex-1 border-t border-dashed border-ink/30 lg:mx-3" />
                  ),
                ])}
              </ol>
            </section>

            {feedback && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 text-xs ${
                  feedback.type === "success"
                    ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
                    : "border-[#B3261E]/40 bg-[#B3261E]/10 text-[#B3261E]"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 lg:flex-nowrap">
              <button type="button" onClick={handleConfirm} disabled={submitting}
                className={`${BTN_DARK} min-w-[200px] flex-[1.6]`}>
                {submitting ? "Submitting…" : "Confirm Cancellation"}
              </button>
              <Link href={backHref} className={`${BTN_LIGHT} min-w-[110px] flex-1`}>Back</Link>
              <Link href={`/account/orders/${order.id}`}
                className="w-full text-center text-sm text-ink underline underline-offset-2 lg:w-auto">Keep Order</Link>
            </div>
          </div>

          <aside className="hidden space-y-4 lg:block">
            <section aria-labelledby="summary-title" className={`${BOX} p-5`}>
              <h2 id="summary-title" className="mb-3 font-serif text-lg text-ink">Order Summary</h2>
              <SummaryRows order={order} refund={refund} />
            </section>
            <section aria-labelledby="help-title" className={`${BOX} flex items-center gap-4 p-5`}>
              <HeadsetIcon width={36} height={36} strokeWidth={1.2} className="shrink-0 text-ink" />
              <div className="text-sm">
                <h2 id="help-title" className="font-serif text-base text-ink">Need help?</h2>
                <p className="text-xs text-muted">Our support team is here for you.</p>
                <Link href="/support" className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink underline underline-offset-2">
                  Contact Support <ArrowRightIcon width={13} height={13} />
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}

function Tag({ item }: { item: CancelItem }) {
  return item.eligibility === "eligible" ? (
    <span className="inline-block rounded-md bg-[#F0E2D2] px-2 py-1 text-[11px] text-[#7A4E20]">Eligible for cancellation</span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#E7C9A8] bg-[#FBF1E4] px-2 py-1 text-[11px] text-[#8A5A2B]">
      <InfoIcon width={12} height={12} /> Ships soon — cancellation may not be possible
    </span>
  );
}

function RefundCell({ icon, label, value, sub, big }: { icon: ReactNode; label: string; value: string; sub?: string; big?: boolean }) {
  return (
    <div className="flex items-start gap-3 lg:p-4">
      <span className="mt-0.5 shrink-0 text-ink">{icon}</span>
      <div className="text-xs">
        <dt className="text-muted">{label}</dt>
        <dd className={`text-ink ${big ? "font-serif text-2xl" : "text-sm"}`}>{value}</dd>
        {sub && <dd className="text-muted">{sub}</dd>}
      </div>
    </div>
  );
}