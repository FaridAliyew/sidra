"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { BagIcon, ChevronDownIcon, CloseIcon, CreditCardIcon, GridIcon, HomeIcon, SearchIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { CATALOG_KEY, readCatalog } from "./seller-products-model";
import { PRODUCT_DRAFTS_KEY, parseProductDrafts } from "./seller-dashboard-model";
import { DRAFT_KEY, parseBusinessDraft } from "./business-information-model";
import { inventoryKey, parseInventory } from "./product-inventory-model";
import { loadProductMedia } from "./product-media-model";
import { adjustmentReasons, applyVariantStock, availableStock, buildStockRows, defaultStockFilters, filterStockRows, inventoryCSV, INVENTORY_DRAFT_PREFIX, INVENTORY_MANAGEMENT_KEY, parseManagementState, stockAdjustmentResult, stockStatus, stockTotals, type AdjustmentType, type StockAdjustment, type StockFilters, type StockRow } from "./inventory-management-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./InventoryManagement.module.css";

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-products-updated", "sidra-product-draft", "sidra-product-inventory-updated", "sidra-inventory-updated"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}

function snapshot() {
  try {
    const drafts: Record<string, string> = {};
    const keys = Array.from({ length: sessionStorage.length }, (_, index) => sessionStorage.key(index)).filter((key): key is string => Boolean(key?.startsWith(INVENTORY_DRAFT_PREFIX))).sort();
    keys.forEach((key) => { drafts[key.slice(INVENTORY_DRAFT_PREFIX.length)] = sessionStorage.getItem(key) || ""; });
    return JSON.stringify({ catalog: sessionStorage.getItem(CATALOG_KEY) || "", legacy: sessionStorage.getItem(PRODUCT_DRAFTS_KEY) || "", management: sessionStorage.getItem(INVENTORY_MANAGEMENT_KEY) || "", business: localStorage.getItem(DRAFT_KEY) || "", drafts });
  } catch { return ""; }
}

function dataset(raw: string) {
  let saved = { catalog: "", legacy: "", management: "", business: "", drafts: {} as Record<string, string> };
  try { if (raw) saved = JSON.parse(raw); } catch { /* Use sample catalogue stock. */ }
  const catalog = readCatalog(saved.catalog, parseProductDrafts(saved.legacy));
  const state = parseManagementState(saved.management);
  return { catalog, drafts: saved.drafts, state, business: parseBusinessDraft(saved.business), rows: buildStockRows(catalog.products, saved.drafts, state.catalogAllocations) };
}

function commitBrowserWrites(writes: { key: string; value: string }[]) {
  const previous = writes.map((write) => ({ key: write.key, value: sessionStorage.getItem(write.key) }));
  try { writes.forEach((write) => sessionStorage.setItem(write.key, write.value)); }
  catch (error) {
    for (const item of previous.reverse()) { try { if (item.value === null) sessionStorage.removeItem(item.key); else sessionStorage.setItem(item.key, item.value); } catch { /* Keep the adjustment form available for retry. */ } }
    throw error;
  }
}

