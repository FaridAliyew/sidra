"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { REASONS, type CancelItem, type CancelOrder } from "./cancel-data";
import { ArrowRightIcon, CardIcon, CheckIcon } from "./details-icons";
import { ChevronDownIcon } from "./track-icons";
import { ClockIcon, HeadsetIcon, InfoIcon } from "./cancel-icons";
import { submitOrderCancellation } from "@/lib/api/orders";

const money = (n: number, c: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);

const BOX = "rounded-xl border border-line bg-white/70 p-4 sm:p-5";
const BTN =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50";
const BTN_DARK = `${BTN} border-ink bg-ink text-white hover:bg-ink/85`;
const BTN_LIGHT = `${BTN} border-ink/80 bg-white text-ink hover:bg-sand`;

function Checkbox({ checked, onChange, label, srLabel }: { checked: boolean; onChange: (v: boolean) => void; label?: string; srLabel?: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden
        className="grid size-5 shrink-0 place-items-center rounded border border-ink/60 bg-white text-white transition peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
        <CheckIcon width={14} height={14} strokeWidth={2.4} className={checked ? "opacity-100" : "opacity-0"} />
      </span>
      {label ? <span className="text-sm text-ink">{label}</span> : <span className="sr-only">{srLabel}</span>}
    </label>
  );
}

function Radio({ checked, onChange, label, value }: { checked: boolean; onChange: () => void; label: string; value: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 text-sm text-ink">
      <input type="radio" name="cancel-reason" value={value} checked={checked} onChange={onChange} className="peer sr-only" />
      <span aria-hidden
        className="grid size-5 shrink-0 place-items-center rounded-full border border-ink/60 bg-white peer-checked:border-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
        <span className={`size-2.5 rounded-full bg-ink ${checked ? "" : "hidden"}`} />
      </span>
      {label}
    </label>
  );
}

function EligibilityTag({ kind }: { kind: CancelItem["eligibility"] }) {
  return kind === "eligible" ? (
    <span className="inline-block rounded-md bg-[#F0E2D2] px-2 py-1 text-[11px] text-[#7A4E20]">Eligible for cancellation</span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#E7C9A8] bg-[#FBF1E4] px-2 py-1 text-[11px] text-[#8A5A2B]">
      <InfoIcon width={12} height={12} /> Ships soon — cancellation may not be possible
    </span>
  );
}

interface PanelProps {
  title: string;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
  className?: string;
  children: ReactNode;
}

