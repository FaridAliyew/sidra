"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, BagIcon, ChevronRightIcon, CloseIcon, CreditCardIcon, GridIcon, ReturnBoxIcon, ShieldCheckIcon, TruckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { CountryFlag } from "./PhoneCountrySelect";
import { storeProductImages } from "./store-product-images";
import { storeProducts } from "./store-setup-model";
import { dashboardChart, dashboardInventory, dashboardMessages, dashboardMoney, dashboardOrders, dashboardPeriods, parseProductDrafts, productDraftIssues, PRODUCT_DRAFTS_KEY, type DashboardMetric, type DashboardOrder, type DashboardPeriod, type DashboardProductDraft } from "./seller-dashboard-model";
import common from "./IdentityVerification.module.css";
import styles from "./SellerDashboard.module.css";

type ModalKind = "orders" | "order" | "returns" | "inventory" | "listing" | "messages" | "analytics" | "finance" | "products" | "add-product" | "activity" | "info";
type ModalState = { kind: ModalKind; title: string; orderId?: string; text?: string };
type IconKind = "orders" | "returns" | "inventory" | "listing" | "messages" | "analytics" | "finance" | "people" | "shield";
const emptyProduct: DashboardProductDraft = { name: "", sku: "", price: "", category: "Rings", description: "" };

function DashboardIcon({ kind }: { kind: IconKind }) {
  const icons = { orders: <BagIcon />, returns: <ReturnBoxIcon />, inventory: <GridIcon />, finance: <CreditCardIcon />, shield: <ShieldCheckIcon /> };
  if (kind in icons) return icons[kind as keyof typeof icons];
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{kind === "messages" ? <path d="M21 11a9 9 0 0 1-12 8l-7 3 2-7a9 9 0 1 1 17-4Z" /> : kind === "listing" ? <><circle cx="12" cy="12" r="9" /><path d="M12 6v7m0 3v1" /></> : kind === "people" ? <><circle cx="10" cy="8" r="3" /><path d="M3 21v-4a7 7 0 0 1 14 0v4m-1-17a4 4 0 0 1 0 8m3 3a6 6 0 0 1 3 6" /></> : <path d="M3 21h18M5 18v-5h3v5m4 0V7h3v11m4 0V3h3v15" />}</svg>;
}

function BuyerFlag({ code }: { code: DashboardOrder["country"] }) {
  if (code === "TR" || code === "GB") return <CountryFlag code={code} />;
  const colors = code === "DE" ? ["#222", "#d93235", "#ffd345"] : code === "IT" ? ["#17955b", "#fff", "#e84343"] : ["#244d9d", "#fff", "#e84343"];
  return <svg width="18" height="12" viewBox="0 0 30 20" aria-hidden="true">{colors.map((fill, index) => <rect key={fill} x={code === "DE" ? 0 : index * 10} y={code === "DE" ? index * 20 / 3 : 0} width={code === "DE" ? 30 : 10} height={code === "DE" ? 20 / 3 : 20} fill={fill} />)}</svg>;
}

