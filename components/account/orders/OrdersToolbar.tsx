import type { OrderTab } from "./types";

export type SortKey = "newest" | "oldest" | "total-desc" | "total-asc";

const TABS: { id: OrderTab; label: string; short?: string }[] = [
  { id: "all", label: "All Orders", short: "All" },
  { id: "in-progress", label: "In Progress" },
  { id: "delivered", label: "Delivered" },
  { id: "returns", label: "Returns" },
  { id: "cancelled", label: "Cancelled" },
];

interface Props {
  query: string; onQuery: (v: string) => void;
  sort: SortKey; onSort: (v: SortKey) => void;
  tab: OrderTab; onTab: (t: OrderTab) => void;
  counts: Record<OrderTab, number>;
}

export function OrdersToolbar({ query, onQuery, sort, onSort, tab, onTab, counts }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div className="order-2 flex items-end gap-3 sm:order-1">
        <label className="relative flex-1">
          <span className="sr-only">Search orders</span>
          <svg className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input type="search" value={query} onChange={(e) => onQuery(e.target.value)}
            placeholder="Search by order number, product or brand..."
            className="h-11 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none" />
        </label>

        <label className="flex items-center gap-2 text-sm text-muted">
          <span className="hidden sm:inline">Sort by</span>
          <select value={sort} onChange={(e) => onSort(e.target.value as SortKey)}
            className="h-11 rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="total-desc">Total: high to low</option>
            <option value="total-asc">Total: low to high</option>
          </select>
        </label>

        <button type="button" aria-label="Filters"
          className="grid size-11 place-items-center rounded-lg border border-line bg-white sm:hidden">
          <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
          </svg>
        </button>
      </div>

      <div role="tablist" aria-label="Order status"
        className="order-1 -mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:order-2 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button key={t.id} role="tab" aria-selected={active} onClick={() => onTab(t.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${
                active ? "border border-[#E9CDB4] bg-sand font-medium text-ink" : "text-muted hover:text-ink"}`}>
                {t.short ? (
                  <>
                    <span className="lg:hidden">{t.short}</span>
                    <span className="hidden lg:inline">{t.label}</span>
                  </>
                ) : (
                  t.label
                )}{" "}
                <span className="text-xs">({counts[t.id]})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}