function StockIcon({ kind }: { kind: "stock" | "available" | "reserved" | "low" | "filter" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{kind === "stock" || kind === "available" ? <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5M12 12v10M8 4l9 5" />{kind === "available" && <path d="m9 15 2 2 4-4" />}</> : kind === "reserved" ? <><rect x="5" y="10" width="14" height="12" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v3" /></> : kind === "filter" ? <><path d="M3 5h18M6 12h12m-9 7h6" /></> : <><path d="m12 2 10 19H2L12 2ZM12 8v6m0 3v.1" /></>}</svg>;
}

function SelectVisible({ checked, mixed, onChange }: { checked: boolean; mixed: boolean; onChange: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <input ref={ref} type="checkbox" aria-label="Select all visible stock rows" checked={checked} onChange={onChange} />;
}

export function InventoryManagement() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const initial = useMemo(() => dataset(raw), [raw]);
  const rows = initial.rows;
  const [filters, setFilters] = useState<StockFilters>({ ...defaultStockFilters });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [adjustKey, setAdjustKey] = useState("");
  const [baseline, setBaseline] = useState("");
  const [type, setType] = useState<AdjustmentType>("add");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState(adjustmentReasons[0]);
  const [note, setNote] = useState("");
  const [adjustError, setAdjustError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [historyKey, setHistoryKey] = useState("");
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const dialog = useRef<HTMLDialogElement>(null);
  const adjustDialog = useRef<HTMLDialogElement>(null);
  const historyDialog = useRef<HTMLDialogElement>(null);
  const totals = stockTotals(rows);
  const filtered = filterStockRows(rows, filters);
  const pageCount = Math.max(1, Math.ceil(filtered.length / 6));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * 6, currentPage * 6);
  const selectedRows = rows.filter((row) => selected.includes(row.key));
  const allVisible = visible.length > 0 && visible.every((row) => selected.includes(row.key));
  const someVisible = visible.some((row) => selected.includes(row.key));
  const locations = [...new Set(rows.map((row) => row.location))].sort();
  const categories = [...new Set(rows.map((row) => row.category))].sort();
  const alerts = rows.filter((row) => row.tracking && availableStock(row) <= row.threshold);
  const target = rows.find((row) => row.key === adjustKey);
  const result = target ? stockAdjustmentResult(target, type, quantity) : null;
  const history = historyKey ? initial.state.history.filter((entry) => entry.rowKey === historyKey) : initial.state.history;
  const photoRows = JSON.stringify(visible.filter((row) => row.source === "variant" || !row.image).map((row) => [row.productId, row.imageId]));
  const fingerprint = (row: StockRow) => JSON.stringify([row.key, row.onHand, row.reserved, row.incoming]);
  const dateLabel = (at: string) => new Date(at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const startPage = Math.max(1, Math.min(currentPage - 3, pageCount - 6));
  const pages = Array.from({ length: Math.min(pageCount, 7) }, (_, index) => startPage + index);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    const requested: string[][] = JSON.parse(photoRows);
    const ids = [...new Set(requested.map(([id]) => id))];
    Promise.allSettled(ids.map(async (id) => {
      const assets = await loadProductMedia(id);
      return { id, assets: assets.filter((asset) => asset.kind === "image") };
    })).then((results) => {
      if (cancelled) return;
      const map: Record<string, string> = {};
      results.forEach((item) => {
        if (item.status !== "fulfilled") return;
        const { id, assets } = item.value;
        assets.forEach((asset, index) => {
          if (index !== 0 && !requested.some(([owner, imageId]) => owner === id && imageId === asset.id)) return;
          const url = URL.createObjectURL(asset.blob); urls.push(url); map[`${id}|${asset.id}`] = url;
          if (index === 0) map[`${id}|featured`] = url;
        });
      });
      setPhotos(map);
    });
    return () => { cancelled = true; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [photoRows]);

  function updateFilters(next: Partial<StockFilters>) { setFilters((current) => ({ ...current, ...next })); setPage(1); setSelected([]); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function picture(row: StockRow, size = 48) {
    const photo = photos[`${row.productId}|${row.imageId}`] || photos[`${row.productId}|featured`];
    return photo || row.image ? <Image src={photo || storeProductImages[row.image as keyof typeof storeProductImages]} alt={row.name} width={size} height={size} unoptimized={Boolean(photo)} /> : <span className={styles.noImage} aria-label="No product image"><GridIcon /></span>;
  }
  function selectVisible() { setSelected(allVisible ? selected.filter((key) => !visible.some((row) => row.key === key)) : [...new Set([...selected, ...visible.map((row) => row.key)])]); }
  function openAdjustment(row?: StockRow) {
    const next = row || selectedRows[0] || visible[0];
    if (!next) { setFeedback("No stock rows are available to adjust."); return; }
    setAdjustKey(next.key); setBaseline(fingerprint(next)); setType("add"); setQuantity(""); setReason(adjustmentReasons[0]); setNote(""); setAdjustError(""); setConflict(false);
    adjustDialog.current?.showModal();
  }
  function chooseTarget(key: string) { const row = rows.find((item) => item.key === key); if (!row) return; setAdjustKey(key); setBaseline(fingerprint(row)); setAdjustError(""); setConflict(false); }
  function saveAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const fresh = dataset(snapshot());
      const current = fresh.rows.find((row) => row.key === adjustKey);
      if (!current) { setAdjustError("This stock row no longer exists. Close this form and choose another row."); return; }
      if (fingerprint(current) !== baseline) { setConflict(true); setAdjustError("The stock changed while this form was open. Reload the current stock before applying the adjustment."); return; }
      const calculated = stockAdjustmentResult(current, type, quantity);
      if (calculated.error) { setAdjustError(calculated.error); return; }
      if (!adjustmentReasons.includes(reason) || note.length > 200) { setAdjustError("Choose a reason and keep the note within 200 characters."); return; }
      const writes: { key: string; value: string }[] = [];
      if (current.source === "variant") {
        const inventory = parseInventory(fresh.drafts[current.productId] || "", current.productId);
        const saved = applyVariantStock(inventory, current, calculated.onHand);
        writes.push({ key: inventoryKey(current.productId), value: JSON.stringify(saved) });
      } else {
        const catalog = { ...fresh.catalog, products: fresh.catalog.products.map((product) => product.id === current.productId ? { ...product, stock: calculated.onHand } : product) };
        writes.push({ key: CATALOG_KEY, value: JSON.stringify(catalog) });
      }
      const adjustment: StockAdjustment = { id: crypto.randomUUID(), at: new Date().toISOString(), rowKey: current.key, productId: current.productId, name: current.name, sku: current.sku, variant: current.variant, location: current.location, type, reason, note: note.trim(), before: current.onHand, after: calculated.onHand, delta: calculated.delta, by: "You (local)" };
      const catalogAllocations = current.source === "catalog" ? { ...fresh.state.catalogAllocations, [current.key]: { reserved: current.reserved, incoming: current.incoming } } : fresh.state.catalogAllocations;
      writes.push({ key: INVENTORY_MANAGEMENT_KEY, value: JSON.stringify({ history: [adjustment, ...fresh.state.history].slice(0, 100), catalogAllocations }) });
      commitBrowserWrites(writes);
      ["sidra-inventory-updated", "sidra-product-inventory-updated", "sidra-products-updated"].forEach((name) => window.dispatchEvent(new Event(name)));
      setFeedback(`${current.name}: stock ${calculated.delta > 0 ? "increased" : "decreased"} by ${Math.abs(calculated.delta)}. Adjustment saved in this browser session.`);
      adjustDialog.current?.close();
    } catch (error) { setAdjustError(error instanceof Error && error.message.includes("stock") ? error.message : "The adjustment could not be saved. Allow browser storage and try again."); }
  }
  function exportStock(scope: "filtered" | "all" | "selected") {
    const exported = scope === "all" ? rows : scope === "selected" ? selectedRows : filtered;
    if (!exported.length) { setFeedback("There are no stock rows to export."); return; }
    const blob = new Blob(["\ufeff", inventoryCSV(exported)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `sidra-inventory-${scope}.csv`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback(`${exported.length} stock rows exported.`);
  }
  function showHistory(rowKey = "") { setHistoryKey(rowKey); historyDialog.current?.showModal(); }
  function rowActions(row: StockRow) { return <details className={styles.rowMenu}><summary aria-label={`Actions for ${row.sku}, ${row.location}`}>···</summary><div><Link href={`/admin/products/${encodeURIComponent(row.productId)}/edit`}>View Product</Link><button type="button" onClick={() => showHistory(row.key)}>Adjustment History</button></div></details>; }
  function showAlerts() { updateFilters({ ...defaultStockFilters, lowOnly: true }); document.getElementById("inventory-stock-list")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
  const header = <section className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="Gold diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><h1>Inventory Management</h1><p>Track stock by SKU, variant and location.</p><p className={base.signature}>Timeless<br />Elegance<br />Always in Stock</p></section>;
  const stats = [{ title: "Total On Hand", value: totals.onHand, kind: "stock" as const, subtitle: "physical units", action: () => updateFilters({ ...defaultStockFilters }) }, { title: "Available", value: totals.available, kind: "available" as const, subtitle: "sellable units", action: () => updateFilters({ ...defaultStockFilters, status: "available" }) }, { title: "Reserved / Committed", value: totals.reserved, kind: "reserved" as const, subtitle: "allocated units", action: () => updateFilters({ ...defaultStockFilters, status: "reserved" }) }, { title: "Low Stock", value: totals.low, kind: "low" as const, subtitle: "stock rows", action: showAlerts }];

  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.business.tradeName || "Your Business"} review dashboard activeSection="Inventory" promotionTitle={<>Grow<br />Your Business</>} promotionDescription="Premium tools for jewellery sellers on SIDRA." headerContent={header} onNavigate={(title) => openInfo(title, "This seller section is being prepared page by page. Stock adjustments on this page are saved in your browser.")}>
    <div className={styles.page}><div className={styles.stats}>{stats.map((stat) => <button type="button" key={stat.title} onClick={stat.action}><span className={styles.statIcon} data-kind={stat.kind}><StockIcon kind={stat.kind} /></span><span><span>{stat.title}</span><strong>{stat.value.toLocaleString("en-GB")}</strong><small>{stat.subtitle}</small></span><span className={styles.statArrow}>›</span></button>)}</div><p className={styles.sourceNote}>Sample catalogue and saved variant stock · adjustments are local to this browser; order reservations are not connected to a live service.</p>
      <section className={styles.stockPanel} id="inventory-stock-list"><div className={styles.toolbar}><div className={styles.search}><SearchIcon /><input aria-label="Search inventory" value={filters.query} placeholder="Search by product name, SKU or variant..." onChange={(event) => updateFilters({ query: event.target.value })} /></div><button type="button" className={styles.filterToggle} aria-label="Show inventory filters" aria-expanded={filtersOpen} aria-controls="inventory-filters" onClick={() => setFiltersOpen(!filtersOpen)}><StockIcon kind="filter" /></button><div id="inventory-filters" className={styles.filters} data-open={filtersOpen}><select aria-label="Filter by location" value={filters.location} onChange={(event) => updateFilters({ location: event.target.value })}><option value="all">All Locations</option>{locations.map((location) => <option key={location}>{location}</option>)}</select><select aria-label="Filter by stock status" value={filters.status} onChange={(event) => updateFilters({ status: event.target.value })}><option value="all">All Status</option><option value="available">Available (&gt;0)</option><option value="in">In Stock</option><option value="low">Low Stock</option><option value="out">Out of Stock</option><option value="reserved">Reserved</option><option value="incoming">Incoming</option><option value="untracked">Not tracked</option></select><select aria-label="Filter by category" value={filters.category} onChange={(event) => updateFilters({ category: event.target.value })}><option value="all">All Categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><label><input type="checkbox" checked={filters.lowOnly} onChange={(event) => updateFilters({ lowOnly: event.target.checked })} />Low stock only</label></div><div className={styles.tools}>{selectedRows.length > 0 && <span>{selectedRows.length} selected<button type="button" onClick={() => setSelected([])}>Clear</button></span>}<button type="button" className={common.continueButton} disabled={!rows.length || selectedRows.length > 1} title={selectedRows.length > 1 ? "Select one row to adjust stock" : "Adjust stock"} onClick={() => openAdjustment()}>＋ Adjust Stock</button><details className={styles.exportMenu}><summary>Export<ChevronDownIcon /></summary><div><button type="button" onClick={() => exportStock("filtered")}>Export filtered rows</button><button type="button" onClick={() => exportStock("all")}>Export all inventory</button><button type="button" disabled={!selectedRows.length} onClick={() => exportStock("selected")}>Export selected rows</button></div></details></div></div>
        <div className={styles.tableScroll}><table className={styles.stockTable}><thead><tr><th><SelectVisible checked={allVisible} mixed={someVisible && !allVisible} onChange={selectVisible} /></th>{["Product", "SKU", "Variant", "Location", "On Hand", "Reserved", "Available", "Incoming", "Status", "Actions"].map((title) => <th key={title}>{title}</th>)}</tr></thead><tbody>{visible.map((row) => <tr key={row.key} data-selected={selected.includes(row.key)}><td><input type="checkbox" aria-label={`Select ${row.sku}, ${row.location}`} checked={selected.includes(row.key)} onChange={(event) => setSelected(event.target.checked ? [...selected, row.key] : selected.filter((key) => key !== row.key))} /></td><td><Link href={`/admin/products/${encodeURIComponent(row.productId)}/edit`} className={styles.productCell}>{picture(row)}<span><strong>{row.name}</strong><small>{row.description}</small></span></Link></td><td>{row.sku}</td><td>{row.variant}</td><td>{row.location}</td><td data-alert={row.tracking && availableStock(row) <= row.threshold}>{row.onHand}</td><td>{row.reserved}</td><td data-alert={row.tracking && availableStock(row) <= row.threshold}>{availableStock(row)}</td><td>{row.incoming}</td><td><span className={styles.statusBadge} data-status={stockStatus(row)}>{stockStatus(row)}</span></td><td><div className={styles.rowButtons}><button type="button" className={common.outlineButton} disabled={!row.tracking} onClick={() => openAdjustment(row)}>Adjust</button>{rowActions(row)}</div></td></tr>)}</tbody></table></div>
        <div className={styles.stockCards}>{visible.map((row) => <article key={row.key} className={styles.stockCard}><header><Link href={`/admin/products/${encodeURIComponent(row.productId)}/edit`}>{picture(row, 64)}</Link><div><Link href={`/admin/products/${encodeURIComponent(row.productId)}/edit`}><h2>{row.name}</h2></Link><p>{row.sku} · {row.variant}</p><small>{row.location}</small><span className={styles.statusBadge} data-status={stockStatus(row)}>{stockStatus(row)}</span></div>{rowActions(row)}</header><dl>{[["On Hand", row.onHand], ["Reserved", row.reserved], ["Available", availableStock(row)], ["Incoming", row.incoming]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd data-alert={(label === "On Hand" || label === "Available") && row.tracking && availableStock(row) <= row.threshold}>{value}</dd></div>)}</dl><button type="button" className={common.outlineButton} disabled={!row.tracking} onClick={() => openAdjustment(row)}>Adjust Stock</button></article>)}</div>
        {!visible.length && <div className={styles.empty}><h2>No stock rows match these filters</h2><button type="button" onClick={() => updateFilters({ ...defaultStockFilters })}>Clear Filters</button></div>}<footer className={styles.pagination}><p>{filtered.length ? `Showing ${(currentPage - 1) * 6 + 1}–${Math.min(currentPage * 6, filtered.length)} of ${filtered.length} stock rows` : "0 stock rows"}</p><nav aria-label="Inventory pagination"><button type="button" aria-label="Previous stock page" disabled={currentPage <= 1} onClick={() => { setPage(currentPage - 1); setSelected([]); }}>‹</button>{pages.map((number) => <button key={number} type="button" aria-current={number === currentPage ? "page" : undefined} onClick={() => { setPage(number); setSelected([]); }}>{number}</button>)}<button type="button" aria-label="Next stock page" disabled={currentPage >= pageCount} onClick={() => { setPage(currentPage + 1); setSelected([]); }}>›</button></nav></footer></section>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}<div className={styles.bottomPanels}><section className={styles.panel}><header><h2><StockIcon kind="low" />Inventory Alerts <span>{alerts.length}</span></h2><button type="button" onClick={showAlerts}>View All →</button></header><div className={styles.miniTableScroll}><table><thead><tr><th>Product</th><th>SKU</th><th>Available</th><th>Threshold</th></tr></thead><tbody>{alerts.slice(0, 4).map((row) => <tr key={row.key}><td><button type="button" className={styles.alertProduct} onClick={() => openAdjustment(row)}>{picture(row, 32)}<span>{row.name}<small>{row.variant}</small></span></button></td><td>{row.sku}</td><td className={styles.alertNumber}>{availableStock(row)}</td><td className={styles.alertNumber}>≤ {row.threshold}</td></tr>)}{!alerts.length && <tr><td colSpan={4}>No low-stock or out-of-stock alerts.</td></tr>}</tbody></table></div></section><section className={styles.panel}><header><h2><BagIcon />Recent Adjustments</h2><button type="button" onClick={() => showHistory()}>View All →</button></header><div className={styles.miniTableScroll}><table><thead><tr>{["Date", "Product / SKU", "Reason", "Qty", "By", "Balance"].map((title) => <th key={title}>{title}</th>)}</tr></thead><tbody>{initial.state.history.slice(0, 4).map((entry) => <tr key={entry.id}><td>{dateLabel(entry.at)}</td><td>{entry.name}<small>{entry.sku}</small></td><td>{entry.reason}</td><td data-positive={entry.delta > 0}>{entry.delta > 0 ? "+" : ""}{entry.delta}</td><td>{entry.by}</td><td>{entry.after}</td></tr>)}{!initial.state.history.length && <tr><td colSpan={6}>Your stock adjustments will appear here after you save one.</td></tr>}</tbody></table></div></section></div><div className={styles.logic}><span>ⓘ</span><div><h2>Inventory Logic</h2><p><strong>On Hand</strong> = physical stock. <strong>Available</strong> = On Hand − Reserved. <strong>Reserved</strong> = allocated units. <strong>Incoming</strong> = stock in transit, not sellable until received.</p></div></div>
    </div><nav className={styles.mobileNav} aria-label="Seller mobile navigation"><Link href="/admin/dashboard"><HomeIcon />Home</Link><Link href="/admin/products"><BagIcon />Products</Link><Link href="/admin/inventory" aria-current="page"><GridIcon />Inventory</Link><button type="button" onClick={() => openInfo("Payouts", "The payouts section is being prepared. Stock adjustments do not change payout information.")}><CreditCardIcon />Payouts</button><button type="button" onClick={() => openInfo("More", "Use the menu at the top of the page to navigate to the other Seller Center sections.")}><span>···</span>More</button></nav>
    <dialog ref={adjustDialog} className={styles.adjustDialog} aria-labelledby="adjust-stock-title"><form onSubmit={saveAdjustment}><header className={styles.dialogHeader}><h2 id="adjust-stock-title">Adjust Stock</h2><button type="button" aria-label="Close stock adjustment" onClick={() => adjustDialog.current?.close()}><CloseIcon /></button></header>{target && <><div className={styles.adjustProduct}>{picture(target, 64)}<div><h3>{target.name}</h3><p>SKU: {target.sku}</p><p>Variant: {target.variant}</p><p>Location: {target.location}</p></div></div><label className={styles.field}>Stock row<select value={adjustKey} onChange={(event) => chooseTarget(event.target.value)}>{[...rows.slice(0, 500), ...(rows.findIndex((row) => row.key === adjustKey) >= 500 ? [target] : [])].map((row) => <option key={row.key} value={row.key}>{row.name} · {row.sku} · {row.variant} · {row.location}</option>)}</select></label><h3 className={styles.smallHeading}>Current Stock</h3><dl className={styles.currentStock}>{[["On Hand", target.onHand], ["Reserved", target.reserved], ["Available", availableStock(target)], ["Incoming", target.incoming]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><fieldset className={styles.adjustTypes}><legend>Adjustment Type</legend>{(["add", "remove", "set"] as const).map((value) => <label key={value} data-selected={type === value}><input type="radio" name="inventory-adjustment-type" value={value} checked={type === value} onChange={() => { setType(value); setAdjustError(""); }} /><span>{value === "add" ? "⊕" : value === "remove" ? "⊖" : "="}</span>{value === "add" ? "Add" : value === "remove" ? "Remove" : "Set"}</label>)}</fieldset><div className={styles.formPair}><label className={styles.field}>Quantity <b>*</b><input type="number" required min={type === "set" ? "0" : "1"} max="1000000" step="1" value={quantity} onChange={(event) => { setQuantity(event.target.value); setAdjustError(""); }} /></label><label className={styles.field}>Reason <b>*</b><select required value={reason} onChange={(event) => setReason(event.target.value)}>{adjustmentReasons.map((value) => <option key={value}>{value}</option>)}</select></label></div><label className={styles.field}>Note (Optional)<textarea maxLength={200} rows={3} value={note} placeholder="Add a note for this adjustment..." onChange={(event) => setNote(event.target.value)} /><small>{note.length}/200</small></label>{result && !result.error && <p className={styles.adjustPreview}>After adjustment: <strong>{result.onHand}</strong> on hand · <strong>{result.onHand - target.reserved}</strong> available.</p>}{adjustError && <p className={styles.error} role="alert">{adjustError}</p>}{conflict && <button type="button" className={common.outlineButton} onClick={() => { setBaseline(fingerprint(target)); setConflict(false); setAdjustError(""); }}>Reload Current Stock</button>}<footer className={styles.dialogActions}><button type="button" className={common.outlineButton} onClick={() => adjustDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Save Adjustment</button></footer></>}</form></dialog>
    <dialog ref={historyDialog} className={`${common.dialog} ${styles.historyDialog}`} aria-labelledby="inventory-history-title"><header className={styles.dialogHeader}><h2 id="inventory-history-title">{historyKey ? "Stock Row Adjustment History" : "All Stock Adjustments"}</h2><button type="button" aria-label="Close adjustment history" onClick={() => historyDialog.current?.close()}><CloseIcon /></button></header><p className={styles.sourceNote}>Local browser adjustments only.</p><ol>{history.map((entry) => <li key={entry.id}><header><strong>{entry.name} · {entry.sku}</strong><time dateTime={entry.at}>{dateLabel(entry.at)}</time></header><p>{entry.variant} · {entry.location}</p><p>{entry.reason} · {entry.delta > 0 ? "+" : ""}{entry.delta} units · {entry.before} → {entry.after} on hand</p>{entry.note && <p>{entry.note}</p>}<small>{entry.by}</small></li>)}</ol>{!history.length && <p>No adjustments have been saved for this selection.</p>}</dialog>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="inventory-info-title"><h2 id="inventory-info-title">{info.title}</h2><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
