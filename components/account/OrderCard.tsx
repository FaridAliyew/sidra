"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import { Card, btnDark, btnOutline } from "./Card";
import Thumb from "./Thumb";
import { fmt } from "./data";
import type { Order } from "./types";

interface OrderCardProps {
  order: Order | null;
  itemCount?: number;
  loading?: boolean;
}

export default function OrderCard({ order, itemCount, loading }: OrderCardProps) {
  if (loading) {
    return (
      <Card title="Recent Order" href="/account/orders" linkLabel="View all orders">
        <div className="animate-pulse space-y-4 py-2">
          <div className="h-4 w-40 rounded bg-sand" />
          <div className="grid grid-cols-3 gap-3 sm:flex">
            <div className="aspect-square w-full rounded-md bg-sand sm:h-24 sm:w-24" />
            <div className="aspect-square w-full rounded-md bg-sand sm:h-24 sm:w-24" />
          </div>
          <div className="h-9 w-full rounded bg-sand" />
        </div>
      </Card>
    );
  }

  if (!order) {
    return (
      <Card title="Recent Order" href="/account/orders" linkLabel="View all orders">
        <div className="py-6 text-center">
          <p className="text-sm font-medium text-ink">You haven&apos;t placed an order yet.</p>
          <p className="mt-1 text-xs text-muted">
            Once you place an order, you can track its delivery and view details here.
          </p>
          <Link href="/collections" className={`${btnDark} mt-5 inline-flex px-6`}>
            Explore Jewellery <ArrowRightIcon className="h-3 w-3" aria-hidden />
          </Link>
        </div>
      </Card>
    );
  }

  const count = itemCount ?? order.items.length;

  return (
    <Card title="Recent Order" href="/account/orders" linkLabel="View all orders">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold">
            #{order.id}
            <span className="inline-flex items-center gap-1.5 rounded bg-ok-bg px-1.5 py-0.5 text-[10px] font-medium text-ok-fg">
              <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
              {order.status}
            </span>
          </p>
          <p className="mt-1 text-xs text-muted">Placed on {order.placedOn}</p>
        </div>
        {order.eta && (
          <p className="hidden text-right text-xs text-muted sm:block">
            Expected delivery
            <span className="block font-serif text-lg text-ink">{order.eta}</span>
          </p>
        )}
      </div>

      {order.items.length > 0 && (
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:flex">
          {order.items.slice(0, 3).map((i) => (
            <li key={i.id}>
              <Thumb src={i.image} alt={i.name} className="aspect-square w-full sm:h-24 sm:w-24" />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex items-end justify-between text-xs text-muted">
        <span>{count} {count === 1 ? "item" : "items"}</span>
        <span className="text-sm font-semibold text-ink">{fmt(order.total)}</span>
      </div>
      {order.eta && (
        <p className="mt-1 text-xs text-muted sm:hidden">
          Expected delivery: <b className="text-ink">{order.eta}</b>
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link href={`/account/orders/${encodeURIComponent(order.id)}/track`} className={btnDark}>
          Track Order <ArrowRightIcon className="h-3 w-3" aria-hidden />
        </Link>
        <Link href={`/account/orders/${encodeURIComponent(order.id)}`} className={btnOutline}>
          <span className="sm:hidden">Details</span>
          <span className="hidden sm:inline">View Details</span>
        </Link>
      </div>
    </Card>
  );
}
