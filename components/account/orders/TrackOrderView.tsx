"use client";

import Link from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { TrackEvent, TrackingView } from "./track-data";
import { BoxIcon, CardIcon, ChatIcon, CheckIcon, ArrowRightIcon, MastercardIcon, PinIcon, TruckIcon } from "./details-icons";
import { ArrowLeftIcon, ChevronDownIcon, ExternalLinkIcon, FedExLogo, GemIcon, RefreshIcon, ShieldIcon } from "./track-icons";
import { fetchTrackingByOrderId } from "@/lib/api/orders";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const CARD = "rounded-xl border border-line bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(60,40,20,.04)] sm:px-5 sm:py-4";
const FLAT = "max-lg:rounded-xl max-lg:border max-lg:border-line max-lg:bg-white max-lg:px-4 max-lg:py-3.5";
const BTN = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const BTN_DARK = `${BTN} border-ink bg-ink text-white hover:bg-ink/85`;
const BTN_LIGHT = `${BTN} border-ink/80 bg-white text-ink hover:bg-sand`;

const BP = {
  md: { btn: "md:pointer-events-none", hide: "md:hidden", show: "md:block" },
  lg: { btn: "lg:pointer-events-none", hide: "lg:hidden", show: "lg:block" },
} as const;

interface PanelProps {
  title: string;
  hint?: string; 
  icon?: ReactNode;
  action?: ReactNode;
  bp?: keyof typeof BP;
  flat?: boolean;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}

