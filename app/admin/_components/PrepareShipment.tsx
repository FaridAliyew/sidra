"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSellerProfile } from "./SellerSessionBoundary";
import { saveShipmentServerDraft, shipPreparedOrder } from "@/lib/seller-workspace/commerce-actions";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, ChevronDownIcon, CloseIcon, HelpCircleIcon, ShieldCheckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { storeProductImages } from "./store-product-images";
import { orderBreakdown, type DetailOrderInput } from "./order-detail-model";
import { isApiDetailOrder, parseApiOrderWorkspace } from "./order-detail-api-adapter";
import { blankOrderImage, orderMoney, orderDate } from "./orders-api-adapter";
import { useAdminApiResource } from "./admin-api-data";
import { shipmentDraftFromApi, type ShipmentWorkflow } from "./shipment-api-data";
import { ORDERS_WORKSPACE_KEY, parseOrdersWorkspace } from "./seller-orders-model";
import { emptyShipment, loadShipmentFiles, packingChecks, parseShipment, saveShipmentFiles, shipmentCarriers, shipmentFileIssue, shipmentKey, shipmentReadiness, type ShipmentDraft, type ShipmentFile } from "./prepare-shipment-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import detail from "./OrderDetails.module.css";
import styles from "./PrepareShipment.module.css";