function SalesChart({ period, metric }: { period: DashboardPeriod; metric: DashboardMetric }) {
  const gradientId = useId();
  const values = dashboardChart(period, metric);
  const [selected, setSelected] = useState<number | null>(null);
  const active = selected === null ? values.length - 1 : Math.min(selected, values.length - 1);
  const ceiling = metric === "revenue" ? period === "month" ? 40000 : Math.ceil(Math.max(...values) / 1000) * 1000 : Math.ceil(Math.max(...values) / 10) * 10;
  const points = values.map((value, index) => ({ x: 57 + index / (values.length - 1) * 490, y: 210 - value / ceiling * 180 }));
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const point = points[active];
  const tipX = Math.min(472, Math.max(58, point.x - 38));
  const tipY = Math.max(12, point.y - 58);
  return <svg className={styles.chart} viewBox="0 0 570 255" role="group" aria-label={`${dashboardPeriods[period].label} sample ${metric} chart. Select a point for its value.`}>
    <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b79872" stopOpacity=".18" /><stop offset="1" stopColor="#b79872" stopOpacity=".02" /></linearGradient></defs>
    {[0, 1, 2, 3, 4].map((tick) => <g key={tick}><path d={`M57 ${210 - tick * 45}H547`} stroke="#eae7e1" strokeWidth="1" /><text x="43" y={214 - tick * 45} textAnchor="end">{metric === "revenue" ? tick === 0 ? "$0" : `$${ceiling * tick / 4 / 1000}K` : Math.round(ceiling * tick / 4)}</text></g>)}
    {dashboardPeriods[period].labels.map((label, index, labels) => <g key={label}><path d={`M${57 + index / (labels.length - 1) * 490} 30V210`} stroke="#f0eeea" /><text x={57 + index / (labels.length - 1) * 490} y="237" textAnchor="middle">{label}</text></g>)}
    <path d={`M57 210 L${line.replaceAll(" ", " L")} L547 210Z`} fill={`url(#${gradientId})`} />
    <polyline points={line} fill="none" stroke="#a78059" strokeWidth="2" />
    {points.map((position, index) => <g key={index} tabIndex={0} role="button" aria-label={`${dashboardPeriods[period].dates[index]}: ${metric === "revenue" ? dashboardMoney(values[index]) : values[index]} ${metric}`} onFocus={() => setSelected(index)} onMouseEnter={() => setSelected(index)} onClick={() => setSelected(index)} onKeyDown={(event) => { if (["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "].includes(event.key)) { event.preventDefault(); setSelected(event.key === "Home" ? 0 : event.key === "End" ? values.length - 1 : event.key === "ArrowLeft" ? Math.max(0, active - 1) : event.key === "ArrowRight" ? Math.min(values.length - 1, active + 1) : index); } }}><circle cx={position.x} cy={position.y} r="11" fill="transparent" /><circle cx={position.x} cy={position.y} r={active === index ? 5 : 3} fill="#a78059" /></g>)}
    <g className={styles.chartTooltip} aria-hidden="true"><rect x={tipX} y={tipY} width="76" height="43" rx="5" /><text x={tipX + 38} y={tipY + 17} textAnchor="middle">{metric === "revenue" ? dashboardMoney(values[active]) : values[active]}</text><text x={tipX + 38} y={tipY + 32} textAnchor="middle">{dashboardPeriods[period].dates[active]}</text></g>
  </svg>;
}

function subscribeDrafts(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidra-product-draft", callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-product-draft", callback); };
}

function readDrafts() {
  try { return sessionStorage.getItem(PRODUCT_DRAFTS_KEY) || ""; } catch { return ""; }
}

