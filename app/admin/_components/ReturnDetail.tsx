"use client";

import {isApiDetailReturn,apiReturnStage,apiReturnHistory,parseApiReturnWorkspace,type CanonicalReturnEvent} from "./return-detail-api-adapter";
import {orderMoney,orderQuantity,blankOrderImage} from "./orders-api-adapter";
import {returnReference} from "./returns-api-adapter";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSellerProfile } from "./SellerSessionBoundary";
import { rejectRequestedReturn } from "@/lib/seller-workspace/commerce-actions";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, CloseIcon, HelpCircleIcon, ReturnBoxIcon, ShieldCheckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { OrderCountryFlag } from "./OrderCountryFlag";
import { storeProductImages } from "./store-product-images";
import { sampleOrders } from "./seller-orders-model";
import { parseReturnsWorkspace as parseLegacyReturnsWorkspace, RETURNS_WORKSPACE_KEY } from "./seller-returns-model";
import { emptyReturnInspection, inspectionFields, inspectionSummary, parseReturnInspection, returnDetailKey, returnResolutions, type ReturnInspection, type ReturnDetailInput } from "./return-detail-model";
import { loadShipmentFiles, saveShipmentFiles, shipmentFileIssue, type ShipmentFile } from "./prepare-shipment-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import d from "./OrderDetails.module.css";
import styles from "./ReturnDetail.module.css";