const stages = ["Pick Items", "Verify & Package", "Carrier & Coverage", "Documents & Evidence", "Handover & Tracking", "Mark Shipped"];
const shortStages = ["Items", "Package", "Carrier", "Documents", "Tracking", "Ship"];
const money = (value: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(value);
const date = (value: string | number) => new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("sidra-orders-updated", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-orders-updated", callback); }; }
function screenSubscribe(callback: () => void) { const media = window.matchMedia("(max-width: 1000px)"); media.addEventListener("change", callback); return () => media.removeEventListener("change", callback); }
function read(id: string) { try { return JSON.stringify({ shipment: sessionStorage.getItem(shipmentKey(id)) || "", work: sessionStorage.getItem(ORDERS_WORKSPACE_KEY) || "" }); } catch { return ""; } }
function Badge({ children }: { children: ReactNode }) { return <span className={styles.badge} data-status={String(children)}>{children}</span>; }

export function PrepareShipment({ order, initialError = "" }: { order: DetailOrderInput; initialError?: string }) {
  const api = isApiDetailOrder(order);
  const actor = useSellerProfile();
  const router = useRouter();
  const saving = useRef(false);
  const workflow = useAdminApiResource<ShipmentWorkflow>("workflow", { sellerOrderId: order.id }, api && Boolean(order.source));
  const declaredCurrency = workflow.data?.declaredCurrency;
  const serviceFeedback = workflow.error || (workflow.data?.missingRequiredGates?.length ? "Service shipment requirements: " + workflow.data.missingRequiredGates.join(", ") + ". Local files and checks do not confirm these gates." : "");
  const displayMoney = (value: number) => api ? orderMoney(value, order.currency) : money(value);
  const displayDate = (value: string | number) => api ? (typeof value === "string" ? orderDate(value) : "—") : date(value);
  const raw = useSyncExternalStore(subscribe, () => read(order.id), () => "");
  const narrow = useSyncExternalStore(screenSubscribe, () => window.matchMedia("(max-width: 1000px)").matches, () => false);
  const saved = useMemo(() => {
    try { const parsed = JSON.parse(raw); const initial = api ? shipmentDraftFromApi(parsed.shipment, order, workflow.data) : parseShipment(parsed.shipment, order); const work = (api ? parseApiOrderWorkspace(parsed.work) : parseOrdersWorkspace(parsed.work)).drafts[order.id]; if (work) { initial.tracking = work.tracking; initial.carrier = shipmentCarriers.find((c) => c.name === work.carrier)?.id || initial.carrier; } return initial; }
    catch { return emptyShipment(order); }
  }, [raw, order, api, workflow.data]);
  const [edited, setEdited] = useState<ShipmentDraft | null>(null);
  const draft = edited || saved;
  const [files, setFiles] = useState<ShipmentFile[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [current, setCurrent] = useState(1);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [info, setInfo] = useState({ title: "", text: "" });
  const [printing, setPrinting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const objectURLs = useRef<string[]>([]);
  const currencyFeedback = api && draft.declared && draft.declaredCurrency !== declaredCurrency
    ? "Your saved declared value uses " + (draft.declaredCurrency || "an unknown unit") + ". Enter the value in the service currency (" + (declaredCurrency || "currently unavailable") + "). The saved amount has not been converted." : "";
  const readiness = shipmentReadiness(order, draft, files, declaredCurrency);
  const lines = orderBreakdown(order).lines;
  const carrier = shipmentCarriers.find((item) => item.id === draft.carrier);

  useEffect(() => {
    let active = true;
    loadShipmentFiles(order.id).then((savedFiles) => {
      if (!active) return;
      const map: Record<string, string> = {};
      for (const file of savedFiles) { const url = URL.createObjectURL(file.blob); objectURLs.current.push(url); map[file.id] = url; }
      setFiles(savedFiles); setUrls(map); setLoaded(true);
    }).catch(() => { if (active) setFeedback("Evidence storage could not be opened. Reload to retry; existing files have not been overwritten."); });
    const allocated = objectURLs.current;
    return () => { active = false; allocated.forEach((url) => URL.revokeObjectURL(url)); };
  }, [order.id]);
  useEffect(() => { const clear = () => setPrinting(false); window.addEventListener("afterprint", clear); return () => window.removeEventListener("afterprint", clear); }, []);
  useEffect(() => { if (!printing) return; const timer = setTimeout(() => window.print(), 100); return () => clearTimeout(timer); }, [printing]);
  function update(patch: Partial<ShipmentDraft>) { setEdited({ ...draft, ...patch }); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function go(step: number) { if (step === 6) { finish(); return; } setCurrent(step); setExpanded((value) => ({ ...value, [step]: true })); requestAnimationFrame(() => document.getElementById(`shipment-step-${step}`)?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  function saveLocalDraft() {
    const previous: { key: string; value: string | null }[] = [];
    try {
      previous.push({ key: shipmentKey(order.id), value: sessionStorage.getItem(shipmentKey(order.id)) }, { key: ORDERS_WORKSPACE_KEY, value: sessionStorage.getItem(ORDERS_WORKSPACE_KEY) });
      const workspace = (api ? parseApiOrderWorkspace : parseOrdersWorkspace)(previous[1].value || "");
      const priorWork = workspace.drafts[order.id] || { note: "", carrier: "", tracking: "" };
      sessionStorage.setItem(shipmentKey(order.id), JSON.stringify(draft));
      sessionStorage.setItem(ORDERS_WORKSPACE_KEY, JSON.stringify({ ...workspace, drafts: { ...workspace.drafts, [order.id]: { ...priorWork, carrier: carrier?.name || "", tracking: draft.tracking } } }));
      window.dispatchEvent(new Event("sidra-orders-updated"));
      setFeedback("Shipment draft saved in this browser. Uploaded evidence is stored on this device.");
      return true;
    } catch {
      for (const item of previous) { try { if (item.value === null) sessionStorage.removeItem(item.key); else sessionStorage.setItem(item.key, item.value); } catch { /* Keep the editor available for retry. */ } }
      setFeedback("The draft could not be saved. Check browser storage and try again."); return false;
    }
  }
  async function save() {
    if (saving.current || !saveLocalDraft() || !api) return;
    saving.current = true;
    try {
      if (!actor?.id || !order.source) throw new Error("The seller/order could not be verified.");
      const result = await saveShipmentServerDraft(actor.id, Number(order.id), draft, carrier?.name || "");
      setFeedback("Local draft retained. " + (result.confirmed.length ? "Service confirmed: " + result.confirmed.join(", ") + ". " : "") + result.gaps.join(" ") + " No shipment was sent.");
      workflow.refresh();
    } catch (error) { setFeedback("Local draft retained. " + (error instanceof Error ? error.message : "Server saving was not confirmed.")); }
    finally { saving.current = false; }
  }
  async function finish() {
    if (saving.current) return;
    if (api) {
      if (!loaded || busy) { setFeedback("Wait for evidence storage to finish loading."); return; }
      if (!draft.coverage || !draft.checks.every(Boolean)) { setFeedback("Confirm coverage and all packing checks before shipping."); return; }
      if (!saveLocalDraft()) return;
      saving.current = true;
      try {
        if (!actor?.id || !order.source) throw new Error("The seller/order could not be verified.");
        const result = await shipPreparedOrder(actor.id, Number(order.id), draft, carrier?.name || "", files.length > 0);
        setFeedback(result.alreadyConfirmed ? "The service already confirms this order is shipped or delivered. No duplicate shipment was sent." : "The service confirms this order is shipped.");
        workflow.refresh(); router.refresh();
      } catch (error) { setFeedback(error instanceof Error ? error.message : "Shipping was not confirmed. Re-read before retrying."); }
      finally { saving.current = false; }
      return;
    }

    if (!loaded || busy) { setFeedback("Wait for evidence storage to finish loading."); return; }
    const missing = readiness.criteria.filter((item) => !item.complete);
    if (missing.length) { setFeedback(`Complete: ${missing.map((item) => item.label).join(", ")}.`); go(missing[0].step); return; }
    if (!readiness.ready) { setFeedback("Only paid, unfulfilled or processing orders can be prepared for shipment."); return; }
    if (saveLocalDraft()) openInfo("Shipment Ready for Submission", "Your shipment draft is complete and saved locally. A connected shipping service is required to mark this order as shipped and notify the buyer. The order status has not been changed.");
  }
  async function upload(selected: FileList | null, kind: ShipmentFile["kind"]) {
    if (!selected || !loaded || busy) return;
    const incoming = Array.from(selected);
    const issue = incoming.map((file) => shipmentFileIssue(file, kind)).find(Boolean);
    if (issue) { setFeedback(issue); return; }
    if (kind === "photo" && incoming.length + files.filter((f) => f.kind === "photo").length > 4 || kind !== "photo" && incoming.length > 1) { setFeedback("Upload up to 4 package photos and one file per document category."); return; }
    const added: ShipmentFile[] = incoming.map((file) => ({ id: crypto.randomUUID(), kind, name: file.name, type: file.type, size: file.size, blob: file }));
    const next = [...(kind === "photo" ? files : files.filter((file) => file.kind !== kind)), ...added];
    setBusy(true);
    try {
      await saveShipmentFiles(order.id, next);
      const map = { ...urls };
      for (const file of added) { const url = URL.createObjectURL(file.blob); objectURLs.current.push(url); map[file.id] = url; }
      setFiles(next); setUrls(map); setFeedback("Evidence saved on this device.");
    } catch { setFeedback("The files could not be saved. Existing evidence is unchanged."); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (busy) return; setBusy(true);
    try { const next = files.filter((file) => file.id !== id); await saveShipmentFiles(order.id, next); setFiles(next); if (urls[id]) URL.revokeObjectURL(urls[id]); setFeedback("Evidence removed from this device."); }
    catch { setFeedback("The file could not be removed. Please retry."); }
    finally { setBusy(false); }
  }
  function uploadField(kind: ShipmentFile["kind"], label: string) {
    const existing = files.filter((file) => file.kind === kind);
    return <div className={styles.uploadGroup}><label className={styles.upload}><span>↥</span>{label}<input type="file" multiple={kind === "photo"} accept={kind === "photo" ? "image/jpeg,image/png,image/webp" : ".pdf,.jpg,.jpeg,.png,.webp"} disabled={!loaded || busy} onChange={(e) => { void upload(e.target.files, kind); e.target.value = ""; }} /></label>{existing.map((file) => <div key={file.id} className={styles.file}>{file.type.startsWith("image/") && urls[file.id] && <Image src={urls[file.id]} alt={file.name} width={66} height={70} unoptimized />}<a href={urls[file.id]} download={file.name}>{file.name}<small>{(file.size / 1024).toFixed(0)} KB</small></a><button type="button" disabled={busy} aria-label={`Remove ${file.name}`} onClick={() => void remove(file.id)}><CloseIcon /></button></div>)}</div>;
  }
  function section(step: number, title: string, summary: string, children: ReactNode, complete: boolean) {
    return <section className={styles.section} id={`shipment-step-${step}`}><button className={styles.sectionHeading} aria-expanded={expanded[step] ?? (narrow ? step === 1 : step <= 3)} aria-controls={`shipment-content-${step}`} onClick={() => { setExpanded((value) => ({ ...value, [step]: !(value[step] ?? (narrow ? step === 1 : step <= 3)) })); setCurrent(step); }}><span><h2>{step}. {title}</h2><small>{summary}</small></span><span className={styles.sectionState}>{complete && <b>✓</b>}<ChevronDownIcon /></span></button><div id={`shipment-content-${step}`} hidden={!(expanded[step] ?? (narrow ? step === 1 : step <= 3))} className={styles.sectionBody}>{children}</div></section>;
  }
  function field(label: string, key: "weight" | "length" | "width" | "height" | "declared" | "seal" | "tracking" | "pickup", type = "text") { return <label>{label}<span className={styles.required}> *</span><input type={type} inputMode={type === "text" && !["seal", "tracking"].includes(key) ? "decimal" : undefined} maxLength={100} value={api && key === "declared" && (draft.declaredCurrency || "") !== (declaredCurrency || "") ? "" : draft[key]} onChange={(event) => update({ [key]: event.target.value, ...(api && key === "declared" ? { declaredCurrency: declaredCurrency || "" } : {}) })} /></label>; }
  function readinessCard(title: string) {
    return <section className={styles.readiness}><h2>{title}</h2><div className={styles.readinessTop}><div className={styles.donut} style={{ background: `conic-gradient(#9c5c15 ${readiness.count / 7 * 360}deg, #e8e8e7 0deg)` }}><strong>{readiness.count}/7</strong></div><div><h3>{readiness.count === 7 ? "Ready to submit" : readiness.count >= 5 ? "Almost ready" : "In progress"}</h3><p>Complete the remaining items to prepare your shipment.</p></div></div><ul>{readiness.criteria.map((item) => <li key={item.label}><button onClick={() => go(item.step)}><span data-complete={item.complete}>{item.complete ? "✓" : "↑"}</span>{item.label}{!item.complete && <em>Pending</em>}</button></li>)}</ul></section>;
  }
  const header = <><div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="" fill unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><nav><Link href="/admin/orders">Orders</Link> › <Link href={`/admin/orders/${order.id}`}>Order Details</Link> › <span>Prepare &amp; Ship</span></nav><h1>Prepare &amp; Ship Order</h1><p>Pack your items securely, select a carrier, upload shipping documents and hand over the package.</p><p className={base.signature}>Safe<br />Jewellery<br />Trusted<br />Together</p></div><div className={styles.orderBar}><div><strong>Order #{order.id}</strong><small>{displayDate(order.date)}</small></div><div><small>Buyer</small><strong>{order.customer}</strong><small>{order.country}</small></div><div><small>Payment Status</small><Badge>{order.payment}</Badge></div><div><small>Fulfillment Status</small><Badge>{["Unfulfilled", "Processing"].includes(order.stage) ? "Preparing" : order.stage}</Badge></div><div><small>Order Value</small><strong>{displayMoney(order.total)}</strong></div><div><small>Target Ship Date</small><strong>{api ? "—" : displayDate(Date.parse(order.date) + 2 * 86400000)}</strong></div></div><nav className={styles.steps} aria-label="Shipment stages">{stages.map((stage, index) => <button key={stage} aria-current={current === index + 1 ? "step" : undefined} onClick={() => go(index + 1)}><span>{index + 1}</span><b>{stage}</b><small>{shortStages[index]}</small></button>)}</nav></>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" review dashboard activeSection="Orders" headerContent={header} onNavigate={(title) => openInfo(title, "This service is not connected yet.")}>
    <div className={styles.page}><p className={styles.sampleNote}>{api ? "Order data comes from the seller service. Supported draft fields and shipping use the service when confirmed. Carrier quotes and local evidence are not service confirmations." : "Sample order · Carrier prices are sample quotes. Uploaded files stay on this device; shipment status is unchanged."}</p>{(feedback || initialError || currencyFeedback || serviceFeedback) && <p role="status" className={styles.feedback}>{feedback || initialError || currencyFeedback || serviceFeedback}</p>}
      <div className={styles.columns}><div className={styles.mainColumn}>
        {section(1, narrow ? `Order Items (${order.items})` : "Pick Items for Shipment", "Select the items in this order and confirm quantities.", <div className={styles.items}><div className={styles.itemHeader}><span>Product</span><span>SKU / Variant</span><span>Qty</span><span>Stock Status</span></div>{lines.map((line) => <div className={styles.item} key={line.sku}><div><Image src={line.image ? storeProductImages[line.image] : blankOrderImage} alt={line.name} width={60} height={60} /><span><strong>{line.name}</strong><small>{line.description}</small><small>SKU: {line.sku}</small></span></div><span>{line.variant}<small>{line.sku}</small></span><input type="number" min={0} max={line.quantity} step={1} aria-label={`Picked quantity for ${line.name}`} value={draft.quantities[line.sku] || ""} onChange={(e) => update({ quantities: { ...draft.quantities, [line.sku]: e.target.value } })} /><span className={styles.reserved}>{api ? "—" : "✓ Reserved"}<small>{api ? "Reservation status unavailable" : `(${line.quantity} units · sample)`}</small></span></div>)}</div>, readiness.criteria[0].complete)}
        {section(2, narrow ? "Package Details" : "Verify & Package", "Prepare a secure package suitable for high-value jewellery.", <><div className={styles.packageGrid}><div className={styles.packageFields}><label>Package Type<span className={styles.required}> *</span><select value={draft.packageType} onChange={(e) => update({ packageType: e.target.value })}>{["Tamper-evident box", "Secure premium box", "Insured parcel"].map((type) => <option key={type}>{type}</option>)}</select></label>{field("Weight (kg)", "weight")}<fieldset><legend>Dimensions (cm)<span className={styles.required}> *</span></legend><div className={styles.dimensions}>{(["length", "width", "height"] as const).map((key) => <input aria-label={`Package ${key} in cm`} key={key} inputMode="decimal" value={draft[key]} onChange={(e) => update({ [key]: e.target.value })} />)}</div><small>L × W × H</small></fieldset>{field(api ? declaredCurrency ? "Declared Value (" + declaredCurrency + ")" : "Declared Value" : "Declared Value (€)", "declared")}{field("Tamper-evident Seal ID", "seal")}</div><div><h4>Package Photos<span className={styles.required}> *</span></h4>{uploadField("photo", "Upload Photos")}</div></div><fieldset className={styles.checklist}><legend>Packing Checklist</legend>{packingChecks.map((check, index) => <label key={check}><input type="checkbox" checked={draft.checks[index]} onChange={(e) => update({ checks: draft.checks.map((value, slot) => slot === index ? e.target.checked : value) })} />{check}</label>)}<p className={styles.photoStatus} data-complete={files.some((f) => f.kind === "photo")}>{files.some((f) => f.kind === "photo") ? "✓" : "○"} Package photos uploaded</p></fieldset></>, readiness.criteria[1].complete && readiness.criteria[2].complete)}
        {section(3, "Carrier & Coverage", "Select an appropriate service and confirm coverage with the carrier.", <><div className={styles.carriers}>{shipmentCarriers.map((item) => <label key={item.id} data-selected={draft.carrier === item.id}><input type="radio" name="shipment-carrier" checked={draft.carrier === item.id} onChange={() => update({ carrier: item.id, coverage: false })} /><span><strong>{item.name}</strong><span>{item.service}</span><small>{item.days}</small><b>₺ {item.quote}</b></span></label>)}</div><div className={styles.carrierNote}><HelpCircleIcon /><p>Confirm precious-metal acceptance, destination eligibility, insurance limits and the final quote directly with your selected carrier.</p></div><label className={styles.coverageCheck}><input type="checkbox" checked={draft.coverage} onChange={(e) => update({ coverage: e.target.checked })} />I confirmed that the selected service covers this destination and the declared value.</label></>, readiness.criteria[3].complete)}
        {section(4, "Documents & Evidence", `${files.filter((f) => ["invoice", "packing", "insurance"].includes(f.kind)).length} documents uploaded`, <div className={styles.documents}><div><h4>Invoice *</h4>{uploadField("invoice", "Upload Invoice")}</div><div><h4>Packing List (Optional)</h4>{uploadField("packing", "Upload Packing List")}</div><div><h4>Insurance Certificate (Optional)</h4>{uploadField("insurance", "Upload Insurance")}</div><p className={styles.sampleNote}>PDF, JPG, PNG or WEBP · Maximum 10 MB per file</p></div>, readiness.criteria[4].complete)}
        {section(5, "Handover & Tracking", draft.tracking ? `Tracking: ${draft.tracking}` : "Upload carrier acceptance proof and tracking number.", <div className={styles.handover}><div><h4>Pickup / Acceptance Proof *</h4>{uploadField("acceptance", "Upload Proof")}</div><div>{field("Pickup Date & Time (local)", "pickup", "datetime-local")}{field("Tracking Number", "tracking")}</div></div>, readiness.criteria[5].complete && readiness.criteria[6].complete)}
        <div className={styles.mobileReadiness}>{readinessCard("Shipment Readiness")}</div>
      </div><aside className={styles.sideColumn}>{readinessCard("Shipment Readiness")}<div className={styles.coverageCard}>{readinessCard("Coverage Verification")}</div><div className={styles.guidance}><ShieldCheckIcon /><p>Secure the package and retain proof of carrier handover before submitting shipment details.</p></div></aside></div>
      <footer className={styles.actions}><button className={detail.secondary} onClick={() => openInfo("Contact Support", "Contact your seller support team for help with this order. Support messaging is not connected yet.")}>Contact Support</button><div><button className={detail.secondary} onClick={save}>Save Draft</button><button className={detail.secondary} onClick={() => printing ? window.print() : setPrinting(true)}>▧ &nbsp; Print Documents</button><button className={detail.primary} disabled={busy} onClick={finish}>Mark as Shipped <ArrowRightIcon /></button></div></footer>
      {printing && createPortal(<div className={detail.printSheet}><h1>SIDRA · Shipment Draft</h1><h2>Order #{order.id}</h2><p>Buyer: {order.customer} · Order value: {displayMoney(order.total)}</p><table><thead><tr><th>Product</th><th>SKU</th><th>Picked</th></tr></thead><tbody>{lines.map((line) => <tr key={line.sku}><td>{line.name}</td><td>{line.sku}</td><td>{draft.quantities[line.sku]} / {line.quantity}</td></tr>)}</tbody></table><p>Package: {draft.packageType} · {draft.weight} kg · {draft.length} × {draft.width} × {draft.height} cm</p><p>Seal: {draft.seal || "Not set"} · Declared value: {api ? draft.declared.trim() ? orderMoney(Number(draft.declared), draft.declaredCurrency) : "—" : money(Number(draft.declared) || 0)}</p><p>Carrier: {carrier?.name || "Not selected"} · Tracking: {draft.tracking || "Not set"}</p><p>Evidence files: {files.map((f) => f.name).join(", ") || "None"}</p><p>Local shipment draft · Not a shipping label or carrier acceptance confirmation.</p></div>, document.body)}
    </div><dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="shipment-info-title"><header><h2 id="shipment-info-title">{info.title}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button className={detail.primary} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