function Panel({ title, open: openProp, onOpenChange, className = "", children }: PanelProps) {
  const [inner, setInner] = useState(false);
  const id = useId();
  const open = openProp ?? inner;
  const set = onOpenChange ?? setInner;
  return (
    <section className={className}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => set(!open)}
          className="flex w-full items-center justify-between py-3 text-left font-serif text-base text-ink lg:pointer-events-none lg:py-0 lg:text-lg">
          {title}
          <ChevronDownIcon width={16} height={16} className={`transition-transform lg:hidden ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={id} className={`${open ? "block" : "hidden"} pb-3 lg:mt-3 lg:block lg:pb-0`}>{children}</div>
    </section>
  );
}

function SummaryBody({ order }: { order: CancelOrder }) {
  const { summary: s, currency: c } = order;
  return (
    <>
      <ul className="divide-y divide-line">
        {order.items.map((it) => (
          <li key={it.id} className="flex items-center gap-3 py-3">
            <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.image} alt={`${it.brand} ${it.name}`} className="size-full object-cover" loading="lazy" />
            </div>
            <div className="min-w-0 flex-1 text-[11px] leading-snug text-muted">
              <p className="font-serif text-xs text-ink">{it.brand}</p>
              <p className="font-serif text-xs text-ink">{it.name}</p>
              <p>{it.variant}</p>
            </div>
            <div className="text-right text-[11px] text-muted">
              <p>Qty: {it.quantity}</p>
              <p className="text-sm font-semibold text-ink">{money(it.price, c)}</p>
            </div>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-line pt-3 text-sm">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(s.subtotal, c)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{s.shipping === 0 ? "Free" : money(s.shipping, c)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Tax</dt><dd>{money(s.tax, c)}</dd></div>
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-serif text-lg text-ink">Total</dt>
          <dd className="text-lg font-semibold text-ink">{money(s.total, c)}</dd>
        </div>
      </dl>
    </>
  );
}

function RefundBody({ order }: { order: CancelOrder }) {
  const { payment: p } = order;
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-start gap-3">
        <CardIcon className="mt-0.5 shrink-0 text-ink" />
        <div>
          <p className="text-xs text-muted">Payment method</p>
          <p className="text-ink">{p.brand} •••• {p.last4}</p>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        If your cancellation request is accepted, the refund will be issued to your original payment method.
        Depending on your bank, it may take {p.refundDays} business days to appear in your account.
      </p>
      <Link href="/help/cancellations" className="inline-flex items-center gap-1.5 text-xs text-ink underline underline-offset-2">
        Learn more about cancellations <ArrowRightIcon width={13} height={13} />
      </Link>
    </div>
  );
}

export interface CancelInitial { items: string[]; reason: string; note: string }

export function CancelOrderView({ order, initial }: { order: CancelOrder; initial?: CancelInitial }) {
  const router = useRouter();
  const eligibleIds = order.items.filter((i) => i.eligibility === "eligible").map((i) => i.id);
  const [selected, setSelected] = useState<Set<string>>(new Set(initial?.items ?? []));
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [details, setDetails] = useState(initial?.note ?? "");
  const [reasonOpen, setReasonOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const allEligibleSelected = eligibleIds.length > 0 && eligibleIds.every((id) => selected.has(id));

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    setFeedback(null);
  };

  const toggleAll = (on: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      eligibleIds.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
    setFeedback(null);
  };

  const handleContinue = async () => {
    if (submitting) return;
    if (selected.size === 0) {
      return setFeedback({ type: "error", text: "Please select at least one item to cancel." });
    }
    if (!reason) {
      setReasonOpen(true);
      return setFeedback({ type: "error", text: "Please choose a reason for cancellation." });
    }

    setSubmitting(true);
    setFeedback(null);

    const payload = {
      items: [...selected],
      reason,
      ...(details.trim() ? { note: details.trim() } : {}),
    };

    try {
      const res = await submitOrderCancellation(order.id, payload);
      setFeedback({ type: "success", text: res.message });
      const params = new URLSearchParams({ items: payload.items.join(","), reason: payload.reason });
      if (payload.note) params.set("note", payload.note);
      router.push(`/account/orders/${order.id}/cancel/review?${params.toString()}`);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not submit cancellation request.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="relative flex min-h-[190px] items-center overflow-hidden bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] lg:min-h-[220px]">
        <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right" />
        <div className="relative mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-[11px] text-muted">
            <Link href="/">Home</Link> <span aria-hidden>›</span>{" "}
            <Link href="/account" className="hidden sm:inline">My Account</Link>
            <span aria-hidden className="hidden sm:inline"> › </span>
            <Link href="/account/orders">Orders</Link> <span aria-hidden>›</span>{" "}
            <Link href={`/account/orders/${order.id}`} className="hidden sm:inline">Order Details</Link>
            <span aria-hidden className="hidden sm:inline"> › </span>
            <span aria-current="page" className="text-ink">Cancel Order</span>
          </nav>
          <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">Cancel Order</h1>
          <p className="mt-1 max-w-xs text-sm text-ink/80 sm:max-w-md">Select the item(s) you want to cancel and tell us the reason.</p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <form noValidate onSubmit={(e) => { e.preventDefault(); handleContinue(); }}
            className="space-y-5 lg:rounded-xl lg:border lg:border-line lg:bg-white/60 lg:p-6">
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

            <>
              <section aria-labelledby="items-title">
                <h2 id="items-title" className="font-serif text-lg text-ink">Select item(s) to cancel</h2>
                <div className="mt-3">
                  <Checkbox checked={allEligibleSelected} onChange={toggleAll} label="Select all eligible items" />
                </div>
                <ul className="mt-2 divide-y divide-line">
                  {order.items.map((it) => (
                    <li key={it.id} className="flex items-center gap-3 py-4 sm:gap-4">
                      <Checkbox checked={selected.has(it.id)} onChange={() => toggle(it.id)} srLabel={`Select ${it.brand} ${it.name}`} />
                      <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-sand sm:size-[72px]">
                        <img src={it.image} alt={`${it.brand} ${it.name}`} className="size-full object-cover" loading="lazy" />
                      </div>
                      <div className="min-w-0 flex-1 text-xs leading-snug">
                        <p className="font-serif text-[13px] text-muted">{it.brand}</p>
                        <p className="font-serif text-base text-ink sm:text-lg">{it.name}</p>
                        <p className="text-muted">{it.variant}</p>
                        <p className="mt-1 text-sm font-semibold text-ink sm:hidden">{money(it.price, order.currency)}</p>
                        <div className="mt-2 lg:hidden"><EligibilityTag kind={it.eligibility} /></div>
                      </div>
                      <div className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
                        <div className="flex items-baseline gap-6">
                          <span className="text-xs text-muted">Qty: {it.quantity}</span>
                          <span className="text-base font-semibold text-ink">{money(it.price, order.currency)}</span>
                        </div>
                        <div className="hidden lg:block"><EligibilityTag kind={it.eligibility} /></div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <Panel title="Reason for cancellation" open={reasonOpen} onOpenChange={setReasonOpen}
                className="border-t border-line lg:border-0">
                <fieldset>
                  <legend className="sr-only">Reason for cancellation</legend>
                  <div className="grid gap-3 sm:grid-flow-col sm:grid-rows-3 sm:gap-x-10">
                    {REASONS.map((r) => (
                      <Radio key={r.id} value={r.id} label={r.label} checked={reason === r.id} onChange={() => { setReason(r.id); setFeedback(null); }} />
                    ))}
                  </div>
                </fieldset>
                <textarea rows={2} value={details} onChange={(e) => { setDetails(e.target.value); setFeedback(null); }}
                  aria-label="Tell us more (optional)" placeholder="Tell us more (optional)"
                  className="mt-4 w-full resize-none rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none sm:ml-auto sm:block sm:w-[calc(50%-1.25rem)]" />
              </Panel>

              <div className="lg:hidden">
                <Panel title="Order Summary" className="border-t border-line"><SummaryBody order={order} /></Panel>
                <Panel title="Refund & Payment Information" className="border-y border-line"><RefundBody order={order} /></Panel>
              </div>

              <div className="flex gap-3 rounded-xl bg-sand/80 p-4 text-xs leading-relaxed text-muted">
                <InfoIcon width={22} height={22} className="mt-0.5 shrink-0 text-ink" />
                <div>
                  <p className="text-sm font-semibold text-ink">Please note</p>
                  <p>
                    Submitting a cancellation request does not guarantee immediate cancellation, especially if your order has
                    already entered the fulfillment process. We&rsquo;ll review your request and notify you of the outcome by email.
                  </p>
                </div>
              </div>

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

              <div className="grid gap-3 sm:grid-cols-2">
                <button type="submit" disabled={submitting} className={BTN_DARK}>
                  {submitting ? "Submitting..." : "Continue"}
                </button>
                <Link href={`/account/orders/${order.id}`} className={BTN_LIGHT}>Keep Order</Link>
              </div>
            </>
          </form>

          <aside className="hidden space-y-4 lg:block">
            <section aria-labelledby="summary-title" className={BOX}>
              <h2 id="summary-title" className="mb-2 font-serif text-lg text-ink">Order Summary</h2>
              <SummaryBody order={order} />
            </section>
            <section aria-labelledby="refund-title" className={BOX}>
              <h2 id="refund-title" className="mb-3 font-serif text-lg text-ink">Refund &amp; Payment Information</h2>
              <RefundBody order={order} />
            </section>
            <section aria-labelledby="help-title" className={`${BOX} flex items-center gap-4`}>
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