const date = (value: string | number, withTime = false) => !value || !Number.isFinite(new Date(value).getTime()) ? "—" : new Date(value).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } as const : {}), timeZone: "UTC" });
function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("sidra-returns-updated", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-returns-updated", callback); }; }
function read(id: string) { try { return JSON.stringify({ detail: sessionStorage.getItem(returnDetailKey(id)) || "", workspace: sessionStorage.getItem(RETURNS_WORKSPACE_KEY) || "" }); } catch { return ""; } }
function Panel({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children: ReactNode }) { return <section className={d.panel}><header><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{actions}</header>{children}</section>; }
function Rows({ values }: { values: [string, ReactNode][] }) { return <dl className={d.rows}>{values.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>; }

export function ReturnDetail({ item, serverEvents=[], initialError="" }: { item: ReturnDetailInput; serverEvents?:CanonicalReturnEvent[]; initialError?:string }) {
  const apiCase=isApiDetailReturn(item);
  const actor=useSellerProfile();
  const router=useRouter();
  const processing=useRef(false);
  const source=apiCase?item.source:undefined;
  const money=(value:number)=>orderMoney(value/100,apiCase?item.currency:'EUR');
  const parseReturnsWorkspace=apiCase?parseApiReturnWorkspace:parseLegacyReturnsWorkspace;
  const raw = useSyncExternalStore(subscribe, () => apiCase&&!source?"":read(item.id), () => "");
  const initial = useMemo(() => {
    try { const data = JSON.parse(raw); const parsed = parseReturnInspection(data.detail, item); const prior = parseReturnsWorkspace(data.workspace).drafts[item.id]; if (!data.detail && prior) { parsed.notes = prior.note; parsed.amount = prior.amount; parsed.checks.condition = prior.condition; if (prior.decision === "Reject Return") { parsed.resolution = "Reject Return"; parsed.issueNow = false; } } return parsed; }
    catch { return emptyReturnInspection(item); }
  }, [raw, item, parseReturnsWorkspace]);
  const [edited, setEdited] = useState<ReturnInspection | null>(null);
  const draft = edited || initial;
  const [photos, setPhotos] = useState<ShipmentFile[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [activePhoto, setActivePhoto] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const allocated = useRef<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const summary = inspectionSummary(draft, item);
  const order = apiCase?undefined:sampleOrders.find((entry) => entry.id === item.orderId);
  const requested = Date.parse(item.requested);
  const received = ["Received", "Refunded"].includes(item.status);
  const stages = ["Requested", "Approved", "In Transit", "Received", "Inspection", "Refund / Closed"];
  const stage = apiCase?apiReturnStage(item):["Refunded", "Rejected"].includes(item.status) ? 5 : received ? 4 : item.status === "In Transit" ? 2 : item.status === "Approved" ? 1 : 0;
  const history = apiCase?apiReturnHistory(serverEvents,draft.history):[
    { id: "requested", at: item.requested, title: "Return requested", text: `Customer: ${item.customer}` },
    ...(stage >= 1 && item.status !== "Rejected" ? [{ id: "approved", at: new Date(requested + 3600000).toISOString(), title: "Return approved", text: "Sample return event" }] : []),
    ...(stage >= 2 && item.status !== "Rejected" ? [{ id: "pickup", at: new Date(requested + 86400000).toISOString(), title: "Package picked up", text: item.carrier }] : []),
    ...(received ? [{ id: "received", at: new Date(requested + 2 * 86400000).toISOString(), title: "Item received at warehouse", text: item.location }] : []),
    ...(item.resolved ? [{ id: "closed", at: item.resolved, title: item.status === "Refunded" ? "Refund processed (sample)" : "Return rejected (sample)", text: item.method }] : []),
    ...draft.history.map((entry) => ({ ...entry, text: "Local draft · No action submitted" })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  useEffect(() => {
    let active = true;
    loadShipmentFiles(`return:${item.id}`).then((files) => { if (!active) return; const images = files.filter((file) => file.kind === "photo"); const map: Record<string, string> = {}; for (const file of images) { const url = URL.createObjectURL(file.blob); allocated.current.push(url); map[file.id] = url; } setPhotos(images); setUrls(map); setLoaded(true); }).catch(() => { if (active) setFeedback("Photo storage could not be opened. Reload to retry; saved photos have not been overwritten."); });
    const urlsToRevoke = allocated.current;
    return () => { active = false; urlsToRevoke.forEach((url) => URL.revokeObjectURL(url)); };
  }, [item.id]);
  function update(patch: Partial<ReturnInspection>) { setEdited({ ...draft, ...patch }); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function save(title = "Inspection draft saved") {
    const previous: { key: string; value: string | null }[] = [];
    try {
      previous.push({ key: returnDetailKey(item.id), value: sessionStorage.getItem(returnDetailKey(item.id)) }, { key: RETURNS_WORKSPACE_KEY, value: sessionStorage.getItem(RETURNS_WORKSPACE_KEY) });
      const fresh = parseReturnInspection(previous[0].value || "", item);
      const next = { ...draft, history: [{ id: crypto.randomUUID(), at: new Date().toISOString(), title }, ...fresh.history].slice(0, 30) };
      const workspace = parseReturnsWorkspace(previous[1].value || "");
      sessionStorage.setItem(returnDetailKey(item.id), JSON.stringify(next));
      sessionStorage.setItem(RETURNS_WORKSPACE_KEY, JSON.stringify({ ...workspace, drafts: { ...workspace.drafts, [item.id]: { condition: draft.checks.condition === "Not checked" ? item.condition : draft.checks.condition, decision: draft.resolution === "Reject Return" ? "Reject Return" : draft.issueNow ? "Refund" : "Review", amount: draft.amount, note: draft.notes } } }));
      setEdited(next); window.dispatchEvent(new Event("sidra-returns-updated")); setFeedback("Inspection draft saved in this browser. Return status, inventory and payment are unchanged."); return true;
    } catch { for (const entry of previous) { try { if (entry.value === null) sessionStorage.removeItem(entry.key); else sessionStorage.setItem(entry.key, entry.value); } catch { /* Leave the form open for retry. */ } } setFeedback("The draft could not be saved. Check browser storage and retry."); return false; }
  }
  async function process() {
    if (processing.current) return;
    if (summary.issues.length) { setFeedback(summary.issues.join(" ")); return; }
    if (!save("Return decision prepared")) return;
    if (!apiCase) { openInfo("Return Decision Prepared", "Your inspection and decision are saved locally. A connected return and payment service is required to process the return, update stock, issue a refund or notify the customer. No payment was issued."); return; }
    processing.current=true;
    try {
      if (!actor?.id || !source) throw new Error("The seller and return could not be verified.");
      const result=await rejectRequestedReturn(actor.id, Number(item.orderId), Number(item.id), draft);
      setFeedback(result.alreadyConfirmed ? "The service already confirms this return is rejected. No duplicate action was sent." : "The service confirms rejection of this return. No refund or inventory action was performed.");
      router.refresh();
    } catch (error) { setFeedback("Local inspection draft retained. " + (error instanceof Error ? error.message : "The return action was not confirmed.")); }
    finally { processing.current=false; }
  }
  async function upload(files: FileList | null) {
    if (!files || !loaded || busy) return;
    const incoming = Array.from(files);
    if (photos.length + incoming.length > 6) { setFeedback("Upload up to 6 inspection photos."); return; }
    const issue = incoming.map((file) => shipmentFileIssue(file, "photo")).find(Boolean);
    if (issue) { setFeedback(issue); return; }
    const added: ShipmentFile[] = incoming.map((file) => ({ id: crypto.randomUUID(), kind: "photo", name: file.name, type: file.type, size: file.size, blob: file }));
    setBusy(true);
    try { const next = [...photos, ...added]; await saveShipmentFiles(`return:${item.id}`, next); const map = { ...urls }; for (const file of added) { const url = URL.createObjectURL(file.blob); allocated.current.push(url); map[file.id] = url; } setPhotos(next); setUrls(map); setFeedback("Inspection photos saved on this device."); } catch { setFeedback("The photos could not be saved. Existing photos are unchanged."); } finally { setBusy(false); }
  }
  async function removePhoto(id: string) { if (busy) return; setBusy(true); try { const next = photos.filter((file) => file.id !== id); await saveShipmentFiles(`return:${item.id}`, next); setPhotos(next); if (urls[id]) URL.revokeObjectURL(urls[id]); if (activePhoto === id) setActivePhoto(""); } catch { setFeedback("The photo could not be removed."); } finally { setBusy(false); } }
  const badge = <span className={d.badge} data-status={apiCase?item.rawState:item.review ? "Preparing" : item.status}>{apiCase?item.rawState:item.review ? "Needs Review" : item.status}</span>;
  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="" fill unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><Link href="/admin/returns">← &nbsp; Back to Returns</Link><h1>Return Detail</h1><p>Inspect returned items, verify condition and process the return.</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></div>;
  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard activeSection="Returns" messageCount={4} headerContent={header} onNavigate={(section) => openInfo(section, "This service is not connected yet.")}>
    <div className={styles.page}><nav className={styles.stages} aria-label="Return progress">{stages.map((title, index) => <div key={title} data-complete={!apiCase&&index < stage && (item.status !== "Rejected" || index === 0)} data-current={index === stage}><span>{!apiCase&&index < stage ? "✓" : index + 1}</span><div><strong>{title}</strong><small>{apiCase?index===stage?"Current status":"—":index === 0 ? date(item.requested) : index === stage ? "Current status" : index < stage ? "Sample event" : "—"}</small></div></div>)}</nav><p className={d.sampleNote}>{apiCase ? "Return data comes from the seller service. Confirmed request rejection uses the service; other inspection decisions and uploaded photos remain local drafts." : "Sample return · Inspection decisions are local drafts. Uploaded photos stay on this device."}</p>{(feedback||initialError) && <p role="status" className={d.feedback}>{feedback||initialError}</p>}
      <div className={d.columns}><div className={d.mainColumn}>
        <Panel title="1. Return Request" description="Customer has requested a return for the following reason. Review the details and inspect the item." actions={badge}><div className={styles.request}><Image src={item.image?storeProductImages[item.image]:blankOrderImage} alt={item.product} width={94} height={94} /><div><h3>{item.product}</h3><p>{apiCase?"—":"18K Yellow Gold · Brilliant finish"}</p><p>Order: {item.orderId}</p></div><div><small>Return Reason</small><strong>{item.reason}</strong><p>Customer requested a return due to: {item.reason.toLowerCase()}.</p></div></div></Panel>
        <Panel title="2. Return Shipping & Tracking" description="Track the returned package and confirm delivery."><div className={styles.shipping}><div><small>Carrier</small><strong className={item.carrier === "DHL Express" ? d.dhl : ""}>{item.carrier}</strong></div><div><small>Tracking Number</small><button onClick={() => openInfo("Return Tracking", `${item.carrier}\n${item.tracking}\nSample tracking details. A live carrier connection is not available.`)}>{item.tracking} ↗</button></div><div><small>Insured</small><strong>{apiCase?"—":"Sample coverage"}</strong></div><div><small>Shipping Status</small><strong>{apiCase?"—":item.status === "In Transit" ? "In Transit" : received ? "Delivered" : "Awaiting handover"}</strong></div><div><small>Delivered On</small><strong>{apiCase?"—":received ? date(requested + 2 * 86400000) : "—"}</strong></div></div><ol className={styles.tracking}>{["Label Created", "Picked Up", "In Transit", "Out for Delivery", "Delivered"].map((title, index) => { const done = !apiCase&&item.status !== "Rejected" && (received || stage >= 2 && index <= 2); return <li key={title} data-complete={done}><span>{done ? "✓" : ""}</span><strong>{title}</strong><small>{apiCase?"—":done ? "Sample event" : "Pending"}</small></li>; })}</ol></Panel>
        <Panel title="3. Item Received & Inspection" description="Inspect the returned item and verify its condition, authenticity, and packaging."><div className={styles.inspection}><div className={styles.gallery}><Image className={styles.mainPhoto} src={activePhoto && urls[activePhoto] ? urls[activePhoto] : item.image?storeProductImages[item.image]:blankOrderImage} alt={activePhoto ? "Uploaded inspection photo" : `${item.product} catalogue reference`} width={440} height={330} unoptimized={Boolean(activePhoto)} /><small>{activePhoto ? "Inspection photo" : "Catalogue reference image"}</small><div className={styles.thumbnails}><button aria-label="View catalogue reference" onClick={() => setActivePhoto("")}><Image src={item.image?storeProductImages[item.image]:blankOrderImage} alt="Catalogue reference" width={60} height={60} /></button>{photos.map((file) => <button key={file.id} aria-label={`View ${file.name}`} onClick={() => setActivePhoto(file.id)}><Image src={urls[file.id]} alt={file.name} width={60} height={60} unoptimized /></button>)}</div></div><fieldset className={styles.checks}><legend>Inspection Checklist</legend>{inspectionFields.map((field) => <label key={field.key}><span>{draft.checks[field.key] !== "Not checked" ? "✓" : "○"} &nbsp; {field.label}</span><select aria-label={field.label} value={draft.checks[field.key]} onChange={(e) => update({ checks: { ...draft.checks, [field.key]: e.target.value } })}>{field.options.map((value) => <option key={value}>{value}</option>)}</select></label>)}</fieldset><div className={styles.notes}><label>Inspection Notes<textarea maxLength={1000} rows={7} value={draft.notes} onChange={(e) => update({ notes: e.target.value })} placeholder="Record condition, authenticity checks and any damage." /><small>{draft.notes.length}/1000</small></label><label className={styles.upload}>↥ &nbsp; Add Additional Photos<small>JPG, PNG, WEBP · Max 10 MB each · 6 photos</small><input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={!loaded || busy} onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} /></label><div className={styles.photoFiles}>{photos.map((file) => <div key={file.id}><span>{file.name}</span><button aria-label={`Remove ${file.name}`} disabled={busy} onClick={() => void removePhoto(file.id)}><CloseIcon /></button></div>)}</div></div></div></Panel>
        <Panel title="4. Resolution" description="Choose how to process this return based on inspection results."><div className={styles.resolutions}>{returnResolutions.map((resolution, index) => <label key={resolution} data-selected={draft.resolution === resolution}><input type="radio" name="return-resolution" checked={draft.resolution === resolution} onChange={() => update({ resolution, issueNow: resolution === "Restock Item" })} /><span>{resolution}<small>{["Return the item to inventory", "Send a replacement", "Send for repair and return", "Do not accept the return"][index]}</small></span></label>)}</div><div className={styles.resolutionFields}><label>Restock Location<select value={draft.location} onChange={(e) => update({ location: e.target.value })}><option>Main Warehouse</option><option>Istanbul Store</option></select></label><label>Add Internal Note (optional)<textarea rows={2} maxLength={500} value={draft.internalNote} onChange={(e) => update({ internalNote: e.target.value })} /><small>{draft.internalNote.length}/500</small></label></div></Panel>
        <Panel title="5. Refund" description="Set the refund amount and payment method. Prepare a full or partial refund."><div className={styles.refund}><div><small>Original Payment Method</small><p><b className={d.visa}>{apiCase?"—":"VISA"}</b> {apiCase?"—":"Visa •••• 4242"}</p></div><label>Refund Amount<input inputMode="decimal" value={draft.amount} onChange={(e) => update({ amount: e.target.value })} /><small>Maximum total {money(Math.round(item.amount * 100))}</small></label><div className={styles.switches}>{[["shipping", "Refund Shipping Cost (€20.00)"], ["deductFee", "Deduct Restocking Fee"], ["issueNow", "Issue Refund Now"]].map(([key, label]) => <label key={key}><input type="checkbox" checked={Boolean(draft[key as "shipping" | "deductFee" | "issueNow"])} onChange={(e) => update({ [key]: e.target.checked })} />{label}</label>)}{draft.deductFee && <label>Restocking Fee (€)<input aria-label="Restocking fee in euros" inputMode="decimal" value={draft.fee} onChange={(e) => update({ fee: e.target.value })} /></label>}</div></div><p className={styles.notice}>ⓘ The refund and customer notification will require a connected payment service.</p><div className={styles.actions}><Link href="/admin/returns" className={d.secondary}>← Back to Returns</Link><div><button className={d.secondary} onClick={() => save()}>Save Draft</button><button className={d.primary} disabled={busy} onClick={process}>Process Return &amp; Refund <ArrowRightIcon /></button></div></div></Panel>
        <Panel title="6. Return Timeline" description="Full history of this return request."><ol className={styles.timeline}>{history.map((event) => <li key={event.id}><time>{date(event.at, true)}</time><ReturnBoxIcon /><strong>{event.title}</strong><span>{event.text}</span><button aria-label={`Details: ${event.title}`} onClick={() => openInfo(event.title, `${date(event.at, true)}\n${event.text}`)}>•••</button></li>)}</ol></Panel>
      </div><aside className={d.sideColumn}>
        <Panel title="Return Summary" actions={badge}><Rows values={[["Return ID", apiCase?returnReference(item):item.id], ["Order Number", <Link key="order" href={`/admin/orders/${item.orderId}`}>#{item.orderId}</Link>], ["Order Date", order ? date(order.date, true) : "—"], ["Return Requested", date(item.requested, true)], ["Item Received", apiCase?"—":received ? date(requested + 2 * 86400000, true) : "Not received"], ["Customer", <span key="customer">{item.customer} {item.country?<OrderCountryFlag code={item.country} />:null}</span>], ["Total Items", apiCase?orderQuantity(item.quantity):"1"], ["Claim Amount", <strong key="claim">{money(Math.round(item.amount * 100))}</strong>]]} /></Panel>
        <Panel title="Inspection Status"><div className={styles.readiness}><div style={{ background: `conic-gradient(#009d70 ${summary.count * 72}deg, #e5efec 0deg)` }}><strong>{summary.count}/5</strong></div><p>Inspection in progress.<br />Complete all checks to prepare the return.</p></div><ul className={styles.statusList}>{["Item condition", "Stone verification", "Metal verification", "Certificate check", "Packaging check"].map((label, index) => <li key={label} data-complete={summary.groups[index]}><span>{summary.groups[index] ? "✓" : "○"}</span>{label}</li>)}<li><span>○</span>Final decision</li></ul></Panel>
        <Panel title="High-Value Jewellery Checks"><ul className={styles.statusList}>{["Certificate of authenticity", "Stone grading report", "Metal purity verification", "Serial number / hallmark check", "Tamper-evident packaging"].map((label, index) => <li key={label} data-complete={[draft.checks.certificate === "Pass", draft.checks.stone === "Pass", draft.checks.metal === "Pass", false, draft.checks.tamper === "None"][index]}><ShieldCheckIcon />{label}</li>)}</ul><p className={d.sampleNote}>Confirm serial numbers and hallmarks in your inspection notes.</p></Panel>
        <Panel title="Financial Summary"><Rows values={[["Original Order Amount", apiCase?"—":money(Math.round((order?.total || item.amount) * 100))], ["Original Shipping", apiCase?"—":money(2000)], ["Refund Amount", apiCase?"—":draft.issueNow ? money(summary.amount) : "Not requested"], ["Shipping Refund", apiCase?"—":draft.issueNow ? money(summary.shipping) : "—"], ["Restocking Fee", apiCase?"—":draft.issueNow ? money(summary.fee) : "—"], ["Total Refund", <strong key="total">{apiCase?"—":draft.issueNow ? money(summary.total) : money(0)}</strong>]]} /></Panel>
        <Panel title="Customer Information"><h3>{item.customer} {item.country?<OrderCountryFlag code={item.country} />:null}</h3><p>✉ &nbsp; {apiCase?"—":"customer@example.com"}</p><p>Sample customer information</p><button className={d.secondary} onClick={() => openInfo("Customer Profile", `${item.customer}\nCountry: ${item.country}\nCustomer information is sample data.`)}>View Profile <ArrowRightIcon /></button></Panel>
        <Panel title="Product Information"><div className={styles.product}><Image src={item.image?storeProductImages[item.image]:blankOrderImage} alt={item.product} width={62} height={62} /><div><strong>{item.product}</strong><small>Catalogue reference</small><Link href="/admin/products">View Products →</Link></div></div></Panel>
        <Panel title="Important Actions"><p className={styles.important}>ⓘ Complete inspection and prepare a decision.</p><p className={styles.important}>ⓘ Notify the customer after the return is processed.</p></Panel>
        <Panel title="Need Help?"><HelpCircleIcon /><p>Our support team is here to help you with this return.</p><button className={d.secondary} onClick={() => openInfo("Return Help", "Inspect the returned item, document its condition and select a resolution. Refunds, inventory updates and customer notifications require connected services.")}>View Help Center →</button></Panel>
      </aside></div></div><dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="return-detail-info-title"><header><h2 id="return-detail-info-title">{info.title}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button className={d.primary} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
