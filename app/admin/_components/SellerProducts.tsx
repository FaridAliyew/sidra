"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, BagIcon, ChevronRightIcon, CloseIcon, CreditCardIcon, GridIcon, SearchIcon, ShieldCheckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { storeProductImages } from "./store-product-images";
import { parseProductDrafts, PRODUCT_DRAFTS_KEY } from "./seller-dashboard-model";
import { CATALOG_KEY, categories, changeProductStatus, collections, exportProductCSV, filterProducts, parseProductCSV, productCounts, productFieldIssues, productIssues, readCatalog, type ProductCatalog, type ProductFilters, type ProductStatus, type SellerProduct } from "./seller-products-model";
import common from "./IdentityVerification.module.css";
import styles from "./SellerProducts.module.css";

type Modal = "edit" | "delete" | "collection" | "collections" | "import" | "bulk" | "health" | "activity" | "settings" | "info";
const defaultFilters: ProductFilters = { query: "", tab: "all", status: "all", category: "all", collection: "all", stock: "all", sort: "newest" };
const tabs = [{ id: "all", title: "All Products" }, { id: "active", title: "Active" }, { id: "draft", title: "Drafts" }, { id: "attention", title: "Needs Attention" }, { id: "archived", title: "Archived" }] as const;
const statusNames: Record<ProductStatus, string> = { active: "Active", draft: "Draft", attention: "Needs Attention", archived: "Archived" };
const money = (value: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(value);
const initialActivity = [
  { title: "Product updated", product: "Diamond Solitaire Ring (RG-001)", when: "2 hours ago", by: "By you" },
  { title: "New product added", product: "Pearl Drop Earrings (ER-028)", when: "5 hours ago", by: "By you" },
  { title: "Stock updated", product: "Tennis Bracelet (TB-001)", when: "1 day ago", by: "By system" },
  { title: "Product published", product: "Stacking Ring (RG-032)", when: "1 day ago", by: "By you" },
  { title: "Product archived", product: "Vintage Ring (RG-008)", when: "2 days ago", by: "By you" },
];

function subscribe(callback: () => void) {
  for (const event of ["storage", "sidra-products-updated", "sidra-product-draft"]) window.addEventListener(event, callback);
  return () => { for (const event of ["storage", "sidra-products-updated", "sidra-product-draft"]) window.removeEventListener(event, callback); };
}

function snapshot() {
  try { return JSON.stringify({ catalog: sessionStorage.getItem(CATALOG_KEY) || "", drafts: sessionStorage.getItem(PRODUCT_DRAFTS_KEY) || "" }); } catch { return ""; }
}

function SelectAll({ checked, mixed, onChange }: { checked: boolean; mixed: boolean; onChange: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (input.current) input.current.indeterminate = mixed; }, [mixed]);
  return <input ref={input} type="checkbox" aria-label="Select all products on this page" checked={checked} onChange={onChange} />;
}

function ProductPicture({ product }: { product: SellerProduct }) {
  return product.image ? <Image src={storeProductImages[product.image]} alt={product.name} width={60} height={60} /> : <span className={styles.noImage} aria-label="No product image"><GridIcon /></span>;
}