function Panel({ title, hint, icon, action, bp = "md", flat = false, defaultOpen = false, className = "", children }: PanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const b = BP[bp];
  return (
    <section className={`${flat ? FLAT : CARD} ${className}`}>
      <div className="flex items-center gap-3">
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className={`flex flex-1 items-center gap-3 text-left ${b.btn}`}>
          {icon && <span className="hidden text-ink md:block">{icon}</span>}
          <h3 className="flex-1 font-serif text-[15px] text-ink">{title}</h3>
          {hint && <span className={`text-sm font-semibold text-ink ${b.hide}`}>{hint}</span>}
          <ChevronDownIcon width={16} height={16} className={`${b.hide} transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {action}
      </div>
      <div id={id} className={`${open ? "block" : "hidden"} ${b.show} mt-2`}>{children}</div>
    </section>
  );
}

function Progress({ steps, current }: Pick<TrackingView, "steps"> & { current: number }) {
  return (
    <ol aria-label="Order progress" className={`${CARD} grid grid-cols-5`}>
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        const circle = done
          ? "border-[#D9BFA3] bg-sand text-ink"
          : active ? "border-ink bg-ink text-white" : "border-line bg-white text-muted";
        return (
          <li key={s.label} aria-current={active ? "step" : undefined} className="relative flex flex-col items-center px-0.5 text-center">
            {i > 0 && <span aria-hidden className={`absolute right-1/2 top-4 h-px w-full sm:top-5 ${i <= current ? "bg-[#D9BFA3]" : "bg-line"}`} />}
            <span className={`relative z-10 grid size-8 place-items-center rounded-full border sm:size-10 ${circle}`}>
              {done ? <CheckIcon width={16} height={16} /> : i === steps.length - 1 ? <BoxIcon width={16} height={16} /> : <TruckIcon width={16} height={16} />}
            </span>
            <span className={`mt-2 text-[11px] leading-tight sm:text-xs ${active ? "font-semibold text-ink" : done ? "text-ink" : "text-muted"}`}>{s.label}</span>
            {s.date && <span className="mt-0.5 hidden text-[11px] leading-tight text-muted lg:block">{s.date}<br />{s.time}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function History({ events }: { events: TrackEvent[] }) {
  return (
    <section aria-labelledby="history-title" className={CARD}>
      <h3 id="history-title" className="font-serif text-lg text-ink">Tracking History</h3>
      <ol className="mt-4">
        {events.map((e, i) => (
          <li key={`${e.title}-${i}`} className="relative pb-6 pl-10 last:pb-0">
            {i < events.length - 1 && <span aria-hidden className="absolute bottom-0 left-3 top-7 w-px bg-[#D9BFA3]" />}
            <span aria-hidden className={`absolute left-0 top-0 grid size-6 place-items-center rounded-full border ${e.done ? "border-[#D9BFA3] bg-sand text-ink" : "border-line bg-white"}`}>
              {e.done && <CheckIcon width={13} height={13} />}
            </span>
            <div className="grid gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
              <div className="text-xs text-muted">
                {e.date && <p className="text-ink">{e.date} <span className="ml-1.5">{e.time}</span></p>}
                {e.location && <p>{e.location}</p>}
              </div>
              <div className="text-sm">
                <p className="font-semibold text-ink">{e.title}</p>
                <p className="text-xs text-muted">{e.description}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const TRUST = [
  { icon: ShieldIcon, title: "Secure Payments", text: "Your information is encrypted" },
  { icon: TruckIcon, title: "Insured Global Delivery", text: "To 100+ countries" },
  { icon: RefreshIcon, title: "Easy Returns", text: "Hassle-free within 30 days" },
  { icon: GemIcon, title: "Authenticity Guaranteed", text: "Every piece is verified" },
];

function TrustBar() {
  return (
    <ul className="grid grid-cols-4 gap-2 border-t border-line py-6 lg:gap-6">
      {TRUST.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex flex-col items-center gap-2 text-center lg:flex-row lg:text-left">
          <Icon width={24} height={24} strokeWidth={1.3} className="shrink-0 text-ink" />
          <div>
            <p className="text-[11px] font-semibold leading-tight text-ink lg:text-xs">{title}</p>
            <p className="hidden text-xs text-muted lg:block">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TrackOrderView({ data: initialData }: { data: TrackingView }) {
  const [data, setData] = useState<TrackingView>(initialData);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setData(initialData);
    (async () => {
      try {
        const res = await fetchTrackingByOrderId(initialData.order.id, initialData);
        if (!active) return;
        setData(res.tracking);
        setFeedback({ type: "success", text: res.message });
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Could not load tracking details from server.",
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialData]);

  const { order, steps, currentStep, events, carrier } = data;
  const s = order.summary;

  return (
    <>
      <section className="relative flex min-h-[190px] items-center overflow-hidden bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] lg:min-h-[250px]">
        <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right" />
        <div className="relative mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
            <ArrowLeftIcon width={14} height={14} /> Back to Orders
          </Link>
          <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">Track Your Order</h1>
          <p className="mt-1 hidden text-sm text-ink/80 lg:block">Extraordinary pieces. A more meaningful tomorrow.</p>
          <p className="mt-3 text-base font-semibold text-ink">Order #{order.id}</p>
          <p className="text-sm text-muted">Placed on {order.placedOn}</p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1280px] space-y-4 px-4 py-6 sm:px-6 lg:space-y-5 lg:px-8">
        {loading && (
          <p role="status" className="text-xs text-muted">Loading tracking details...</p>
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

        <Progress steps={steps} current={currentStep} />

        <section aria-labelledby="status-title" className="rounded-xl bg-sand/70 px-4 py-5 sm:px-6 lg:py-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <TruckIcon width={40} height={40} strokeWidth={1.2} className="shrink-0 text-ink" />
              <div>
                <h2 id="status-title" className="font-serif text-lg text-ink lg:text-xl">Your order has been shipped</h2>
                <p className="mt-1 hidden max-w-md text-sm text-muted lg:block">
                  Your order is on its way. You can track your package in real time using the tracking number below.
                </p>
              </div>
            </div>
            <div className="pl-14 lg:border-l lg:border-line lg:pl-8 lg:pr-4">
              <p className="text-sm text-ink">Expected delivery</p>
              <p className="font-serif text-2xl text-ink lg:text-3xl">{order.expectedDelivery}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="carrier-title" className={`${CARD} flex flex-col gap-3 md:flex-row md:items-center md:justify-between`}>
          <div className="flex items-center gap-4">
            <h3 id="carrier-title" className="sr-only">Carrier and tracking</h3>
            <p className="font-serif text-[15px] text-ink md:hidden">Carrier &amp; Tracking</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <FedExLogo />
            <a href={carrier.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-2">
              {carrier.trackingNumber} <ExternalLinkIcon width={14} height={14} />
            </a>
          </div>
          <a href={carrier.url} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-ink hover:underline">
            Track on {carrier.name} <span aria-hidden>›</span>
          </a>
        </section>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
          <div className="space-y-4 lg:space-y-6">
            <div className="grid gap-3 md:gap-4 lg:grid-cols-2">
              <Panel title="Delivery Address" icon={<PinIcon />}
                action={<button type="button" className="hidden text-xs text-ink underline underline-offset-2 md:inline">Edit</button>}>
                <div className="space-y-0.5 text-xs leading-relaxed text-muted">
                  <p className="text-sm font-medium text-ink">{order.address.name}</p>
                  {order.address.lines.map((l) => <p key={l}>{l}</p>)}
                </div>
              </Panel>
              <Panel title="Shipping Method" icon={<TruckIcon />}>
                <div className="space-y-0.5 text-xs leading-relaxed text-muted">
                  <p className="text-sm text-ink">{order.delivery.method}</p>
                  <p>{order.delivery.window}</p>
                  <p className="hidden lg:block">Reliable delivery with full tracking.</p>
                </div>
              </Panel>
            </div>

            <History events={events} />

            <section className="relative hidden min-h-[160px] items-center overflow-hidden rounded-xl bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] p-8 lg:flex">
              <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right opacity-80" />
              <div className="relative">
                <h3 className="font-serif text-2xl leading-tight text-ink">Every journey<br />brings a brighter tomorrow.</h3>
                <p className="mt-1 text-sm text-ink/80">Discover new pieces while you wait.</p>
                <Link href="/" className={`${BTN_DARK} mt-3 !h-9 !w-auto px-4`}>Shop Now <ArrowRightIcon width={14} height={14} /></Link>
              </div>
            </section>
          </div>

          <aside className="space-y-3 lg:space-y-4 lg:rounded-xl lg:border lg:border-line lg:bg-white lg:p-5 lg:shadow-[0_1px_2px_rgba(60,40,20,.04)]">
            <Panel bp="lg" flat title={`Order Summary (${order.items.length} items)`} hint={money(s.total)}>
              <ul className="divide-y divide-line">
                {order.items.map((it) => (
                  <li key={it.id} className="flex items-center gap-3 py-3">
                    <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                      <img src={it.image} alt={`${it.brand} ${it.name}`} className="size-full object-cover" loading="lazy" />
                    </div>
                    <div className="min-w-0 flex-1 text-[11px] leading-snug text-muted">
                      <p className="font-serif text-xs text-ink">{it.brand}</p>
                      <p className="font-serif text-xs text-ink">{it.name}</p>
                      <p>{it.attributes.join(" • ")} • Qty: {it.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold text-ink">{money(it.price)}</p>
                  </li>
                ))}
              </ul>
              <dl className="space-y-2 border-t border-line pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal ({order.items.length} items)</dt><dd>{money(s.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="font-medium">{s.shipping === 0 ? "FREE" : money(s.shipping)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Estimated taxes</dt><dd>{money(s.taxes)}</dd></div>
                <div className="flex items-baseline justify-between border-t border-line pt-3">
                  <dt className="font-semibold text-ink">Total (USD)</dt>
                  <dd className="text-xl font-semibold text-ink">{money(s.total)}</dd>
                </div>
              </dl>
            </Panel>

            <Panel flat defaultOpen title="Payment Method" className="lg:border-t lg:border-line lg:pt-4">
              <p className="flex items-center gap-2 text-sm text-ink">
                <MastercardIcon />
                <span aria-label={`${order.payment.brand} ending in ${order.payment.last4}`}>•••• {order.payment.last4}</span>
              </p>
            </Panel>

            <div className="space-y-2 pt-1">
              <Link href={`/account/orders/${order.id}`} className={BTN_DARK}>
                View Order Details <ArrowRightIcon width={16} height={16} />
              </Link>
              <Link href="/support" className={BTN_LIGHT}><ChatIcon width={16} height={16} /> Contact Support</Link>
            </div>
          </aside>
        </div>

        <TrustBar />
      </div>
    </>
  );
}