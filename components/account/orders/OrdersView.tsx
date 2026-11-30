"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { fetchUserOrdersApi, type UserOrderSummary } from "@/lib/api/account";
import type { Order, OrderActionId, OrderStatus, OrderTab } from "./types";
import { TAB_STATUSES } from "./data";
import { OrderCard } from "./OrderCard";
import { OrdersToolbar, type SortKey } from "./OrdersToolbar";
import { Pagination } from "./Pagination";
import { SupportBanner } from "./SupportBanner";

const PAGE_SIZE = 4;

export function mapBackendOrderStatus(raw?: string): OrderStatus {
  const s = (raw || "").toUpperCase();
  if (s.includes("CANCEL")) return "cancelled";
  if (s.includes("RETURN") || s.includes("REFUND")) return "returned";
  if (s.includes("DELIVER") || s === "COMPLETED") return "delivered";
  if (s.includes("SHIP") || s.includes("TRANSIT") || s.includes("DISPATCH")) return "shipped";
  return "processing";
}

function mapSummaryToOrder(o: UserOrderSummary): Order {
  return {
    id: o.orderNumber || String(o.orderId),
    placedOn: o.orderDate || new Date().toISOString().slice(0, 10),
    status: mapBackendOrderStatus(o.status),
    dateLabel: "Delivery",
    dateValue: o.shippingMethodName || o.statusLabel || "Standard",
    total: Number(o.total ?? 0),
    currency: "USD",
    items: (o.items || []).map((it, idx) => ({
      id: String(it.productId || idx),
      brand: o.boutiqueName || "Sidra",
      name: it.productName || "Jewellery Piece",
      variant:
        [it.goldKarat, it.color, it.size ? `Size ${it.size}` : ""]
          .filter(Boolean)
          .join(" • ") || "Fine Jewellery",
      quantity: it.quantity || 1,
      image: it.imageUrl || "/images/ring1.png",
    })),
  };
}

export function OrdersView() {
  const router = useRouter();
  const { currentUser, isReady } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<OrderTab>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!isReady) return;
    const token =
      currentUser?.accessToken ||
      (typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null);

    if (!token) {
      setOrders([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      const res = await fetchUserOrdersApi(token!);
      if (cancelled) return;
      if (res.ok && Array.isArray(res.data?.orders)) {
        setOrders(res.data!.orders.map(mapSummaryToOrder));
      } else if (!res.ok) {
        setErrorMsg(res.error || "Failed to load orders.");
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [isReady, currentUser?.accessToken]);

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
          o.items.some((i) => `${i.brand} ${i.name}`.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        switch (sort) {
          case "oldest":
            return +new Date(a.placedOn) - +new Date(b.placedOn);
          case "total-desc":
            return b.total - a.total;
          case "total-asc":
            return a.total - b.total;
          default:
            return +new Date(b.placedOn) - +new Date(a.placedOn);
        }
      });
  }, [orders, tab, query, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const withReset = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };

  const handleAction = (action: OrderActionId, order: Order) => {
    if (action === "details") router.push(`/account/orders/${encodeURIComponent(order.id)}`);
    if (action === "track") router.push(`/account/orders/${encodeURIComponent(order.id)}/track`);
    if (action === "cancel") router.push(`/account/orders/${encodeURIComponent(order.id)}/cancel`);
  };

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {errorMsg}
        </div>
      )}

      <OrdersToolbar
        query={query}
        onQuery={withReset(setQuery)}
        sort={sort}
        onSort={withReset(setSort)}
        tab={tab}
        onTab={withReset(setTab)}
        counts={counts}
      />

      {loading ? (
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-xl bg-sand" />
          <div className="h-44 animate-pulse rounded-xl bg-sand" />
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
          {orders.length === 0
            ? "You haven't placed any orders yet."
            : "No orders match your search. Try a different order number or clear the filters."}
        </p>
      ) : (
        <ul className="space-y-4">
          {visible.map((o) => (
            <li key={o.id}>
              <OrderCard order={o} onAction={handleAction} />
            </li>
          ))}
        </ul>
      )}

      <Pagination page={page} pageCount={pageCount} onPage={setPage} />
      <SupportBanner />
    </div>
  );
}