export function SellerProducts() {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const catalog = useMemo(() => { try { const saved = JSON.parse(raw); return readCatalog(saved.catalog, parseProductDrafts(saved.drafts)); } catch { return readCatalog(""); } }, [raw]);
  const products = catalog.products;
  const counts = productCounts(products);
  const [filters, setFilters] = useState<ProductFilters>({ ...defaultFilters });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [mode, setMode] = useState<Modal>("info");
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<SellerProduct | null>(null);
  const [collectionName, setCollectionName] = useState("Bridal");
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkStock, setBulkStock] = useState("");
  const [csvProducts, setCsvProducts] = useState<SellerProduct[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [readingCSV, setReadingCSV] = useState(false);
  const csvRequest = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const filtered = filterProducts(products, filters);
  const pageCount = Math.max(1, Math.ceil(filtered.length / 8));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * 8, currentPage * 8);
  const selectedProducts = products.filter((product) => selected.includes(product.id));
  const allVisible = visible.length > 0 && visible.every((product) => selected.includes(product.id));
  const someVisible = visible.some((product) => selected.includes(product.id));
  const allCollections = [...new Set([...collections, ...products.map((product) => product.collection).filter(Boolean)])];
  const issues = [
    { title: "products out of stock", count: products.filter((p) => p.stock === 0).length, filter: "stock" },
    { title: "products missing images", count: products.filter((p) => !p.image).length, filter: "image" },
    { title: "product missing size/variant", count: products.filter((p) => p.missingVariant).length, filter: "variant" },
    { title: "products missing tags", count: products.filter((p) => !p.tags.trim()).length, filter: "tags" },
  ];
  const lowStock = products.filter((p) => p.stock <= 5 && !["draft", "archived"].includes(p.status)).slice(0, 3);
  const activities = [...catalog.activity, ...initialActivity].slice(0, 30);
  const health = counts.all ? Math.round(counts.active / counts.all * 100) : 0;
  const activeArc = counts.all ? counts.active / counts.all * 360 : 0;
  const draftArc = activeArc + (counts.all ? counts.draft / counts.all * 360 : 0);
  const attentionArc = draftArc + (counts.all ? counts.attention / counts.all * 360 : 0);

  function updateFilters(next: Partial<ProductFilters>) { setFilters((current) => ({ ...current, ...next })); setPage(1); setSelected([]); }
  function open(next: Modal, heading: string) { setMode(next); setTitle(heading); setFeedback(""); dialog.current?.showModal(); }
  function selectPage() { setSelected((current) => allVisible ? current.filter((id) => !visible.some((p) => p.id === id)) : [...new Set([...current, ...visible.map((p) => p.id)])]); }

  function saveCatalog(next: SellerProduct[], action: string, excluded = catalog.excludedSkus): boolean {
    if (next.length > 1000) { setFeedback("Keep up to 1000 products in this browser catalogue."); return false; }
    const data: ProductCatalog = { products: next.map((product) => product.status === "active" ? changeProductStatus(product, "active") : product), excludedSkus: excluded, activity: [{ title: action, product: editing && action === "Product updated" ? `${editing.name} (${editing.sku})` : `${next.length} products in catalogue`, when: "Just now", by: "By you" }, ...catalog.activity].slice(0, 30) };
    try { sessionStorage.setItem(CATALOG_KEY, JSON.stringify(data)); window.dispatchEvent(new Event("sidra-products-updated")); setFeedback("Sample catalogue updated in this browser session."); return true; } catch { setFeedback("The catalogue could not be saved. Please allow browser storage and try again."); return false; }
  }

  function edit(product?: SellerProduct) {
    if (!product) { router.push("/admin/products/new"); return; }
    setEditing(product ? { ...product } : { id: crypto.randomUUID(), name: "", sku: "", category: "Rings", price: 0, stock: 0, collection: "", status: "draft", description: "", tags: "", image: "", missingVariant: false, created: Date.now() });
    open("edit", product ? "Edit Product" : "Add Product");
  }

  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editing) return;
    let product = { ...editing, name: editing.name.trim(), sku: editing.sku.trim() };
    const errors = productFieldIssues(product, products);
    if (errors.length) { setFeedback(errors.join(" ")); return; }
    if (product.status === "active") product = changeProductStatus(product, "active");
    else if (product.status === "attention" && !productIssues(product).length) product.status = "draft";
    const exists = products.some((p) => p.id === product.id);
    if (saveCatalog(exists ? products.map((p) => p.id === product.id ? product : p) : [product, ...products], exists ? "Product updated" : "New product added")) dialog.current?.close();
  }

  function bulkStatus(status: "active" | "draft" | "archived") {
    if (!selectedProducts.length) return;
    saveCatalog(products.map((p) => selected.includes(p.id) ? changeProductStatus(p, status) : p), status === "active" ? "Products published" : status === "draft" ? "Products unpublished" : "Products archived");
  }

  async function readCSV(file?: File) {
    if (!file) return;
    const request = ++csvRequest.current;
    setCsvProducts([]); setCsvErrors([]); setFeedback(""); setReadingCSV(false);
    if (!/\.csv$/i.test(file.name) || file.size > 1024 * 1024 || !file.size) { setCsvErrors(["Choose a non-empty CSV file up to 1 MB."]); return; }
    setReadingCSV(true);
    try {
      const parsed = parseProductCSV(await file.text());
      if (request !== csvRequest.current) return;
      if (parsed.error) { setCsvErrors([parsed.error]); return; }
      const next: SellerProduct[] = []; const errors: string[] = [];
      parsed.rows.forEach((row, index) => {
        const product: SellerProduct = { id: crypto.randomUUID(), name: row.name, sku: row.sku, category: row.category, price: Number(row.price), stock: Number(row.stock), collection: row.collection || "", description: row.description || "", tags: row.tags || "", image: "", missingVariant: false, status: "draft", created: Date.now() - index };
        const issues = productFieldIssues(product, [...products, ...next]);
        if (!/^\d+$/.test(row.stock)) issues.push("Stock must be a whole quantity.");
        if (issues.length) errors.push(`Row ${index + 2}: ${issues.join(" ")}`); else next.push(product);
      });
      setCsvProducts(next); setCsvErrors(errors);
    } catch { if (request === csvRequest.current) setCsvErrors(["This CSV could not be read. Please try another file."]); } finally { if (request === csvRequest.current) setReadingCSV(false); }
  }

  function downloadCSV() {
    const csv = exportProductCSV(selectedProducts.length ? selectedProducts : filtered);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "sidra-products.csv"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function navigate(section: string) {
    if (section === "Collections") { open("collections", "Manage Collections"); return; }
    if (section === "Inventory") { updateFilters({ stock: "low", tab: "all", status: "all" }); return; }
    open("info", section);
  }

  const header = <section className={styles.hero}><Image src={hero} alt="Gold rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><span>SELLER CENTER</span><h1>Products</h1><p>Create, manage and grow your product catalog.</p><small>Sample catalogue · changes saved in this browser</small><p className={styles.signature}>More<br />Beautiful<br />Stories<br />Together</p><button type="button" onClick={() => edit()}>＋ Add Product</button></section>;
  const footer = <footer className={styles.footer}><Link href="/">SIDRA<span>JEWELLERY LIVES FURTHER</span></Link><nav aria-label="Product footer">{["Help", "Terms", "Privacy", "Contact"].map((heading) => <button type="button" key={heading} onClick={() => open("info", heading)}>{heading}</button>)}</nav></footer>;
  const pageButtons = [...new Set([1, ...(currentPage < 5 ? [2, 3, 4, 5] : [currentPage - 1, currentPage, currentPage + 1]), pageCount])].filter((value) => value > 0 && value <= pageCount).sort((a, b) => a - b);

  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard activeSection="Products" messageCount={4} onNavigate={navigate} headerContent={header} footerContent={footer}>
    <div className={styles.stats}>{tabs.map((tab, index) => <button type="button" key={tab.id} onClick={() => updateFilters({ tab: tab.id, status: "all" })}><span className={styles.statIcon} data-kind={tab.id}>{index === 0 ? <GridIcon /> : index === 1 ? "●" : index === 2 ? <BagIcon /> : index === 3 ? "⚠" : <CreditCardIcon />}</span><span><strong>{counts[tab.id]}</strong><span>{index === 0 ? "Total Products" : tab.title}</span><small>{index === 0 ? "↑ 12%" : index === 1 ? "↑ 8%" : index === 3 ? "↑ 50%" : "— 0%"}</small>{index === 0 && <small className={styles.comparison}>vs last 30 days</small>}</span></button>)}</div>
    <div className={styles.columns}><div className={styles.mainColumn}>
      <section className={styles.catalog} aria-label="Product catalogue"><div className={styles.tabs} role="group" aria-label="Filter products by status">{tabs.map((tab) => <button type="button" key={tab.id} aria-pressed={filters.tab === tab.id} onClick={() => updateFilters({ tab: tab.id, status: "all" })}>{tab.title} ({counts[tab.id]})</button>)}</div>
        <div className={styles.filters}><label className={styles.search}><SearchIcon /><input aria-label="Search products by name, SKU or tag" placeholder="Search products by name, SKU, or tag..." value={filters.query} onChange={(event) => updateFilters({ query: event.target.value })} /></label><label>Status<select value={filters.status} onChange={(event) => updateFilters({ status: event.target.value })}><option value="all">All statuses</option>{tabs.slice(1).map((tab) => <option key={tab.id} value={tab.id}>{tab.title}</option>)}</select></label><label>Category<select value={filters.category} onChange={(event) => updateFilters({ category: event.target.value })}><option value="all">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Collection<select value={filters.collection} onChange={(event) => updateFilters({ collection: event.target.value })}><option value="all">All collections</option>{allCollections.map((collection) => <option key={collection}>{collection}</option>)}</select></label><label>Stock status<select value={filters.stock} onChange={(event) => updateFilters({ stock: event.target.value })}><option value="all">All stock</option><option value="in">In stock</option><option value="low">Low stock (0–5)</option><option value="out">Out of stock</option></select></label><label>Sort by<select value={filters.sort} onChange={(event) => updateFilters({ sort: event.target.value })}><option value="newest">Newest first</option><option value="name">Name A–Z</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="stock">Lowest stock first</option></select></label></div>
        <div className={styles.bulkBar}><SelectAll checked={allVisible} mixed={someVisible && !allVisible} onChange={selectPage} /><span>{selectedProducts.length} selected</span><button type="button" disabled={!selectedProducts.length} onClick={() => bulkStatus("active")}>Publish</button><button type="button" disabled={!selectedProducts.length} onClick={() => bulkStatus("draft")}>Unpublish</button><button type="button" disabled={!selectedProducts.length} onClick={() => open("collection", "Add to Collection")}>Add to collection</button><button type="button" disabled={!selectedProducts.length} onClick={() => open("delete", "Delete Products")}>Delete</button><details className={styles.moreMenu}><summary aria-label="More product operations">···</summary><div><button type="button" disabled={!selectedProducts.length} onClick={() => bulkStatus("archived")}>Archive selected</button><button type="button" onClick={downloadCSV}>Export CSV</button><button type="button" disabled={!selectedProducts.length} onClick={() => { setBulkPrice(""); setBulkStock(""); open("bulk", "Bulk Update"); }}>Bulk update</button></div></details></div>
        <p className={styles.scrollHint}>Swipe to view all product columns.</p><div className={styles.tableScroll}><table><thead><tr><th><SelectAll checked={allVisible} mixed={someVisible && !allVisible} onChange={selectPage} /></th>{["Product", "SKU", "Category", "Price", "Inventory", "Collection", "Status", "Actions"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{visible.map((product) => <tr key={product.id} data-selected={selected.includes(product.id)}><td><input type="checkbox" aria-label={`Select ${product.name} (${product.sku})`} checked={selected.includes(product.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...new Set([...current, product.id])] : current.filter((id) => id !== product.id))} /></td><td><button type="button" className={styles.productName} onClick={() => edit(product)}><ProductPicture product={product} /><span><strong>{product.name}</strong><small>{product.description || "Add product details"}</small></span></button></td><td>{product.sku}</td><td>{product.category}</td><td>{money(product.price)}</td><td data-low={product.stock <= 5}>{product.stock}</td><td>{product.collection || "—"}</td><td><span className={styles.status} data-status={product.status}>{product.status === "attention" && product.stock === 0 ? "Low Stock" : statusNames[product.status]}</span></td><td><button type="button" className={styles.rowAction} aria-label={`Edit ${product.name} (${product.sku})`} onClick={() => edit(product)}>···</button></td></tr>)}</tbody></table>{!visible.length && <div className={styles.empty}><p>No products match your filters.</p><button type="button" onClick={() => updateFilters({ ...defaultFilters })}>Clear Filters</button></div>}</div>
        <footer className={styles.pagination}><span>Showing {filtered.length ? (currentPage - 1) * 8 + 1 : 0}–{Math.min(currentPage * 8, filtered.length)} of {filtered.length} products</span><nav aria-label="Product pages"><button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>‹</button>{pageButtons.map((value, index) => <span key={value}>{index > 0 && value - pageButtons[index - 1] > 1 && <span className={styles.pageGap}>…</span>}<button type="button" aria-label={`Page ${value}`} aria-current={value === currentPage ? "page" : undefined} onClick={() => setPage(value)}>{value}</button></span>)}<button type="button" aria-label="Next page" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>›</button></nav></footer>
      </section>
      <section className={styles.activity}><header><h2>Recent Product Activity</h2><button type="button" onClick={() => open("activity", "Recent Product Activity")}>View All<ArrowRightIcon /></button></header><div>{activities.slice(0, 5).map((event, index) => <div key={index}><GridIcon /><span>{event.title}</span><span>{event.product}</span><small>{event.when}</small><small>{event.by}</small></div>)}</div></section>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
    </div><aside className={styles.rail} aria-label="Product health and quick actions">
      <section><header><h2>Product Health</h2><button type="button" onClick={() => open("health", "Product Health")}>View Details<ArrowRightIcon /></button></header><div className={styles.health}><div className={styles.donut} role="img" aria-label={`${health}% active products`} style={{ background: `conic-gradient(#009f79 ${activeArc}deg, #ffb74d ${activeArc}deg ${draftArc}deg, #ff5353 ${draftArc}deg ${attentionArc}deg, #b0b6bf ${attentionArc}deg)` }}><span>{health}%</span></div><ul>{tabs.slice(1).map((tab) => <li key={tab.id} data-status={tab.id}><span />{tab.title}<b>{counts[tab.id]}</b></li>)}</ul></div></section>
      <section><header><h2>Listing Issues</h2><button type="button" onClick={() => open("health", "Listing Issues")}>View All<ArrowRightIcon /></button></header><ul className={styles.issues}>{issues.map((issue, index) => <li key={issue.title}><button type="button" onClick={() => { if (issue.filter === "stock") updateFilters({ ...defaultFilters, stock: "out" }); else open("health", "Listing Issues"); }}><span data-tone={index}>!</span><b>{issue.count}</b>{issue.title}</button></li>)}</ul></section>
      <section><header><h2>Low Stock Products</h2><button type="button" onClick={() => updateFilters({ ...defaultFilters, stock: "low" })}>View All<ArrowRightIcon /></button></header><div className={styles.lowStock}>{lowStock.map((product) => <button type="button" key={product.id} onClick={() => edit(product)}><ProductPicture product={product} /><span><strong>{product.name}</strong><small>SKU: {product.sku}</small><b>{product.stock ? `${product.stock} left` : "Out of stock"}</b></span></button>)}{!lowStock.length && <p>No low-stock products.</p>}</div></section>
      <section><header><h2>Quick Actions</h2></header><div className={styles.quickActions}><button type="button" onClick={() => edit()}><BagIcon />Add Product<ChevronRightIcon /></button><button type="button" onClick={() => { setCsvProducts([]); setCsvErrors([]); open("import", "Import Products (CSV)"); }}><ArrowRightIcon />Import Products (CSV)<ChevronRightIcon /></button><button type="button" onClick={() => open("collections", "Manage Collections")}><GridIcon />Manage Collections<ChevronRightIcon /></button><button type="button" onClick={() => { setBulkPrice(""); setBulkStock(""); open("bulk", "Bulk Update"); }}><ShieldCheckIcon />Bulk Update<ChevronRightIcon /></button><Link href="/"><CreditCardIcon />View Storefront<ChevronRightIcon /></Link><button type="button" onClick={() => open("settings", "Product Settings")}><GridIcon />Product Settings<ChevronRightIcon /></button></div></section>
    </aside></div>
    <dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="products-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><header className={styles.dialogHeader}><h2 id="products-dialog-title">{title}</h2><button type="button" aria-label="Close product dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header>
      {mode === "edit" && editing && <form className={styles.form} onSubmit={saveProduct}><label>Product Name *<input required maxLength={120} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label><div className={styles.formPair}><label>SKU *<input required maxLength={60} value={editing.sku} onChange={(e) => setEditing({ ...editing, sku: e.target.value })} /></label><label>Category<select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label><label>Price (EUR) *<input type="number" min=".01" step=".01" required value={editing.price || ""} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} /></label><label>Inventory *<input type="number" min="0" max="1000000" step="1" required value={Number.isNaN(editing.stock) ? "" : editing.stock} onChange={(e) => setEditing({ ...editing, stock: e.target.value === "" ? NaN : Number(e.target.value) })} /></label><label>Collection<input list="product-collections" maxLength={60} value={editing.collection} onChange={(e) => setEditing({ ...editing, collection: e.target.value })} /></label><label>Status<select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as ProductStatus })}>{tabs.slice(1).map((tab) => <option key={tab.id} value={tab.id}>{tab.title}</option>)}</select></label></div><label>Description<textarea maxLength={1000} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></label><label>Tags (separated by semicolons)<input maxLength={300} value={editing.tags} onChange={(e) => setEditing({ ...editing, tags: e.target.value })} /></label><label>Catalogue image<select value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value as SellerProduct["image"] })}><option value="">No image selected</option>{Object.keys(storeProductImages).map((key) => <option key={key} value={key}>{key.replaceAll("-", " ")}</option>)}</select></label><label className={styles.check}><input type="checkbox" checked={!editing.missingVariant} onChange={(e) => setEditing({ ...editing, missingVariant: !e.target.checked })} />Size / variant information complete</label><p>Publishing updates this sample catalogue only. Listings with missing information will remain in Needs Attention.</p><button type="submit" className={common.continueButton}>Save Product</button></form>}
      {mode === "delete" && <div><p>Delete {selectedProducts.length} selected products from this browser catalogue?</p><ul className={styles.selectedList}>{selectedProducts.slice(0, 10).map((p) => <li key={p.id}>{p.name} ({p.sku})</li>)}</ul><div className={styles.modalActions}><button type="button" className={common.outlineButton} onClick={() => dialog.current?.close()}>Cancel</button><button type="button" className={common.continueButton} disabled={!selectedProducts.length} onClick={() => { if (saveCatalog(products.filter((p) => !selected.includes(p.id)), "Products deleted", [...new Set([...catalog.excludedSkus, ...selectedProducts.map((p) => p.sku.toLowerCase())])])) { setSelected([]); dialog.current?.close(); } }}>Delete Products</button></div></div>}
      {mode === "collection" && <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (!collectionName.trim() || !selectedProducts.length) { setFeedback("Choose products and enter a collection name."); return; } if (saveCatalog(products.map((p) => selected.includes(p.id) ? { ...p, collection: collectionName.trim() } : p), "Collection updated")) dialog.current?.close(); }}><p>{selectedProducts.length} products selected.</p><label>Collection name<input list="product-collections" required maxLength={60} value={collectionName} onChange={(e) => setCollectionName(e.target.value)} /></label><button type="submit" className={common.continueButton} disabled={!selectedProducts.length}>Add to Collection</button></form>}
      {mode === "collections" && <div className={styles.collectionList}>{allCollections.map((collection) => <button key={collection} type="button" onClick={() => { updateFilters({ ...defaultFilters, collection }); dialog.current?.close(); }}><GridIcon /><span>{collection}</span><small>{products.filter((p) => p.collection === collection).length} products</small><ChevronRightIcon /></button>)}<button type="button" disabled={!selectedProducts.length} onClick={() => open("collection", "Add to Collection")}>Add selected products to a collection</button></div>}
      {mode === "bulk" && <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (!selectedProducts.length) { setFeedback("Select products in the table first."); return; } if (!bulkPrice && !bulkStock) { setFeedback("Enter a new price or stock quantity."); return; } const next = selectedProducts.map((p) => ({ ...p, price: bulkPrice ? Number(bulkPrice) : p.price, stock: bulkStock ? Number(bulkStock) : p.stock })); const errors = next.flatMap((p) => productFieldIssues(p, products)); if (errors.length) { setFeedback([...new Set(errors)].join(" ")); return; } if (saveCatalog(products.map((p) => next.find((updated) => updated.id === p.id) || p), "Products bulk updated")) dialog.current?.close(); }}><p>Select products before applying a bulk update. Leave a field blank to keep its current value.</p><label>New Price (EUR)<input type="number" min=".01" step=".01" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)} /></label><label>New Inventory Quantity<input type="number" min="0" max="1000000" step="1" value={bulkStock} onChange={(e) => setBulkStock(e.target.value)} /></label><button type="submit" className={common.continueButton} disabled={!selectedProducts.length}>Update {selectedProducts.length} Products</button></form>}
      {mode === "import" && <div className={styles.import}><p>CSV columns: name, sku, category, price, stock. Optional: collection, description, tags. Imported products start as drafts. Maximum 500 rows, 1 MB.</p><input type="file" accept=".csv,text/csv" aria-label="Choose product CSV" onChange={(e) => { void readCSV(e.target.files?.[0]); e.target.value = ""; }} />{readingCSV && <p role="status">Reading CSV…</p>}{csvErrors.length > 0 && <ul role="alert">{csvErrors.slice(0, 12).map((error, index) => <li key={index}>{error}</li>)}</ul>}{csvProducts.length > 0 && <><p>{csvProducts.length} valid products ready. Correct any errors before importing.</p><ul>{csvProducts.slice(0, 8).map((p) => <li key={p.id}>{p.name} · {p.sku} · {money(p.price)}</li>)}</ul></>}<button type="button" className={common.continueButton} disabled={readingCSV || !csvProducts.length || csvErrors.length > 0} onClick={() => { if (saveCatalog([...csvProducts, ...products], "Products imported")) { setCsvProducts([]); dialog.current?.close(); } }}>Import {csvProducts.length || ""} Products</button></div>}
      {mode === "health" && <div className={styles.healthDetails}><p>{health}% of this catalogue is active. Missing stock, images, tags or size information can require attention before publishing.</p>{products.filter((p) => productIssues(p).length).map((p) => <button type="button" key={p.id} onClick={() => edit(p)}><span>{p.name} ({p.sku})<small>{productIssues(p).join(" · ")}</small></span><ChevronRightIcon /></button>)}</div>}
      {mode === "activity" && <div className={styles.activityDetails}>{activities.map((event, index) => <article key={index}><strong>{event.title}</strong><p>{event.product}</p><small>{event.when} · {event.by}</small></article>)}</div>}
      {mode === "settings" && <div className={styles.info}><p>Product prices in this catalogue are shown in EUR. New CSV imports are saved as drafts. A listing needs stock, an image, tags and complete variant information before it can be active.</p><Link href="/admin/onboarding/store-setup">Edit store settings<ArrowRightIcon /></Link><button type="button" onClick={downloadCSV}>Export current catalogue view</button></div>}
      {mode === "info" && <div className={styles.info}><p>{title === "Terms" || title === "Privacy" ? "Seller policies will be published before seller services open." : "This is a sample product catalogue. Use filters to find products, select rows for bulk actions, or save a new product draft. Other seller sections will be added page by page."}</p><Link href="/admin/dashboard">Seller Dashboard<ArrowRightIcon /></Link><Link href="/admin/onboarding/store-setup">Store Setup<ArrowRightIcon /></Link></div>}
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}<datalist id="product-collections">{allCollections.map((value) => <option key={value} value={value} />)}</datalist>
    </dialog>
  </SellerOnboardingFrame>;
}
