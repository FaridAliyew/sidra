"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, BagIcon, ChevronDownIcon, CloseIcon, CreditCardIcon, ReturnBoxIcon, SearchIcon, TruckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { OrderCountryFlag as Flag } from "./OrderCountryFlag";
import { storeProductImages } from "./store-product-images";
import { defaultOrderFilters, filterOrders, orderCSV, orderStages, ORDERS_WORKSPACE_KEY, parseOrdersWorkspace, sampleOrders, type OrderFilters, type OrdersWorkspace, type SellerOrder } from "./seller-orders-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./SellerOrders.module.css";

const money = (value: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const date = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const time = (value: string) => new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("sidra-orders-updated", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-orders-updated", callback); }; }
function snapshot() { try { return sessionStorage.getItem(ORDERS_WORKSPACE_KEY) || ""; } catch { return ""; } }
function Badge({ children }: { children: ReactNode }) { return <span className={styles.badge} data-status={String(children)}>{children}</span>; }
function SelectPage({ checked, mixed, onChange }: { checked: boolean; mixed: boolean; onChange: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (input.current) input.current.indeterminate = mixed; }, [mixed]);
  return <input ref={input} type="checkbox" aria-label="Select orders on this page" checked={checked} onChange={onChange} />;
}

export function SellerOrders() {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const workspace = useMemo(() => parseOrdersWorkspace(raw), [raw]);
  const [filters, setFilters] = useState<OrderFilters>({ ...defaultOrderFilters });
  const [applied, setApplied] = useState<OrderFilters>({ ...defaultOrderFilters });
  const [tab, setTab] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [more, setMore] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [viewName, setViewName] = useState("");
  const [viewError, setViewError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const viewsDialog = useRef<HTMLDialogElement>(null);
  const filtered = filterOrders(sampleOrders, applied, tab, sort);
  const pageCount = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * 10, currentPage * 10);
  const selectedOrders = sampleOrders.filter((order) => selected.includes(order.id));
  const allVisible = visible.length > 0 && visible.every((order) => selected.includes(order.id));
  const someVisible = visible.some((order) => selected.includes(order.id));
  const fulfill = sampleOrders.filter((o) => o.stage === "Unfulfilled");
  const exceptions = sampleOrders.filter((o) => o.exception);
  const payments = sampleOrders.filter((o) => ["Pending", "Failed", "Partial"].includes(o.payment));
  const returns = sampleOrders.filter((o) => o.stage === "Returns");
  const highValue = sampleOrders.filter((o) => o.total >= 4000).sort((a, b) => b.total - a.total);

  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function resetResults() { setPage(1); setSelected([]); }
  function update(key: keyof OrderFilters, value: string) { setFilters((current) => ({ ...current, [key]: value })); }
  function clear() { setFilters({ ...defaultOrderFilters }); setApplied({ ...defaultOrderFilters }); setTab("All"); setSort("newest"); resetResults(); setFeedback(""); }
  function apply() {
    if ([filters.minimum, filters.maximum].some((value) => value && (!/^\d+(\.\d{1,2})?$/.test(value) || !Number.isFinite(Number(value)))) || filters.minimum && filters.maximum && Number(filters.minimum) > Number(filters.maximum)) { setFeedback("Enter a valid total range. Minimum must not exceed maximum."); return; }
    setApplied({ ...filters }); resetResults(); setFeedback("");
  }
  function showOrder(order: SellerOrder) { router.push(`/admin/orders/${encodeURIComponent(order.id)}`); }
  function persist(next: OrdersWorkspace) { sessionStorage.setItem(ORDERS_WORKSPACE_KEY, JSON.stringify(next)); window.dispatchEvent(new Event("sidra-orders-updated")); }
  function exportOrders(orders: SellerOrder[]) {
    if (!orders.length) { setFeedback("Choose at least one order to export."); return; }
    const url = URL.createObjectURL(new Blob(["\uFEFF", orderCSV(orders)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "sidra-sample-orders.csv"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback(`${orders.length} sample orders exported.`);
  }
  function saveView() {
    if (!viewName.trim()) { setViewError("Enter a name for this view."); return; }
    try {
      const fresh = parseOrdersWorkspace(snapshot());
      if (fresh.views.length >= 12) { setViewError("Remove a saved view before adding another (maximum 12)."); return; }
      persist({ ...fresh, views: [...fresh.views, { id: crypto.randomUUID(), name: viewName.trim().slice(0, 40), filters: { ...applied }, tab }] });
      setViewName(""); setViewError(""); setFeedback("Current applied filters saved.");
    } catch { setViewError("This view could not be saved. Check browser storage."); }
  }
  function removeView(id: string) { try { const fresh = parseOrdersWorkspace(snapshot()); persist({ ...fresh, views: fresh.views.filter((v) => v.id !== id) }); } catch { setViewError("This view could not be removed."); } }
  function applyView(id: string) { const view = workspace.views.find((v) => v.id === id); if (view) { setFilters({ ...view.filters }); setApplied({ ...view.filters }); setTab(view.tab); resetResults(); viewsDialog.current?.close(); } }
  function selectPage() { setSelected(allVisible ? selected.filter((id) => !visible.some((o) => o.id === id)) : [...new Set([...selected, ...visible.map((o) => o.id)])]); }
  function focusGroup(group: string) {
    clear();
    if (group === "Orders to Fulfill") setTab("Unfulfilled");
    else if (group === "Returns & Refunds") setTab("Returns");
    else if (group === "High-Value Orders") { const next = { ...defaultOrderFilters, minimum: "4000" }; setFilters(next); setApplied(next); setSort("highest"); }
    else { const list = group === "Delivery Exceptions" ? exceptions : payments; openInfo(group, list.map((o) => `${o.id}: ${group === "Delivery Exceptions" ? o.exception : o.payment} — ${money(o.total)}`).join("\n")); }
  }
  function picture(order: SellerOrder, size = 48) { return <Image src={storeProductImages[order.image]} alt={order.product} width={size} height={size} />; }
  function select(label: string, key: keyof OrderFilters, values: string[], labels?: string[]) { return <label className={styles.filterField}>{label}<select value={filters[key]} onChange={(event) => update(key, event.target.value)}>{values.map((value, i) => <option key={value} value={value}>{labels?.[i] || value}</option>)}</select></label>; }
  function sideCard(title: string, orders: SellerOrder[], kind: string) {
    return <section className={styles.sideCard}><header><h2>{title}</h2><button onClick={() => focusGroup(title)}>View All <ArrowRightIcon /></button></header>{orders.slice(0, 3).map((order) => <article key={order.id} className={styles.sideOrder}><button className={styles.sidePicture} onClick={() => showOrder(order)} aria-label={`Open ${order.id}`}>{picture(order)}</button><div><button className={styles.orderLink} onClick={() => showOrder(order)}>#{order.id}</button>{kind === "fulfill" ? <><p>{order.items} items · {money(order.total)}</p><p>{order.customer} <Flag code={order.country} /></p><div className={styles.sideButtons}><Badge>{order.payment === "Paid" ? "Payment Confirmed" : "Payment Pending"}</Badge><button className={order.payment === "Paid" ? styles.primary : styles.secondary} onClick={() => showOrder(order)}>{order.payment === "Paid" ? "Prepare Order" : "Review Payment"}</button></div></> : kind === "exception" ? <><p className={styles.warning}>{order.exception}</p><small>{order.delivery}</small></> : kind === "payment" ? <p className={styles.warning}>{order.payment === "Pending" ? "Payment pending" : order.payment === "Failed" ? "Payment failed" : "Partial payment"}<span>{money(order.total)}</span></p> : kind === "return" ? <><p className={styles.warning}>Return requested</p><small>{money(order.total)}</small></> : <p>{money(order.total)} <Badge>{order.stage}</Badge></p>}</div></article>)}</section>;
  }

  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="Gold diamond rings on natural stone" fill unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><Link href="/admin/dashboard">← &nbsp; Orders <span>•</span></Link><h1>Orders</h1><p>Manage and fulfill your customer orders. Keep track of payments,<br />shipments and delivery status.</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></div>;
  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard activeSection="Orders" messageCount={4} headerContent={header} onNavigate={(section) => openInfo(section, `${section} services are not connected yet.`)}>
    <div className={styles.page}>
      <nav className={styles.tabs} aria-label="Order status">{["All", ...orderStages].map((stage) => <button key={stage} aria-pressed={tab === stage} onClick={() => { setTab(stage); resetResults(); }}>{stage}<span>{stage === "All" ? sampleOrders.length : sampleOrders.filter((o) => o.stage === stage).length}</span></button>)}</nav>
      <div className={styles.columns}><div className={styles.mainColumn}>
        <section className={styles.filters} aria-label="Filter orders"><div className={styles.searchRow}><label className={styles.search}><SearchIcon /><input aria-label="Search orders" placeholder="Search by order number, customer, or product..." value={filters.query} onChange={(event) => { update("query", event.target.value); setApplied((current) => ({ ...current, query: event.target.value })); resetResults(); }} /></label><button className={styles.secondary} onClick={() => { setViewError(""); viewsDialog.current?.showModal(); }}>▧ &nbsp; Saved Views <ChevronDownIcon /></button></div><div className={styles.filterGrid}>
          {select("Payment Status", "payment", ["All", "Paid", "Pending", "Failed", "Partial", "Refunded"])}
          {select("Fulfillment Status", "fulfillment", ["All", "Pending", "Unfulfilled", "Processing", "Ready to Ship", "Shipped", "Delivered", "Returned", "Cancelled"])}
          {select("Delivery Status", "delivery", ["All", "In Transit", "Delivered", "—"])}
          {select("Date Range", "days", ["30", "7", "1", "All"], ["Last 30 days", "Last 7 days", "Last 24 hours", "All dates"])}
          {select("Location", "location", ["All locations", "Main Warehouse", "Istanbul Store"])}
          {select("Risk Level", "risk", ["All", "Low", "Medium", "High"])}
          <button className={styles.secondary} aria-expanded={more} aria-controls="order-more-filters" onClick={() => setMore(!more)}>☷ &nbsp; More Filters</button><div className={styles.filterActions}><button onClick={clear}>Clear All</button><button className={styles.primary} onClick={apply}>Apply Filters</button></div>
        </div>{more && <div className={styles.moreFilters} id="order-more-filters">{select("Country", "country", ["All", "DE", "IT", "FR", "TR", "GB", "US", "AE"])}<label className={styles.filterField}>Minimum total (€)<input inputMode="decimal" value={filters.minimum} onChange={(e) => update("minimum", e.target.value)} /></label><label className={styles.filterField}>Maximum total (€)<input inputMode="decimal" value={filters.maximum} onChange={(e) => update("maximum", e.target.value)} /></label></div>}</section>
        <p className={styles.sampleNote}>Sample orders · Date filters use the latest sample order date. Drafts stay in this browser session.</p>
        {feedback && <p role="status" className={styles.feedback}>{feedback}</p>}
        <section className={styles.orderPanel} aria-label="Orders list"><div className={styles.toolbar}><div><SelectPage checked={allVisible} mixed={someVisible && !allVisible} onChange={selectPage} /><span>{selected.length} selected</span><select aria-label="Bulk order actions" value="" onChange={(event) => { if (event.target.value === "export") exportOrders(selectedOrders); else if (event.target.value === "review") openInfo("Review selected orders", selectedOrders.length ? selectedOrders.map((o) => `${o.id} · ${o.payment} · ${o.fulfillment}`).join("\n") : "Select at least one order first."); }}><option value="">Bulk Actions</option><option value="export">Export selected</option><option value="review">Review selected</option></select></div><div><details className={styles.exportMenu}><summary>Export <ChevronDownIcon /></summary><div><button onClick={() => exportOrders(filtered)}>Filtered orders ({filtered.length})</button><button onClick={() => exportOrders(selectedOrders)}>Selected orders ({selected.length})</button><button onClick={() => exportOrders(sampleOrders)}>All orders ({sampleOrders.length})</button></div></details><select aria-label="Sort orders" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}><option value="newest">↕ Newest First</option><option value="oldest">Oldest First</option><option value="highest">Highest Total</option><option value="lowest">Lowest Total</option></select></div></div>
          <div className={styles.tableScroll}><table><thead><tr><th><SelectPage checked={allVisible} mixed={someVisible && !allVisible} onChange={selectPage} /></th>{["Order #", "Customer", "Products", "Date", "Total", "Payment", "Fulfillment", "Delivery", "Risk", "Actions"].map((title) => <th key={title}>{title}</th>)}</tr></thead><tbody>{visible.map((order) => <tr key={order.id}><td><input type="checkbox" aria-label={`Select ${order.id}`} checked={selected.includes(order.id)} onChange={() => setSelected(selected.includes(order.id) ? selected.filter((id) => id !== order.id) : [...selected, order.id])} /></td><td><button className={styles.orderLink} onClick={() => showOrder(order)}>#{order.id}</button><small>{order.items} {order.items === 1 ? "item" : "items"}</small></td><td>{order.customer}<span className={styles.flag}><Flag code={order.country} /></span></td><td><button className={styles.productPicture} aria-label={`View products for ${order.id}`} onClick={() => showOrder(order)}>{picture(order, 43)}</button></td><td><span>{date(order.date)}</span><small>{time(order.date)}</small></td><td>{money(order.total)}</td><td><Badge>{order.payment}</Badge></td><td><Badge>{order.fulfillment}</Badge></td><td>{order.delivery === "—" ? <small>—</small> : <Badge>{order.delivery}</Badge>}</td><td><Badge>{order.risk}</Badge></td><td><button className={styles.rowAction} aria-label={`Actions for ${order.id}`} onClick={() => showOrder(order)}>•••</button></td></tr>)}</tbody></table></div>
          <div className={styles.mobileOrders}>{visible.map((order) => <article key={order.id}><header><label><input type="checkbox" aria-label={`Select ${order.id}`} checked={selected.includes(order.id)} onChange={() => setSelected(selected.includes(order.id) ? selected.filter((id) => id !== order.id) : [...selected, order.id])} /><button className={styles.orderLink} onClick={() => showOrder(order)}>#{order.id}</button></label><Badge>{order.fulfillment}</Badge></header><div>{picture(order, 60)}<div><strong>{order.customer} <Flag code={order.country} /></strong><p>{order.product}</p><small>{date(order.date)} · {order.items} items</small></div><strong>{money(order.total)}</strong></div><footer><Badge>{order.payment}</Badge><Badge>{order.risk}</Badge><button onClick={() => showOrder(order)}>View Details <ArrowRightIcon /></button></footer></article>)}</div>
          {!visible.length && <div className={styles.empty}><BagIcon /><h2>No orders found</h2><p>Try another search or clear the filters.</p><button className={styles.secondary} onClick={clear}>Clear Filters</button></div>}
          <footer className={styles.pagination}><div><button disabled={currentPage === 1} aria-label="Previous page" onClick={() => setPage(currentPage - 1)}>‹</button>{Array.from({ length: pageCount }, (_, i) => i + 1).map((number) => <button key={number} aria-label={`Page ${number}`} aria-current={number === currentPage ? "page" : undefined} onClick={() => setPage(number)}>{number}</button>)}<button disabled={currentPage === pageCount} aria-label="Next page" onClick={() => setPage(currentPage + 1)}>›</button></div><p>Showing {filtered.length ? (currentPage - 1) * 10 + 1 : 0}–{Math.min(currentPage * 10, filtered.length)} of {filtered.length} orders</p></footer>
        </section>
        <section className={styles.activity}><header><h2>Recent Order Activity</h2><button onClick={() => openInfo("Recent Order Activity", "Sample activity\nNew order received — SDR-10472\nOrder shipped — SDR-10467\nPayment received — SDR-10469\nReturn requested — SDR-10464\nOrder delivered — SDR-10466")}>View All <ArrowRightIcon /></button></header><div>{[{ icon: <BagIcon />, title: "New order received", id: "SDR-10472", age: "2 hours ago" }, { icon: <TruckIcon />, title: "Order shipped", id: "SDR-10467", age: "4 hours ago" }, { icon: <CreditCardIcon />, title: "Payment received", id: "SDR-10469", age: "6 hours ago" }, { icon: <ReturnBoxIcon />, title: "Return requested", id: "SDR-10464", age: "12 hours ago" }, { icon: <BagIcon />, title: "Order delivered", id: "SDR-10466", age: "1 day ago" }].map((item) => <button key={item.title} onClick={() => { const order = sampleOrders.find((o) => o.id === item.id); if (order) showOrder(order); }}><span>{item.icon}</span><span>{item.title}<small>#{item.id}</small><small>{item.age}</small></span></button>)}</div></section>
      </div><aside className={styles.sideColumn}>{sideCard("Orders to Fulfill", fulfill, "fulfill")}{sideCard("Delivery Exceptions", exceptions, "exception")}{sideCard("Payment Issues", payments, "payment")}{sideCard("Returns & Refunds", returns, "return")}{sideCard("High-Value Orders", highValue, "high")}</aside></div>
    </div>
    <dialog ref={viewsDialog} className={`${common.dialog} ${styles.orderDialog}`} aria-labelledby="order-views-title"><header><h2 id="order-views-title">Saved Views</h2><button aria-label="Close saved views" onClick={() => viewsDialog.current?.close()}><CloseIcon /></button></header><p>Save the currently applied filters and status tab.</p>{workspace.views.length ? <ul className={styles.views}>{workspace.views.map((view) => <li key={view.id}><button onClick={() => applyView(view.id)}>{view.name}<small>{view.tab}</small></button><button aria-label={`Remove ${view.name}`} onClick={() => removeView(view.id)}><CloseIcon /></button></li>)}</ul> : <p className={styles.sampleNote}>No saved views yet.</p>}<form onSubmit={(e) => { e.preventDefault(); saveView(); }}><label>View Name<input maxLength={40} value={viewName} onChange={(e) => setViewName(e.target.value)} /></label>{viewError && <p role="alert">{viewError}</p>}<footer><button className={styles.primary}>Save Current View</button></footer></form></dialog>
    <dialog ref={dialog} className={`${common.dialog} ${styles.infoDialog}`} aria-labelledby="orders-info-title"><h2 id="orders-info-title">{info.title}</h2><p>{info.text}</p><button className={styles.primary} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
