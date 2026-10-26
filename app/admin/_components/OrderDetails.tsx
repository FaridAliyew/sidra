"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, BagIcon, CloseIcon, CreditCardIcon, HelpCircleIcon, ReturnBoxIcon, ShieldCheckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { OrderCountryFlag } from "./OrderCountryFlag";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { storeProductImages } from "./store-product-images";
import { ORDERS_WORKSPACE_KEY, parseOrdersWorkspace, type OrderWork, type SellerOrder } from "./seller-orders-model";
import { addressIssues, orderBreakdown, orderDetailKey, parseOrderDetail, type DetailDraft } from "./order-detail-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./OrderDetails.module.css";

type Mode = "info" | "address" | "tags" | "fulfillment" | "message" | "request";
const money = (cents: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);
function date(value: string | number, includeTime = false) { return new Date(value).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", ...(includeTime ? { hour: "2-digit", minute: "2-digit" } as const : {}), timeZone: "UTC" }); }
function Badge({ children }: { children: ReactNode }) { return <span className={styles.badge} data-status={String(children)}>{children}</span>; }
function Panel({ title, children, actions, className = "" }: { title: string; children: ReactNode; actions?: ReactNode; className?: string }) { return <section className={`${styles.panel} ${className}`}><header><h2>{title}</h2>{actions}</header>{children}</section>; }
function Rows({ values }: { values: [string, ReactNode][] }) { return <dl className={styles.rows}>{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>; }
function MailIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></svg>; }
function PrintIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M6 8V2h12v6M6 17H3V8h18v9h-3M6 14h12v8H6zM17 11h1" /></svg>; }
function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("sidra-orders-updated", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-orders-updated", callback); }; }
function snapshot(id: string) { try { return JSON.stringify({ detail: sessionStorage.getItem(orderDetailKey(id)) || "", workspace: sessionStorage.getItem(ORDERS_WORKSPACE_KEY) || "" }); } catch { return ""; } }

export function OrderDetails({ order }: { order: SellerOrder }) {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, () => snapshot(order.id), () => "");
  const saved = useMemo(() => {
    try { const data = JSON.parse(raw); return { detail: parseOrderDetail(data.detail, order), work: parseOrdersWorkspace(data.workspace).drafts[order.id] }; }
    catch { return { detail: parseOrderDetail("", order), work: undefined }; }
  }, [raw, order]);
  const [mode, setMode] = useState<Mode>("info");
  const [heading, setHeading] = useState("");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [edit, setEdit] = useState<DetailDraft>(() => parseOrderDetail("", order));
  const [work, setWork] = useState<OrderWork>({ note: "", carrier: "", tracking: "" });
  const [tag, setTag] = useState("");
  const [timelineFilter, setTimelineFilter] = useState("All Events");
  const [printMode, setPrintMode] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const breakdown = orderBreakdown(order);
  const placed = Date.parse(order.date);
  const preparing = order.stage === "Unfulfilled" || order.stage === "Processing";
  const orderStatus = preparing ? "Preparing" : order.stage;
  const progress = order.stage === "Delivered" || order.stage === "Returns" ? 5 : order.stage === "Shipped" ? 3 : order.stage === "Cancelled" ? -1 : 1;
  const events = [
    ...(order.payment === "Paid" ? [{ id: "payment", at: new Date(placed + 60000).toISOString(), title: "Payment confirmed", detail: `${money(breakdown.total)} via Visa •••• 4242`, kind: "Payment", icon: <CreditCardIcon /> }] : []),
    { id: "placed", at: order.date, title: "Order placed", detail: `${order.items} items · ${money(breakdown.total)} · ${order.customer}`, kind: "Order", icon: <BagIcon /> },
    { id: "fraud", at: new Date(placed + 180000).toISOString(), title: "Fraud check completed", detail: `${order.risk} risk · Sample screening result`, kind: "Order", icon: <ShieldCheckIcon /> },
    { id: "confirmed", at: new Date(placed + 480000).toISOString(), title: "Order confirmed", detail: "Sample confirmation event", kind: "Order", icon: <MailIcon /> },
    { id: "reserved", at: new Date(placed + 600000).toISOString(), title: "Inventory reserved", detail: `${order.items} items · ${order.location} (sample)`, kind: "Fulfillment", icon: <BagIcon /> },
    ...saved.detail.activity.map((item) => ({ ...item, kind: "Local Draft", icon: <BagIcon /> })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

  useEffect(() => { const clear = () => setPrintMode(""); window.addEventListener("afterprint", clear); return () => window.removeEventListener("afterprint", clear); }, []);
  useEffect(() => { if (!printMode) return; const timer = setTimeout(() => window.print(), 100); return () => clearTimeout(timer); }, [printMode]);

  function open(nextMode: Mode, title: string, text = "") {
    setMode(nextMode); setHeading(title); setInfo(text); setError(""); setTag("");
    setEdit({ ...saved.detail, address: { ...saved.detail.address }, tags: [...saved.detail.tags] });
    setWork(saved.work || { note: "", carrier: "DHL Express", tracking: "" });
    dialog.current?.showModal();
  }
  function saveDetail(patch: Partial<DetailDraft>, title: string, detail: string) {
    try {
      const fresh = parseOrderDetail(sessionStorage.getItem(orderDetailKey(order.id)) || "", order);
      const next = { ...fresh, ...patch, activity: [{ id: crypto.randomUUID(), at: new Date().toISOString(), title, detail }, ...fresh.activity].slice(0, 50) };
      sessionStorage.setItem(orderDetailKey(order.id), JSON.stringify(next)); window.dispatchEvent(new Event("sidra-orders-updated"));
      setFeedback("Draft saved in this browser session."); dialog.current?.close();
    } catch { setError("Could not save this draft. Allow browser storage and try again."); }
  }
  function submit() {
    if (mode === "address") { const issues = addressIssues(edit.address); if (issues.length) { setError(issues[0]); return; } saveDetail({ address: edit.address }, "Address draft saved", "Shipping address edited locally; the order address has not been changed with a carrier."); }
    if (mode === "tags") saveDetail({ tags: edit.tags, customerNote: edit.customerNote }, "Notes draft saved", "Tags and customer note saved locally.");
    if (mode === "message") { if (!edit.message.trim()) { setError("Write a message first."); return; } saveDetail({ message: edit.message }, "Message draft saved", "Customer message drafted locally. It has not been sent."); }
    if (mode === "request") { if (!edit.requestNote.trim()) { setError("Add a reason for the request."); return; } saveDetail({ request: heading.includes("Refund") ? "refund" : "cancellation", requestNote: edit.requestNote }, "Request draft saved", `${heading.includes("Refund") ? "Refund" : "Cancellation"} request prepared locally. No request was submitted.`); }
    if (mode === "fulfillment") {
      if (work.tracking.trim() && !work.carrier.trim()) { setError("Enter a carrier for this tracking number."); return; }
      try { const fresh = parseOrdersWorkspace(sessionStorage.getItem(ORDERS_WORKSPACE_KEY) || ""); sessionStorage.setItem(ORDERS_WORKSPACE_KEY, JSON.stringify({ ...fresh, drafts: { ...fresh.drafts, [order.id]: work } })); window.dispatchEvent(new Event("sidra-orders-updated")); setFeedback("Fulfillment draft saved. No shipment or notification was sent."); dialog.current?.close(); }
      catch { setError("Could not save fulfillment details. Check browser storage."); }
    }
  }
  function addTag() { const value = tag.trim(); if (!value) return; if (edit.tags.length >= 12) { setError("Keep up to 12 tags."); return; } if (!edit.tags.includes(value)) setEdit({ ...edit, tags: [...edit.tags, value] }); setTag(""); setError(""); }
  const button = (text: string, action: () => void, primary = false) => <button type="button" className={primary ? styles.primary : styles.secondary} onClick={action}>{text}<ArrowRightIcon /></button>;
  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="Gold diamond rings on natural stone" fill unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><Link href="/admin/orders">← &nbsp; Back to Orders</Link><h1>Order #{order.id}</h1><div className={styles.heroStatus}><span>Placed on {date(order.date, true)}</span><Badge>{order.payment}</Badge><Badge>{orderStatus}</Badge></div><p>Manage order details, fulfillment, and customer communication.</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></div>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard activeSection="Orders" messageCount={4} headerContent={header} onNavigate={(section) => open("info", section, `${section} services are not connected yet.`)}>
    <div className={styles.page}>
      <p className={styles.sampleNote}>Sample order · Edits are saved as local drafts. Payment and shipping services are not connected.</p>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
      <div className={styles.columns}><div className={styles.mainColumn}>
        <Panel title={`Order Items (${order.items})`} className={styles.itemsPanel} actions={<div className={styles.printButtons}><button className={styles.secondary} onClick={() => { if (printMode === "invoice") window.print(); else setPrintMode("invoice"); }}><PrintIcon />Print Invoice</button><button className={styles.secondary} onClick={() => { if (printMode === "picking") window.print(); else setPrintMode("picking"); }}><PrintIcon />Print Picking List</button><details><summary aria-label="More order actions">•••</summary><div><button onClick={() => open("address", "Edit Shipping Address")}>Edit shipping address</button><button onClick={() => open("tags", "Edit Tags & Notes")}>Edit tags & notes</button></div></details></div>}>
          <div className={styles.itemTable}><table><thead><tr><th>Product</th><th>SKU / Variant</th><th>Price</th><th>Quantity</th><th>Total</th></tr></thead><tbody>{breakdown.lines.map((item) => <tr key={item.sku}><td><div><Image src={storeProductImages[item.image]} alt={item.name} width={65} height={65} /><div><strong>{item.name}</strong><small>{item.description}</small><small>Round Brilliant</small></div></div></td><td>{item.sku}<small><span>{item.variant}</span></small></td><td>{money(item.price)}</td><td>{item.quantity}</td><td>{money(item.price * item.quantity)}</td></tr>)}</tbody></table></div>
          <dl className={styles.totals}>{[["Subtotal", breakdown.subtotal], ["Shipping (Express)", breakdown.shipping], ["Insurance (Included)", 0], ["VAT (20%)", breakdown.vat], ["Discount", -breakdown.discount], ["Total", breakdown.total]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd className={label === "Discount" ? styles.discount : ""}>{money(Number(value))}</dd></div>)}</dl>
        </Panel>
        <div className={styles.twoColumns}>
          <Panel title="Payment Information" actions={<Badge>{order.payment}</Badge>}><Rows values={[["Payment Method", <span key="card"><b className={styles.visa}>VISA</b> Visa •••• 4242</span>], ["Amount", money(breakdown.total)], ["Payment Status", <Badge key="payment">{order.payment}</Badge>], ["Captured On", order.payment === "Paid" ? date(placed + 60000, true) : "Not captured"], ["Transaction ID", <button key="copy" className={styles.copy} onClick={async () => { try { await navigator.clipboard.writeText(`sample_${order.id}`); setFeedback("Sample transaction ID copied."); } catch { open("info", "Sample Transaction ID", `sample_${order.id}`); } }}>sample_{order.id} ▢</button>]]} />{button("View Payment Details", () => open("info", "Payment Details", `Sample payment\nStatus: ${order.payment}\nAmount: ${money(breakdown.total)}\nMethod: Visa ending in 4242\nNo live payment processor is connected.`))}</Panel>
          <Panel title="Fulfillment Information" actions={<Badge>{preparing ? "Unfulfilled" : order.fulfillment}</Badge>}><Rows values={[["Fulfill By", date(placed + 2 * 86400000)], ["Warehouse", order.location], ["Picking Status", preparing ? "Not Picked" : "Picked (sample)"], ["Packing Status", preparing ? "—" : "Packed (sample)"], ["Shipping Profile", "Standard Jewellery Shipping"], ["Package Type", <>Secure Premium Box<small>(High-value jewellery)</small></>]]} />{button(preparing ? "Start Fulfillment" : "View Fulfillment", () => router.push(`/admin/orders/${order.id}/prepare-ship`))}</Panel>
        </div>
        <Panel title="Shipping & Delivery"><div className={styles.shippingContent}><div><div className={styles.carrierRow}><div><small>Carrier</small><span className={styles.dhl}>DHL</span><p>{saved.work?.carrier || "DHL Express"}</p></div><div><small>Tracking Number</small>{saved.work?.tracking ? <><p>{saved.work.tracking}</p><small>Local draft</small></> : <p>—</p>}<button className={styles.secondary} onClick={() => open("fulfillment", "Tracking & Fulfillment Draft")}>{saved.work?.tracking ? "Edit Tracking Number" : "Add Tracking Number"}</button></div></div><Rows values={[["Estimated Delivery", `${date(placed + 3 * 86400000)} – ${date(placed + 5 * 86400000)}`], ["Shipping Method", "Express (1–3 days)"], ["Insurance", "Included (sample)"]]} /></div><ol className={styles.shippingSteps} aria-label="Shipment progress">{["Confirmed", "Preparing", "Shipped", "In Transit", "Out for Delivery", "Delivered"].map((label, index) => <li key={label} data-complete={index < progress} data-current={index === progress}><span /><strong>{label}</strong><small>{index === progress ? progress === 5 ? "Completed" : "In Progress" : index === 0 && progress >= 0 ? date(order.date) : "—"}</small></li>)}</ol></div><div className={styles.safeguard}><ShieldCheckIcon /><p>This order includes high-value jewellery. Use secure packaging and ensure insurance is attached.</p><button onClick={() => open("info", "Packaging Guidelines", "Use a secure jewellery box with tamper-evident outer packaging. Photograph the contents before sealing, record package weight and retain proof of handover. Confirm insurance and signature-on-delivery with your carrier.")}>Packaging Guidelines <ArrowRightIcon /></button></div></Panel>
        <div className={styles.twoColumns}><Panel title="Returns & Refunds"><div className={styles.emptyCard}><span><ReturnBoxIcon /></span><p>{order.stage === "Returns" ? "Return requested (sample)." : "No return request yet."}<small>{order.stage === "Returns" ? "Contact support to review the sample return." : "If the customer requests a return, it will appear here."}</small></p></div></Panel><Panel title="Customer Communication" actions={<button className={styles.secondary} onClick={() => open("message", "Message to Customer")}><MailIcon />Send Message</button>}><div className={styles.emptyCard}><span><MailIcon /></span><p>{saved.detail.message ? "Message draft saved." : "No messages yet."}<small>{saved.detail.message ? "Your message has not been sent." : "Start a conversation with the customer."}</small></p></div></Panel></div>
        <Panel title="Order Timeline" actions={<select aria-label="Filter timeline events" value={timelineFilter} onChange={(e) => setTimelineFilter(e.target.value)}>{["All Events", "Order", "Payment", "Fulfillment", "Local Draft"].map((value) => <option key={value}>{value}</option>)}</select>}><ol className={styles.timeline}>{events.filter((event) => timelineFilter === "All Events" || event.kind === timelineFilter).map((event) => <li key={event.id} data-local={event.kind === "Local Draft"}><time dateTime={event.at}>{date(event.at, true)}</time><span className={styles.eventIcon}>{event.icon}</span><strong>{event.title}</strong><p>{event.detail}</p><button aria-label={`Details: ${event.title}`} onClick={() => open("info", event.title, `${date(event.at, true)}\n${event.detail}\n${event.kind === "Local Draft" ? "Saved locally in this browser session." : "Sample order timeline event."}`)}>•••</button></li>)}</ol>{!events.some((event) => timelineFilter === "All Events" || event.kind === timelineFilter) && <p className={styles.sampleNote}>No events in this category.</p>}</Panel>
      </div><aside className={styles.sideColumn}>
        <Panel title="Order Summary"><div className={styles.summaryHeading}><strong>#{order.id}</strong><Badge>{order.payment}</Badge></div><Rows values={[["Order Date", date(order.date, true)], ["Order Status", <Badge key="stage">{orderStatus}</Badge>], ["Payment Status", <Badge key="payment">{order.payment}</Badge>], ["Fulfillment Status", <Badge key="fulfill">{preparing ? "Unfulfilled" : order.fulfillment}</Badge>], ["Delivery Status", order.delivery], ["Total", <strong key="total">{money(breakdown.total)}</strong>]]} /></Panel>
        <Panel title="Customer"><div className={styles.customerHeading}><h3>{saved.detail.address.name}</h3><span className={styles.country}><OrderCountryFlag code={order.country} /></span><button className={styles.secondary} onClick={() => open("info", "Customer Profile", `${saved.detail.address.name}\nCountry: ${order.country}\nEmail: customer@example.com\nThis is a sample customer profile.`)}>View Profile <ArrowRightIcon /></button></div><p className={styles.contact}><MailIcon />customer@example.com</p><p className={styles.contact}>☎ &nbsp; Sample phone number</p><Rows values={[["Customer Since", "12 Mar 2025"], ["Total Orders", "5 (sample)"], ["Total Spent", `${money(breakdown.total + 788000)} (sample)`]]} /></Panel>
        <Panel title="Shipping Address" actions={<button className={styles.secondary} onClick={() => open("address", "Edit Shipping Address")}>✎ &nbsp; Edit</button>}><address><strong>{saved.detail.address.name}</strong><br />{saved.detail.address.street}<br />{saved.detail.address.postal} {saved.detail.address.city}<br />{saved.detail.address.country}</address>{saved.detail.activity.some((event) => event.title === "Address draft saved") && <small className={styles.localLabel}>Local address draft</small>}<h3>Billing Address</h3><p>Same as shipping address (sample)</p></Panel>
        <Panel title="Tags & Notes" actions={<button className={styles.secondary} onClick={() => open("tags", "Edit Tags & Notes")}>✎ &nbsp; Edit</button>}><div className={styles.tags}>{saved.detail.tags.map((value) => <span key={value}>{value}</span>)}<button onClick={() => open("tags", "Edit Tags & Notes")}>+ Add Tag</button></div><h4>Customer Note</h4><p>{saved.detail.customerNote || "No customer note."}</p>{saved.work?.note && <><h4>Internal Note (Draft)</h4><p>{saved.work.note}</p></>}</Panel>
        <Panel title="Risk & Fraud" actions={<Badge>{order.risk === "Low" ? "Low Risk" : `${order.risk} Risk`}</Badge>}><ul className={styles.riskList}>{[order.payment === "Paid" ? "Payment verified" : "Review payment status", "Customer verified", order.risk === "Low" ? "No unusual activity" : "Risk review required", "Shipping address matches billing"].map((text) => <li key={text}><span>✓</span>{text}</li>)}</ul>{button("View Risk Details", () => open("info", "Risk & Fraud Details", `Sample screening result: ${order.risk} risk.\nThese indicators are sample information; no live fraud screening has been performed.`))}</Panel>
        <Panel title="Quick Actions"><div className={styles.quickActions}>{button("Mark as Shipped", () => router.push(`/admin/orders/${order.id}/prepare-ship`), true)}{button("Edit Order", () => open("tags", "Edit Tags & Notes"))}{button("Send Message to Customer", () => open("message", "Message to Customer"))}{button("Request Cancellation", () => open("request", "Request Cancellation"))}<button className={styles.danger} onClick={() => open("request", "Request Refund")}>◯ &nbsp; Refund Order</button></div>{saved.detail.request && <p className={styles.sampleNote}>{saved.detail.request === "refund" ? "Refund" : "Cancellation"} draft saved · Not submitted</p>}</Panel>
        <Panel title="Need Help?" className={styles.helpCard}><HelpCircleIcon /><p>Our support team is here to help you with this order.</p>{button("View Help Center", () => open("info", "Order Help", "Review the payment status before packing. Check the shipping address, insurance and tracking details before dispatch. Contact your support team for payment disputes, refunds or cancellations."))}</Panel>
      </aside></div>
      {printMode && createPortal(<div className={styles.printSheet}><h1>SIDRA</h1><h2>{printMode === "invoice" ? "Sample Invoice" : "Sample Picking List"}</h2><p>#{order.id} · {date(order.date, true)}</p><p>{saved.detail.address.name} · {saved.detail.address.street} · {saved.detail.address.city} · {saved.detail.address.country}</p><table><thead><tr><th>Product</th><th>SKU</th><th>Quantity</th>{printMode === "invoice" && <th>Total</th>}</tr></thead><tbody>{breakdown.lines.map((item) => <tr key={item.sku}><td>{item.name}</td><td>{item.sku} · {item.variant}</td><td>{item.quantity}</td>{printMode === "invoice" && <td>{money(item.price * item.quantity)}</td>}</tr>)}</tbody></table>{printMode === "invoice" ? <Rows values={[["Subtotal", money(breakdown.subtotal)], ["Shipping", money(breakdown.shipping)], ["VAT (20%)", money(breakdown.vat)], ["Discount", money(-breakdown.discount)], ["Total", money(breakdown.total)]]} /> : <p>Warehouse: {order.location}<br />Package: Secure Premium Box<br />Picked by: ____________________ &nbsp; Date: ____________________</p>}<p>Sample document · Not a tax invoice or shipping confirmation.</p></div>, document.body)}
    </div>
    <dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="order-detail-dialog-title"><header><h2 id="order-detail-dialog-title">{heading}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header>{mode === "info" ? <><p className={styles.info}>{info}</p><button className={styles.primary} onClick={() => dialog.current?.close()}>Close</button></> : <form onSubmit={(e) => { e.preventDefault(); submit(); }}><p className={styles.sampleNote}>{mode === "request" ? "Prepare a local request draft. Refunds and cancellations require a connected order service." : mode === "message" ? "Save a message draft. No message will be sent to the customer." : "Changes are saved in this browser session as a draft."}</p>
      {mode === "address" && Object.entries(edit.address).map(([key, value]) => <label key={key}>{({ name: "Full Name", street: "Street Address", city: "City", postal: "Postal Code", country: "Country" })[key as keyof typeof edit.address]}<input required maxLength={160} value={value} onChange={(e) => setEdit({ ...edit, address: { ...edit.address, [key]: e.target.value } })} /></label>)}
      {mode === "tags" && <><div className={styles.tags}>{edit.tags.map((value) => <button type="button" aria-label={`Remove tag ${value}`} key={value} onClick={() => setEdit({ ...edit, tags: edit.tags.filter((item) => item !== value) })}>{value} ×</button>)}</div><label>Add Tag<div className={styles.addTag}><input maxLength={30} value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} /><button type="button" className={styles.secondary} onClick={addTag}>Add</button></div></label><label>Customer Note<textarea rows={4} maxLength={1000} value={edit.customerNote} onChange={(e) => setEdit({ ...edit, customerNote: e.target.value })} /></label></>}
      {mode === "fulfillment" && <><label>Carrier<input maxLength={80} value={work.carrier} onChange={(e) => setWork({ ...work, carrier: e.target.value })} /></label><label>Tracking Number<input maxLength={100} value={work.tracking} onChange={(e) => setWork({ ...work, tracking: e.target.value })} /></label><label>Internal Note<textarea rows={4} maxLength={1000} value={work.note} onChange={(e) => setWork({ ...work, note: e.target.value })} /></label><p className={styles.sampleNote}>Saving does not mark the order as shipped or notify the customer.</p></>}
      {mode === "message" && <label>Message<textarea required rows={6} maxLength={1000} value={edit.message} onChange={(e) => setEdit({ ...edit, message: e.target.value })} /></label>}
      {mode === "request" && <><Rows values={[["Order", order.id], ["Order Total", money(breakdown.total)], ["Payment", order.payment]]} /><label>Reason<textarea required rows={4} maxLength={1000} value={edit.requestNote} onChange={(e) => setEdit({ ...edit, requestNote: e.target.value })} /></label></>}
      {error && <p role="alert" className={styles.error}>{error}</p>}<footer><button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>Cancel</button><button className={styles.primary}>Save Draft</button></footer>
    </form>}</dialog>
  </SellerOnboardingFrame>;
}