export function SellerDashboard() {
  const router = useRouter();
  const [period, setPeriod] = useState<DashboardPeriod>("month");
  const [metric, setMetric] = useState<DashboardMetric>("revenue");
  const [orders, setOrders] = useState<DashboardOrder[]>(() => dashboardOrders.map((order) => ({ ...order })));
  const [stock, setStock] = useState<Record<string, number>>(() => Object.fromEntries(dashboardInventory.map((item) => [item.id, item.stock])));
  const [restock, setRestock] = useState<Record<string, string>>({});
  const [readMessages, setReadMessages] = useState<string[]>([]);
  const [reviewedReturns, setReviewedReturns] = useState<string[]>([]);
  const [listingDetails, setListingDetails] = useState("");
  const [listingSaved, setListingSaved] = useState(false);
  const [product, setProduct] = useState<DashboardProductDraft>({ ...emptyProduct });
  const [feedback, setFeedback] = useState("");
  const [modal, setModal] = useState<ModalState>({ kind: "info", title: "Seller Center" });
  const dialog = useRef<HTMLDialogElement>(null);
  const rawDrafts = useSyncExternalStore(subscribeDrafts, readDrafts, () => "");
  const drafts = useMemo(() => parseProductDrafts(rawDrafts), [rawDrafts]);
  const stats = dashboardPeriods[period];
  const lowStock = dashboardInventory.filter((item) => stock[item.id] <= 4);
  const unreadCount = dashboardMessages.length - readMessages.length;
  const selectedOrder = orders.find((order) => order.id === modal.orderId);

  function openModal(kind: ModalKind, title: string, orderId?: string, text?: string) {
    if (kind === "add-product") { router.push("/admin/products/new"); return; }
    setModal({ kind, title, orderId, text });
    setFeedback("");
    dialog.current?.showModal();
  }

  function navigate(section: string) {
    const routes: Record<string, [ModalKind, string]> = { Orders: ["orders", "Orders to Fulfill"], Returns: ["returns", "Return Requests"], Inventory: ["inventory", "Inventory"], Messages: ["messages", "Buyer Messages"], Products: ["products", "Products"], Collections: ["products", "Products & Collections"], Analytics: ["analytics", "Detailed Analytics"], Finance: ["finance", "Finance Details"], Notifications: ["activity", "Notifications & Recent Activity"] };
    if (routes[section]) { openModal(...routes[section]); return; }
    openModal("info", section, undefined, section === "Help" ? "Use the Action Center to review orders, returns, inventory and buyer messages. The figures shown on this dashboard are sample store data. Product drafts are saved in this browser session." : section === "Marketing" ? "Marketing campaigns will be available when the marketing section is added." : section === "Account Health" ? "Review your seller application and complete the required business information to prepare your account." : "Manage your store and business information using the links below.");
  }

  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = { ...product, name: product.name.trim(), sku: product.sku.trim(), description: product.description.trim() };
    const issues = productDraftIssues(normalized);
    if (issues.length) { setFeedback(issues.join(" ")); return; }
    if (drafts.length >= 50) { setFeedback("You can keep up to 50 product drafts in this session."); return; }
    if ([...drafts, ...dashboardInventory].some((item) => item.sku.toLowerCase() === normalized.sku.toLowerCase())) { setFeedback("Use a different SKU. This SKU is already in use."); return; }
    try {
      sessionStorage.setItem(PRODUCT_DRAFTS_KEY, JSON.stringify([...drafts, normalized]));
      window.dispatchEvent(new Event("sidra-product-draft"));
      setFeedback("Product draft saved in this browser session. It has not been published.");
    } catch { setFeedback("The draft could not be saved. Please allow browser storage and try again."); }
  }

  function addStock(id: string) {
    const amount = restock[id] || "";
    if (!/^[1-9][0-9]{0,3}$/.test(amount)) { setFeedback("Enter a whole quantity between 1 and 9999."); return; }
    setStock((current) => ({ ...current, [id]: current[id] + Number(amount) }));
    setRestock((current) => ({ ...current, [id]: "" }));
    setFeedback("Sample inventory updated for this page.");
  }

  const actions: { title: string; count: number; note: string; icon: IconKind; kind: ModalKind }[] = [
    { title: "Orders to ship", count: orders.length, note: "Ship within 2 days", icon: "orders", kind: "orders" },
    { title: "Return requests", count: 2 - reviewedReturns.length, note: "Action required", icon: "returns", kind: "returns" },
    { title: "Low-stock products", count: lowStock.length, note: "Restock soon", icon: "inventory", kind: "inventory" },
    { title: "Listing needs changes", count: listingSaved ? 0 : 1, note: "Update information", icon: "listing", kind: "listing" },
    { title: "Unread buyer messages", count: unreadCount, note: "New messages", icon: "messages", kind: "messages" },
  ];
  const metrics: { title: string; value: string; change: number; icon: IconKind }[] = [
    { title: "Revenue", value: dashboardMoney(stats.revenue), change: stats.revenueChange, icon: "analytics" },
    { title: "Orders", value: String(stats.orders), change: stats.orderChange, icon: "orders" },
    { title: "Average Order Value", value: dashboardMoney(Math.floor(stats.revenue / stats.orders)), change: stats.valueChange, icon: "analytics" },
    { title: "Conversion", value: `${stats.conversion}%`, change: stats.conversionChange, icon: "people" },
    { title: "Pending Payout", value: "$6,840", change: 10, icon: "finance" },
  ];
  const recent: { title: string; detail: string; age: string; icon: IconKind; kind: ModalKind }[] = [
    { title: "New order received", detail: "#SDR-10472", age: "2 hours ago", icon: "orders", kind: "orders" },
    { title: "New message from Elena K.", detail: "Regarding order #SDR-10472", age: "4 hours ago", icon: "messages", kind: "messages" },
    { title: "Product approved", detail: "Gold Pendant Necklace", age: "6 hours ago", icon: "inventory", kind: "products" },
    { title: "Return request", detail: "#SDR-10468", age: "12 hours ago", icon: "returns", kind: "returns" },
    { title: "Payout completed", detail: "$4,120", age: "1 day ago", icon: "finance", kind: "finance" },
    { title: "Verification updated", detail: "Business documents", age: "2 days ago", icon: "shield", kind: "info" },
  ];

  function renderOrder(order: DashboardOrder) {
    return <article key={order.id} className={styles.order}><Image src={storeProductImages[order.product]} alt={storeProducts.find((item) => item.id === order.product)?.name || "Jewellery"} width={70} height={70} /><div><strong>#{order.id}</strong><p>{order.items} {order.items === 1 ? "item" : "items"} · {dashboardMoney(order.total, "EUR")}</p><small>{order.customer}<span aria-label={order.country}><BuyerFlag code={order.country} /></span>{order.age}</small></div><div className={styles.orderActions}><span className={styles.orderStatus} data-status={order.status}>{order.status}</span><button type="button" data-primary={order.status === "Payment Confirmed"} onClick={() => openModal("order", `Order #${order.id}`, order.id)}>{order.status === "Payment Confirmed" ? "Prepare Order" : "View Details"}</button></div><button type="button" className={styles.more} aria-label={`More details for order ${order.id}`} onClick={() => openModal("order", `Order #${order.id}`, order.id)}>···</button></article>;
  }

  const header = <section className={styles.hero} aria-labelledby="dashboard-heading"><Image src={hero} alt="Gold rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><div className={styles.heroCopy}><span>SELLER CENTER</span><h1 id="dashboard-heading">Good afternoon,<br />Atelier Nova</h1><p>Here’s what’s happening with your store today.</p><small>Sample store data</small></div><p className={styles.signature}>More<br />Beautiful<br />Stories<br />Together</p><button type="button" className={styles.addProduct} onClick={() => openModal("add-product", "Add Product")}><span aria-hidden="true">＋</span>Add Product</button></section>;
  const footer = <><section className={styles.recent}><header className={styles.sectionHeader}><h2>Recent Activity</h2><button type="button" onClick={() => openModal("activity", "Recent Activity")}>View All<ArrowRightIcon /></button></header><div className={styles.activityList}>{recent.map((item) => <button type="button" key={item.title} onClick={() => openModal(item.kind, item.title, undefined, item.icon === "shield" ? "This is a sample verification event. Check Application Status for your saved seller application." : undefined)}><span className={styles.roundIcon}><DashboardIcon kind={item.icon} /></span><span><strong>{item.title}</strong><small>{item.detail}</small><small>{item.age}</small></span></button>)}</div></section><footer className={styles.footer}><Link href="/" className={styles.footerLogo}>SIDRA<span>JEWELLERY LIVES FURTHER</span></Link><nav aria-label="Footer">{["Help Center", "Terms", "Privacy", "Contact"].map((title) => <button type="button" key={title} onClick={() => openModal("info", title, undefined, title === "Terms" || title === "Privacy" ? "Seller policies will be published before seller services open." : "Seller support is not connected yet. You can review your account information and saved onboarding details from Seller Center.")}>{title}</button>)}</nav><small>© 2026 SIDRA. All rights reserved.</small></footer></>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard messageCount={unreadCount} onNavigate={navigate} headerContent={header} footerContent={footer}>
    <div className={styles.dashboard}>
      <section className={styles.panel}><header className={styles.sectionHeader}><h2>Action Center</h2></header><div className={styles.actionCards}>{actions.map((action) => <button type="button" key={action.title} data-tone={action.icon} onClick={() => openModal(action.kind, action.title)}><span className={styles.roundIcon}>{action.icon === "orders" ? <TruckIcon /> : <DashboardIcon kind={action.icon} />}</span><span><strong>{action.count}</strong><span>{action.title}</span><small>{action.note}</small></span><ChevronRightIcon /></button>)}</div></section>
      <section className={styles.panel}><header className={styles.sectionHeader}><h2>Performance Overview</h2><div className={styles.periods} role="group" aria-label="Performance period">{(Object.keys(dashboardPeriods) as DashboardPeriod[]).map((key) => <button type="button" key={key} aria-pressed={period === key} onClick={() => setPeriod(key)}>{dashboardPeriods[key].label}</button>)}</div><button type="button" onClick={() => openModal("analytics", "Detailed Analytics")}>View Detailed Analytics<ArrowRightIcon /></button></header><div className={styles.metrics}>{metrics.map((item) => <article key={item.title}><span className={styles.roundIcon}><DashboardIcon kind={item.icon} /></span><h3>{item.title}</h3><strong>{item.value}</strong><p><span>↑ {item.change}%</span> vs {stats.comparison}</p></article>)}</div></section>
      <div className={styles.twoColumns}>
        <section className={`${styles.panel} ${styles.sales}`}><header className={styles.sectionHeader}><h2>Sales Overview</h2><select aria-label="Sales chart metric" value={metric} onChange={(event) => setMetric(event.target.value as DashboardMetric)}><option value="revenue">Revenue</option><option value="orders">Orders</option></select></header><SalesChart key={`${period}-${metric}`} period={period} metric={metric} /><dl className={styles.salesTotals}>{[["Total Revenue", dashboardMoney(stats.revenue)], ["Total Orders", stats.orders], ["Items Sold", stats.items], ["Returning Customers", `${stats.returning}%`]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
        <section className={styles.panel}><header className={styles.sectionHeader}><h2>Orders to Fulfill</h2><button type="button" onClick={() => openModal("orders", "Orders to Fulfill")}>View All<ArrowRightIcon /></button></header><div className={styles.orders}>{orders.slice(0, 3).map(renderOrder)}</div></section>
        <section className={styles.panel}><header className={styles.sectionHeader}><h2>Inventory Alerts</h2><button type="button" onClick={() => openModal("inventory", "Inventory")}>View All<ArrowRightIcon /></button></header><div className={styles.inventory}>{lowStock.map((item) => <button type="button" key={item.id} onClick={() => openModal("inventory", "Restock Products")}><Image src={storeProductImages[item.id]} alt={item.name} width={52} height={52} /><span><strong>{item.name}</strong><small>SKU: {item.sku}</small></span><b>{stock[item.id]} left</b></button>)}{!lowStock.length && <p className={styles.empty}>No low-stock alerts. Sample inventory is up to date.</p>}</div></section>
        <section className={`${styles.panel} ${styles.payout}`}><header className={styles.sectionHeader}><h2>Payout Summary</h2><button type="button" onClick={() => openModal("finance", "Payout Summary")}>View All<ArrowRightIcon /></button></header><dl><div><dt>Available</dt><dd>$6,840</dd></div><div><dt>Pending</dt><dd>$2,320</dd></div><div><dt>Next Payout</dt><dd>25 Sep 2026</dd></div></dl><button type="button" onClick={() => openModal("finance", "Finance Details")}>View Finance Details</button></section>
      </div>
    </div>
    <dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="dashboard-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><header className={styles.dialogHeader}><div><h2 id="dashboard-dialog-title">{modal.title}</h2><small>Sample store data</small></div><button type="button" aria-label="Close dashboard dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header>
      {modal.kind === "orders" && <div className={styles.orders}>{orders.map(renderOrder)}</div>}
      {modal.kind === "order" && selectedOrder && <div className={styles.orderDetail}><Image src={storeProductImages[selectedOrder.product]} alt="Order jewellery" width={160} height={140} /><dl>{[["Customer", selectedOrder.customer], ["Destination", { DE: "Germany", IT: "Italy", FR: "France", TR: "Türkiye", GB: "United Kingdom" }[selectedOrder.country]], ["Items", selectedOrder.items], ["Order Total", dashboardMoney(selectedOrder.total, "EUR")], ["Status", selectedOrder.status]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{selectedOrder.status !== "Ready to Ship" && <button type="button" className={common.continueButton} onClick={() => { setOrders((current) => current.map((order) => order.id === selectedOrder.id ? { ...order, status: order.status === "Payment Confirmed" ? "Processing" : "Ready to Ship" } : order)); setFeedback("Sample preparation status updated. No shipment has been booked."); }}>{selectedOrder.status === "Payment Confirmed" ? "Start Preparation" : "Mark Ready to Ship"}</button>}</div>}
      {modal.kind === "inventory" && <div className={styles.modalList}>{dashboardInventory.map((item) => <article key={item.id}><Image src={storeProductImages[item.id]} alt={item.name} width={65} height={65} /><div><h3>{item.name}</h3><p>{item.sku} · {stock[item.id]} in stock</p><div className={styles.restock}><input aria-label={`Quantity to add for ${item.name}`} type="number" min="1" max="9999" step="1" placeholder="Quantity" value={restock[item.id] || ""} onChange={(event) => setRestock((current) => ({ ...current, [item.id]: event.target.value }))} /><button type="button" className={common.outlineButton} onClick={() => addStock(item.id)}>Add Stock</button></div></div></article>)}</div>}
      {modal.kind === "messages" && <div className={styles.messageList}>{dashboardMessages.map((message) => <article key={message.id}><h3>{message.name}<small>{message.age}</small></h3><p>{message.text}</p><small>Regarding #{message.order}</small><button type="button" className={common.outlineButton} disabled={readMessages.includes(message.id)} onClick={() => setReadMessages((current) => [...current, message.id])}>{readMessages.includes(message.id) ? "Read" : "Mark as Read"}</button></article>)}</div>}
      {modal.kind === "returns" && <div className={styles.messageList}>{["SDR-10468", "SDR-10465"].map((id) => <article key={id}><h3>Return request #{id}</h3><p>{id === "SDR-10468" ? "Buyer requested a size exchange." : "Buyer requested a return within the return window."}</p><button type="button" className={common.outlineButton} disabled={reviewedReturns.includes(id)} onClick={() => { setReviewedReturns((current) => [...current, id]); setFeedback("Sample request marked for review. No refund or buyer notification has been sent."); }}>{reviewedReturns.includes(id) ? "In Review" : "Review Request"}</button></article>)}</div>}
      {modal.kind === "listing" && <form className={styles.productForm} onSubmit={(event) => { event.preventDefault(); if (!listingDetails.trim()) { setFeedback("Add the material and purity details."); return; } setListingSaved(true); setFeedback("Sample listing details saved for this page."); }}><h3>Gold Pendant Necklace</h3><p>Add the material and gold purity information to complete this listing.</p><label htmlFor="listing-material">Material &amp; Purity</label><textarea id="listing-material" required maxLength={500} value={listingDetails} onChange={(event) => setListingDetails(event.target.value)} placeholder="e.g. 18K yellow gold, natural diamond" /><button type="submit" className={common.continueButton}>Save Details</button></form>}
      {modal.kind === "add-product" && <form className={styles.productForm} onSubmit={saveProduct}><label htmlFor="draft-product-name">Product Name *</label><input id="draft-product-name" required maxLength={120} value={product.name} onChange={(event) => setProduct({ ...product, name: event.target.value })} /><div className={styles.formPair}><div><label htmlFor="draft-product-sku">SKU *</label><input id="draft-product-sku" required maxLength={60} value={product.sku} onChange={(event) => setProduct({ ...product, sku: event.target.value })} /></div><div><label htmlFor="draft-product-price">Price (USD) *</label><input id="draft-product-price" type="number" required min="0.01" step="0.01" value={product.price} onChange={(event) => setProduct({ ...product, price: event.target.value })} /></div></div><label htmlFor="draft-product-category">Category *</label><select id="draft-product-category" value={product.category} onChange={(event) => setProduct({ ...product, category: event.target.value })}>{["Rings", "Necklaces", "Earrings", "Bracelets", "Pendants", "Sets"].map((category) => <option key={category}>{category}</option>)}</select><label htmlFor="draft-product-description">Description *</label><textarea id="draft-product-description" required maxLength={1000} value={product.description} onChange={(event) => setProduct({ ...product, description: event.target.value })} /><button type="submit" className={common.continueButton}>Save Product Draft</button></form>}
      {modal.kind === "products" && <><button type="button" className={common.continueButton} onClick={() => openModal("add-product", "Add Product")}>＋ Add Product</button><div className={styles.catalog}>{storeProducts.map((item) => <article key={item.id}><Image src={storeProductImages[item.id]} alt={item.name} width={150} height={120} /><h3>{item.name}</h3><small>{item.category}</small></article>)}</div>{drafts.length > 0 && <div className={styles.draftList}><h3>Saved Product Drafts</h3>{drafts.map((draft) => <p key={draft.sku}><strong>{draft.name}</strong><span>{draft.sku} · {dashboardMoney(Number(draft.price))} · Draft</span></p>)}</div>}</>}
      {modal.kind === "analytics" && <><p>{stats.label} · Compared with {stats.comparison}. The chart shows an illustrative rolling trend.</p><dl className={styles.analyticsFacts}>{metrics.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.value}<small>↑ {item.change}%</small></dd></div>)}</dl><SalesChart key={`${period}-${metric}-modal`} period={period} metric={metric} /></>}
      {modal.kind === "finance" && <dl className={styles.analyticsFacts}>{[["Available Balance", "$6,840"], ["Pending Balance", "$2,320"], ["Next Scheduled Payout", "25 Sep 2026"], ["Last Completed Payout", "$4,120"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      {modal.kind === "activity" && <div className={styles.activityModal}>{recent.map((item) => <button type="button" key={item.title} onClick={() => openModal(item.kind, item.title, undefined, item.icon === "shield" ? "This is a sample verification event. Check Application Status for your saved seller application." : undefined)}><DashboardIcon kind={item.icon} /><span><strong>{item.title}</strong><small>{item.detail} · {item.age}</small></span><ChevronRightIcon /></button>)}</div>}
      {modal.kind === "info" && <div className={styles.info}><p>{modal.text}</p><nav><Link href="/admin/onboarding/business-information">Business Information<ArrowRightIcon /></Link><Link href="/admin/onboarding/store-setup">Store Setup<ArrowRightIcon /></Link><Link href="/admin/onboarding/application-status">Application Status<ArrowRightIcon /></Link></nav></div>}
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
    </dialog>
  </SellerOnboardingFrame>;
}
