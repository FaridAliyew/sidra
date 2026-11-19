"use client";

import { useState } from "react";
import Link from "next/link";
import type { Order, OrderAction, OrderActionId } from "./types";
import { STATUS_ACTIONS } from "./data";
import { StatusBadge } from "./StatusBadge";

interface Props {
  order: Order;
  onAction?: (action: OrderActionId, order: Order) => void;
}

const fmtMoney = (n: number, c: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

const btn =
  "inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const btnPrimary = `${btn} border-ink bg-ink text-white hover:bg-ink/85`;
const btnGhost = `${btn} border-ink/80 bg-white text-ink hover:bg-sand`;

export function OrderCard({ order, onAction }: Props) {
  const [moreOpen, setMoreOpen] = useState(false);
  const actions = STATUS_ACTIONS[order.status];
  const mobileVisible = actions.length > 2 ? actions.slice(0, 2) : actions;
  const overflow = actions.length > 2 ? actions.slice(2) : [];
  const headingId = `order-${order.id}`;

  const renderBtn = (a: OrderAction, extra = "") => (
    <button key={a.id} type="button" onClick={() => onAction?.(a.id, order)}
      className={`${a.primary ? btnPrimary : btnGhost} ${extra}`}>
      {a.label}
      {a.id === "track" && <span aria-hidden>→</span>}
    </button>
  );

  return (
    <article aria-labelledby={headingId}
      className="rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(60,40,20,.04)] md:p-5">
      <header className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-3 md:grid-cols-[1.2fr_1fr_auto_auto] md:items-center">
        <div>
          <h3 id={headingId} className="text-sm font-semibold text-ink md:text-[15px]">
            <span className="hidden md:inline">Order </span>#{order.id}
          </h3>
          <p className="text-xs text-muted">
            <span className="hidden md:inline">Placed on </span>{fmtDate(order.placedOn)}
          </p>
        </div>

        <div className="order-3 col-span-2 flex items-center gap-3 md:order-none md:col-span-1">
          <StatusBadge status={order.status} />
          <p className="text-xs text-ink md:text-sm">
            <span className="hidden text-muted md:block">{order.dateLabel}</span>
            <span className="font-medium">{order.dateValue}</span>
          </p>
        </div>

        <p className="text-right md:text-left">
          <span className="hidden text-xs text-muted md:block">Total</span>
          <span className="text-base font-semibold text-ink md:text-lg">{fmtMoney(order.total, order.currency)}</span>
        </p>

        <Link href={`/account/orders/${order.id}`} aria-label={`View order ${order.id}`} className="hidden text-ink md:block">
          <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </header>

      <ul className="mt-4 flex gap-3 md:gap-5">
        {order.items.map((item) => (
          <li key={item.id} className="flex min-w-0 items-center gap-3 md:flex-1 md:max-w-[33%]">
            <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-sand sm:size-20 md:size-[72px]">
              <img src={item.image} alt={`${item.brand} ${item.name}`} className="size-full object-cover" loading="lazy" />
            </div>
            <div className="hidden min-w-0 text-xs leading-snug md:block">
              <p className="font-serif text-[13px] text-ink">{item.brand}</p>
              <p className="truncate font-serif text-[13px] text-ink">{item.name}</p>
              <p className="text-muted">{item.variant}</p>
              <p className="text-muted">Qty: {item.quantity}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted md:hidden">
        {order.items.length} {order.items.length === 1 ? "item" : "items"}
      </p>

      <div className="mt-4 hidden grid-cols-4 gap-3 md:grid">
        {actions.map((a, i) => renderBtn(a, actions.length === 2 && i === 0 ? "col-start-3" : ""))}
      </div>

      <div className="mt-3 md:hidden">
        <div className="grid grid-cols-2 gap-2">{mobileVisible.map((a) => renderBtn(a))}</div>
        {overflow.length > 0 && (
          <>
            <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)}
              className={`${btnGhost} mt-2`}>
              More actions
              <svg className={`size-4 transition-transform ${moreOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {moreOpen && <div className="mt-2 grid grid-cols-2 gap-2">{overflow.map((a) => renderBtn(a))}</div>}
          </>
        )}
      </div>
    </article>
  );
}