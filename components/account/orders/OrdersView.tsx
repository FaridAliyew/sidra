"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Order, OrderActionId, OrderTab } from "./types";
import { ORDERS, TAB_STATUSES } from "./data";
import { OrderCard } from "./OrderCard";
import { OrdersToolbar, type SortKey } from "./OrdersToolbar";
import { Pagination } from "./Pagination";
import { SupportBanner } from "./SupportBanner";

const PAGE_SIZE = 4;

export function OrdersView({ orders = ORDERS }: { orders?: Order[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<OrderTab>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    const c = {} as Record<OrderTab, number>;
    (Object.keys(TAB_STATUSES) as OrderTab[]).forEach((t) => {
      const s = TAB_STATUSES[t];
      c[t] = s ? orders.filter((o) => s.includes(o.status)).length : orders.length;
    });
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    const s = TAB_STATUSES[tab];
    const q = query.trim().toLowerCase();
    return orders
      .filter((o) => !s || s.includes(o.status))
      .filter(
        (o) =>
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.items.some((i) => `${i.brand} ${i.name}`.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        switch (sort) {
          case "oldest": return +new Date(a.placedOn) - +new Date(b.placedOn);
          case "total-desc": return b.total - a.total;
          case "total-asc": return a.total - b.total;
          default: return +new Date(b.placedOn) - +new Date(a.placedOn);
        }
      });
  }, [orders, tab, query, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const withReset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  const handleAction = (action: OrderActionId, order: Order) => {
    if (action === "details") router.push(`/account/orders/${order.id}`);
    if (action === "track") router.push(`/account/orders/${order.id}/track`);
    if (action === "cancel") router.push(`/account/orders/${order.id}/cancel`);
    if (action === "return-start" || action === "return-item") {
      const numericId = order.id.replace(/[^0-9]/g, "");
      router.push(`/return/start-return?orderId=${numericId}`);
    }
  };

  return (
    <div className="space-y-4">
      <OrdersToolbar
        query={query} onQuery={withReset(setQuery)}
        sort={sort} onSort={withReset(setSort)}
        tab={tab} onTab={withReset(setTab)} counts={counts} />

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
          No orders match your search. Try a different order number or clear the filters.
        </p>
      ) : (
        <ul className="space-y-4">
          {visible.map((o) => (
            <li key={o.id}><OrderCard order={o} onAction={handleAction} /></li>
          ))}
        </ul>
      )}

      <Pagination page={page} pageCount={pageCount} onPage={setPage} />
      <SupportBanner />
    </div>
  );
}