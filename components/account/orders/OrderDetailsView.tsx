"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { OrderDetails } from "./details-data";
import { StatusBadge } from "./StatusBadge";
import {
  ArrowRightIcon, BagIcon, BoxIcon, CardIcon, ChatIcon, CheckIcon, ChevronRightIcon,
  DownloadIcon, MastercardIcon, PinIcon, ReturnIcon, TruckIcon,
} from "./details-icons";
import { fetchOrderDetailsById } from "@/lib/api/orders";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const card = "rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(60,40,20,.04)] sm:p-5";
const btn =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const btnDark = `${btn} border-ink bg-ink text-white hover:bg-ink/85`;
const btnLight = `${btn} border-ink/80 bg-white text-ink hover:bg-sand`;

function Timeline({ steps, current }: { steps: OrderDetails["steps"]; current: number }) {
  return (
    <ol aria-label="Order progress" className="grid grid-cols-5">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        const circle = done
          ? "border-[#D9BFA3] bg-sand text-ink"
          : active
            ? "border-ink bg-ink text-white"
            : "border-line bg-white text-muted";
        return (
          <li key={s.label} aria-current={active ? "step" : undefined}
            className="relative flex flex-col items-center px-0.5 text-center">
            {i > 0 && (
              <span aria-hidden className={`absolute right-1/2 top-4 h-px w-full ${i <= current ? "bg-[#D9BFA3]" : "bg-line"}`} />
            )}
            <span className={`relative z-10 grid size-8 place-items-center rounded-full border ${circle}`}>
              {done ? <CheckIcon width={16} height={16} /> : i === 4 ? <BoxIcon width={15} height={15} /> : <TruckIcon width={15} height={15} />}
            </span>
            <span className={`mt-2 text-[11px] leading-tight sm:text-xs ${active ? "font-semibold text-ink" : done ? "text-ink" : "text-muted"}`}>
              {s.label}
            </span>
            {s.at && <span className="mt-0.5 hidden text-[11px] text-muted sm:block">{s.at}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function InfoCard({ icon, title, action, children }: { icon: ReactNode; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${card} flex gap-3`}>
      <span className="mt-0.5 text-ink">{icon}</span>
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-[15px] text-ink">{title}</h3>
          {action}
        </div>
        <div className="mt-1 space-y-0.5 text-xs leading-relaxed text-muted">{children}</div>
      </div>
    </section>
  );
}

function PaymentLine({ brand, last4 }: OrderDetails["payment"]) {
  return (
    <p className="flex items-center gap-2 text-sm text-ink">
      <MastercardIcon />
      <span aria-label={`${brand} ending in ${last4}`}>•••• {last4}</span>
    </p>
  );
}

function ActionRow({ icon, title, hint, href }: { icon: ReactNode; title: string; hint: string; href?: string }) {
  const inner = (
    <>
      <span className="text-ink">{icon}</span>
      <span className="flex-1 text-left">
        <span className="block text-sm font-medium text-ink">{title}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <ChevronRightIcon width={16} height={16} className="text-ink" />
    </>
  );
  const cls = "flex w-full items-center gap-3 rounded-lg border border-line bg-white px-3 py-3 transition hover:bg-sand/60";
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" className={cls}>{inner}</button>;
}

export function OrderDetailsView({ order: initialOrder }: { order: OrderDetails }) {
  const [order, setOrder] = useState<OrderDetails>(initialOrder);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setOrder(initialOrder);
    (async () => {
      try {
        const res = await fetchOrderDetailsById(initialOrder.id, initialOrder);
        if (!active) return;
        setOrder(res.order);
        setFeedback({ type: "success", text: res.message });
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Could not refresh order details.",
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialOrder]);

  const { summary: s } = order;

  return (
    <div className="space-y-6">
      {loading && (
        <p role="status" className="text-xs text-muted">Loading order details...</p>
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

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={order.status} />
          <p className="text-sm text-ink">Expected delivery: <span className="font-semibold">{order.expectedDelivery}</span></p>
        </div>
      </header>

      <Timeline steps={order.steps} current={order.currentStep} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href={`/account/orders/${order.id}/track`} className={btnDark}>
          Track Order <ArrowRightIcon width={16} height={16} />
        </Link>
        <button type="button" className={btnLight}><DownloadIcon width={16} height={16} /> Download Invoice</button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-4 lg:space-y-6">
          <section aria-labelledby="items-title" className={card}>
            <h3 id="items-title" className="font-serif text-lg text-ink">Order Items ({order.items.length})</h3>
            <ul className="mt-3 divide-y divide-line">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 py-3 sm:gap-4">
                  <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-sand sm:size-20">
                    <img src={it.image} alt={`${it.brand} ${it.name}`} className="size-full object-cover" loading="lazy" />
                  </div>
                  <div className="min-w-0 flex-1 text-xs leading-snug">
                    <p className="font-serif text-[13px] text-ink">{it.brand}</p>
                    <p className="font-serif text-[13px] text-ink">{it.name}</p>
                    {it.attributes.map((a) => <p key={a} className="text-muted">{a}</p>)}
                    <p className="text-muted">Qty: {it.quantity}</p>
                  </div>
                  <p className="text-sm font-semibold text-ink">{money(it.price)}</p>
                  <ChevronRightIcon width={16} height={16} className="text-ink lg:hidden" />
                </li>
              ))}
            </ul>
          </section>

          <div>
            <h3 className="mb-3 hidden font-serif text-lg text-ink lg:block">Delivery Information</h3>
            <div className="grid gap-4 lg:grid-cols-2">
              <InfoCard icon={<PinIcon />} title="Delivery Address"
                action={<button type="button" className="text-xs text-ink underline underline-offset-2">Edit</button>}>
                <p className="font-medium text-ink">{order.address.name}</p>
                {order.address.lines.map((l) => <p key={l}>{l}</p>)}
              </InfoCard>

              <InfoCard icon={<TruckIcon />} title="Delivery Method">
                <p className="text-ink">{order.delivery.method}</p>
                <p>{order.delivery.window}</p>
                {order.delivery.note && (
                  <p className="pt-1">
                    <span className="inline-block rounded-md bg-sand px-2 py-0.5 text-[11px] text-[#7A4E20]">{order.delivery.note}</span>
                  </p>
                )}
              </InfoCard>

              <div className="lg:hidden">
                <InfoCard icon={<CardIcon />} title="Payment Method"
                  action={<button type="button" className="text-xs text-ink underline underline-offset-2">Edit</button>}>
                  <PaymentLine {...order.payment} />
                </InfoCard>
              </div>
            </div>
          </div>
        </div>

        <aside aria-labelledby="summary-title" className={`${card} space-y-4`}>
          <h3 id="summary-title" className="font-serif text-lg text-ink">Order Summary</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal ({order.items.length} items)</dt><dd>{money(s.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="font-medium">{s.shipping === 0 ? "FREE" : money(s.shipping)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Estimated taxes</dt><dd>{money(s.taxes)}</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-semibold text-ink">Total (USD)</dt>
              <dd className="text-xl font-semibold text-ink">{money(s.total)}</dd>
            </div>
          </dl>

          <div className="hidden border-t border-line pt-3 lg:block">
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-ink"><CardIcon /> Payment Method</p>
            <PaymentLine {...order.payment} />
          </div>

          <button type="button" className={btnDark}><BagIcon width={16} height={16} /> Buy Again</button>

          <div className="space-y-2">
            <ActionRow icon={<ReturnIcon />} title="Start Return" hint="Available after delivery" href={`/account/orders/${order.id}/return`} />
            <ActionRow icon={<ChatIcon />} title="Write a Review" hint="Available after delivery" />
            <ActionRow icon={<ChatIcon />} title="Contact Support" hint="Get help with your order" href="/support" />
          </div>
        </aside>
      </div>

      <section className="hidden items-center justify-between rounded-xl bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] p-8 lg:flex">
        <div>
          <h3 className="font-serif text-3xl leading-tight text-ink">Every piece<br />has a further story.</h3>
          <p className="mt-2 text-sm text-ink/80">Thank you for being part of ours.</p>
          <Link href="/" className={`${btnLight} mt-4 !w-auto px-5`}>Continue Shopping <ArrowRightIcon width={16} height={16} /></Link>
        </div>
      </section>
    </div>
  );
}