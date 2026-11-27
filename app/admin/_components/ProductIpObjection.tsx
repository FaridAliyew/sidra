"use client";

import Image from "next/image";
import Link from "next/link";
import { useAdminApiResource } from "./admin-api-data";
import { useCaseListing, uniqueIpCase, ipCaseDisplay, caseText, type IpCase } from "./product-case-api";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CloseIcon, ShieldCheckIcon, HelpCircleIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { CATALOG_KEY, readCatalog } from "./seller-products-model";
import { PRODUCT_DRAFTS_KEY, parseProductDrafts } from "./seller-dashboard-model";
import { loadProductMedia } from "./product-media-model";
import { storeProductImages } from "./store-product-images";
import { loadShipmentFiles, saveShipmentFiles, shipmentFileIssue, type ShipmentFile } from "./prepare-shipment-model";
import { ipEvidence, ipObjectionIssues, ipObjectionKey, parseIpObjection, type IpObjectionDraft } from "./product-ip-objection-model";
import base from "./AddProductBasic.module.css";
import common from "./IdentityVerification.module.css";
import styles from "./ProductIpObjection.module.css";

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-products-updated", "sidra-product-draft", "sidra-ip-objection-updated"];
  events.forEach((event) => window.addEventListener(event, callback));
  return () => events.forEach((event) => window.removeEventListener(event, callback));
}
function snapshot(productId: string) {
  try { return JSON.stringify([sessionStorage.getItem(CATALOG_KEY) || "", sessionStorage.getItem(PRODUCT_DRAFTS_KEY) || "", sessionStorage.getItem(ipObjectionKey(productId)) || ""]); } catch { return '["","",""]'; }
}
function compactSubscribe(callback: () => void) {
  const query = window.matchMedia("(max-width: 1000px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
export function ProductIpObjection({ productId }: { productId: string }) {
  const canonical = useCaseListing(productId);
  const complaints = useAdminApiResource<IpCase[]>("ipComplaints", {}, Boolean(canonical.listing));
  const match = uniqueIpCase(Array.isArray(complaints.data) ? complaints.data : null, canonical.listing?.id, canonical.actor);
  const caseResource = useAdminApiResource<IpCase>("ipComplaint", { complaintId: match.selected?.id || 0 }, Boolean(match.selected));
  const complaint = caseResource.data?.id === match.selected?.id && caseResource.data?.sellerId === canonical.actor && caseResource.data?.listingId === canonical.listing?.id ? caseResource.data : null;
  const serviceError = canonical.error || complaints.error || caseResource.error || (match.ambiguous ? "Multiple complaints match this listing; the existing product route does not identify which complaint to open." : canonical.listing && !complaints.loading && !match.selected ? "No complaint was returned for this listing." : "");
  const raw = useSyncExternalStore(subscribe, () => snapshot(productId), () => '["","",""]');
  const [catalog, productDrafts, stored] = useMemo(() => JSON.parse(raw) as string[], [raw]);
  const localProduct = useMemo(() => readCatalog(catalog, parseProductDrafts(productDrafts)).products.find((entry) => entry.id === productId), [catalog, productDrafts, productId]);
  const saved = useMemo(() => parseIpObjection(stored), [stored]);
  const product = canonical.listing ? { ...localProduct, name: canonical.listing.name, sku: canonical.listing.skus?.length === 1 ? canonical.listing.skus[0].skuCode || "Unavailable" : "Unavailable", category: canonical.listing.categoryId ? String(canonical.listing.categoryId) : "Unavailable", image: "" } : localProduct;
  const display = ipCaseDisplay(complaint, saved.savedAt);
  const complaintDetails = display.details;
  const timeline = display.timeline;
  const [edited, setEdited] = useState<IpObjectionDraft | null>(null);
  const draft = edited ?? saved;
  const compact = useSyncExternalStore(compactSubscribe, () => window.matchMedia("(max-width: 1000px)").matches, () => false);
  const [files, setFiles] = useState<ShipmentFile[]>([]);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [cover, setCover] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const mutation = useRef(false);
  const fileKey = `ip-objection:${productId}`;
  const editUrl = `/admin/products/${encodeURIComponent(productId)}/edit`;

  useEffect(() => {
    let active = true;
    loadShipmentFiles(fileKey).then((value) => { if (active) { setFiles(value.filter((file) => ipEvidence.some((entry) => entry.kind === file.kind))); setReady(true); } }).catch(() => { if (active) setFeedback("Document storage could not be opened. Retry loading documents before uploading."); });
    return () => { active = false; };
  }, [fileKey, attempt]);
  useEffect(() => {
    let active = true;
    let url = "";
    loadProductMedia(productId).then((assets) => { const image = assets.find((asset) => asset.kind === "image"); if (active && image) { url = URL.createObjectURL(image.blob); setCover(url); } }).catch(() => {});
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [productId]);
  function update(patch: Partial<IpObjectionDraft>) { setEdited({ ...draft, ...patch }); }
  function open(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function save(submit = false) {
    if (busy || !ready) { setFeedback("Wait for document storage to finish loading."); return; }
    const issues = submit ? ipObjectionIssues(draft, files) : [];
    setErrors(issues);
    if (issues.length) { setTimeout(() => document.getElementById("ip-objection-errors")?.focus(), 0); return; }
    try {
      const next = { ...draft, savedAt: new Date().toISOString() };
      sessionStorage.setItem(ipObjectionKey(productId), JSON.stringify(next));
      setEdited(next);
      window.dispatchEvent(new Event("sidra-ip-objection-updated"));
      setFeedback("Objection draft saved in this browser.");
      if (submit) open("Objection prepared", "Your explanation and supporting documents are saved locally. The durable server reference for the selected evidence files is not confirmed by the reviewed upload contract. No objection or evidence has been submitted, and the product status has not changed.");
    } catch { setFeedback("The draft could not be saved. Check browser storage and retry."); }
  }
  async function upload(selected: FileList | null, kind: ShipmentFile["kind"]) {
    if (!selected?.length || !ready || mutation.current) return;
    const incoming = Array.from(selected);
    const issue = incoming.map((file) => shipmentFileIssue(file, kind)).find(Boolean);
    if (issue || files.length + incoming.length > 12) { setFeedback(issue || "Upload up to 12 documents in total."); return; }
    mutation.current = true;
    setBusy(true);
    try {
      const next = [...files, ...incoming.map((file): ShipmentFile => ({ id: crypto.randomUUID(), kind, name: file.name, size: file.size, type: file.type, blob: file }))];
      await saveShipmentFiles(fileKey, next);
      setFiles(next);
      setFeedback("Supporting documents saved on this device.");
    } catch { setFeedback("Documents could not be saved. Please retry."); }
    finally { mutation.current = false; setBusy(false); }
  }
  async function remove(id: string) {
    if (mutation.current || !ready) return;
    mutation.current = true;
    setBusy(true);
    try { const next = files.filter((file) => file.id !== id); await saveShipmentFiles(fileKey, next); setFiles(next); } catch { setFeedback("The document could not be removed."); } finally { mutation.current = false; setBusy(false); }
  }
  function download(file: ShipmentFile) { const url = URL.createObjectURL(file.blob); const link = document.createElement("a"); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="" fill unoptimized sizes="100vw" /><nav><Link href="/admin/products">Products</Link> &rsaquo; <Link href={editUrl}>{product?.name || "Product"}</Link> &rsaquo; IP Complaint / Objection</nav><h1>IP Complaint / Objection</h1><p>Review the complaint, upload supporting evidence and submit your objection.</p><p className={base.signature}>Protect<br />Original Design<br />Build Trust<br />Together</p></div>;
  return <SellerOnboardingFrame current={0} completed={[]} review dashboard activeSection="Products" businessName="Lumea Jewellery" headerContent={header} onNavigate={(title) => open(title, "This service is not connected yet.")}>
    {!product ? <section className={styles.card}><h2>Product not found</h2><p>This product is unavailable in the current browser catalogue.</p><Link href="/admin/products">Back to Products</Link></section> : <div className={styles.page}>
      <section className={styles.product}>{cover || product.image ? <Image src={cover || storeProductImages[product.image as keyof typeof storeProductImages]} alt={product.name} width={112} height={88} unoptimized /> : <div className={styles.noImage}>No image</div>}<div><h2>{product.name}</h2><p>SKU: {product.sku}<br />Product ID: #{canonical.listing?.id || productId}<br />Category: {product.category}</p></div><div className={styles.restricted}><strong><svg width="12" height="14" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="7" width="10" height="9" rx="1" /><path d="M5 7V5a3 3 0 0 1 6 0v2M8 10v3" /></svg> {caseText(complaint?.status)}</strong><small>{display.visibility}</small></div><dl><dt>Complaint Reference</dt><dd>{display.reference}</dd><dt>Restricted on</dt><dd>{display.restrictedAt}</dd></dl></section>
      <p className={styles.sample}>Complaint details come from the seller service when the listing identity and a unique case are verified. Evidence and objections remain local drafts.</p>
      {(feedback || serviceError) && <p className={styles.feedback} role="status">{feedback || serviceError}</p>}
      {!ready && <button className={styles.secondary} onClick={() => setAttempt((value) => value + 1)}>Retry loading documents</button>}
      <div className={styles.layout}><div className={styles.content}>
        <details open className={`${styles.card} ${styles.complaint}`}><summary><span className={styles.warning}>△</span> Complaint Details</summary><div className={styles.complaintBody}><dl>{complaintDetails.map(([label, value], index) => <div key={label}><dt>{label}</dt><dd>{index === 0 ? <span className={styles.active}>● {value}</span> : value}</dd></div>)}</dl><aside className={styles.blue}><HelpCircleIcon /><p>The marketplace review is document-based and does not replace judicial or administrative remedies.<br /><br />You can submit an objection with evidence. If your objection clearly establishes that the product does not infringe, the listing may be restored after review.<br /><br />You can also pursue your legal rights through the relevant authorities or courts.</p></aside></div></details>
        <details open className={styles.card}><summary>Submit Objection</summary><p className={styles.caption}>Provide a clear explanation and upload supporting documents related to this complaint.</p><div className={styles.objectionBody}><ol className={styles.stages}>{[["Objection Reason", "Explain why you believe this product does not infringe the claimed right."], ["Upload Evidence", "Upload relevant documents to support your objection."], ["Review & Submit", "Confirm your information and submit your objection."]].map(([title, text], index) => <li key={title} data-complete={index === 0 ? Boolean(draft.reason.trim()) : index === 1 ? ipEvidence.filter((entry) => entry.required).every((entry) => files.some((file) => file.kind === entry.kind)) : draft.confirmed}><span>{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol><form id="ip-objection-form" onSubmit={(event) => { event.preventDefault(); save(true); }}>
          <label className={styles.field}>Objection Reason <span>*</span><textarea maxLength={2000} rows={5} value={draft.reason} onChange={(event) => update({ reason: event.target.value })} placeholder="Explain the origin of your product and why the claimed right does not apply. Refer to your supporting evidence." /><small>{draft.reason.length}/2000</small></label>
          <h3>Supporting Documents</h3><div className={styles.documents}>{ipEvidence.map((category) => <section key={category.kind}><h4>{category.title}{category.required && <span> *</span>}</h4><div>{files.filter((file) => file.kind === category.kind).map((file) => <div className={styles.file} key={file.id}><button type="button" onClick={() => download(file)}>▤ <span>{file.name}<small>{(file.size / 1024 / 1024).toFixed(1)} MB</small></span></button><span className={styles.uploaded}>✓ Uploaded</span><button type="button" aria-label={`Remove ${file.name}`} disabled={busy} onClick={() => void remove(file.id)}><CloseIcon /></button></div>)}<label className={styles.upload}>↥ {files.some((file) => file.kind === category.kind) ? "Upload more files" : "Upload document"}<small>PDF, JPG, PNG, WEBP (Max 10 MB)</small><input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={!ready || busy} onChange={(event) => { void upload(event.target.files, category.kind); event.target.value = ""; }} /></label></div></section>)}</div>
          <label className={styles.field}>Seller Note (Optional)<textarea maxLength={1000} rows={3} value={draft.note} onChange={(event) => update({ note: event.target.value })} placeholder="Add any further information for the review team." /><small>{draft.note.length}/1000</small></label>
          <label className={styles.confirm}><input type="checkbox" checked={draft.confirmed} onChange={(event) => update({ confirmed: event.target.checked })} /><span>I confirm that the information and documents submitted are accurate and I accept responsibility for false information.</span></label>
          {errors.length > 0 && <ul id="ip-objection-errors" tabIndex={-1} className={styles.errors} role="alert">{errors.map((error) => <li key={error}>{error}</li>)}</ul>}
        </form></div></details>
      </div><aside className={styles.sidebar}>
        <details open={!compact} className={styles.card}><summary><span className={styles.orange}>◷</span> Case Status Timeline</summary><ol className={styles.timeline}>{timeline.map(([title, time], index) => <li key={title} data-step={display.steps[index]}><span>{display.steps[index] === "done" ? "✓" : ""}</span><div><strong>{title}</strong><small>{time}</small></div></li>)}</ol></details>
        <details open={!compact} className={styles.card}><summary><span className={styles.green}>◷</span> Time Rules (Türkiye)</summary><div className={styles.rule}><span>◷</span><div><strong>Removal within 48 hours</strong><p>A valid IP complaint can lead to removal from publication within 48 hours.</p></div></div><div className={styles.rule}><span className={styles.green}>◷</span><div><strong>Republication within 24 hours</strong><p>If an objection clearly establishes that the product does not infringe, the listing may be restored after review.</p></div></div><p className={styles.sample}>Timeframes shown in the design are examples, not a live case deadline.</p></details>
        <details open={!compact} className={styles.card}><summary><span className={styles.orange}>◉</span> What happens next?</summary><ol className={styles.next}>{[["You submit your objection", "Provide your explanation and supporting evidence."], ["SIDRA reviews your objection", "Your documents will be reviewed and additional information may be requested."], ["You will be notified", "The result will be sent through the internal communication system."], ["Listing restored or restriction remains", "The review outcome determines the listing status."]].map(([title, text]) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}</ol></details>
        <Link className={styles.help} href="/admin/support"><HelpCircleIcon /> Need Help? <span>Contact Support &rsaquo;</span></Link>
      </aside></div>
      <footer className={styles.actions}><Link className={styles.secondary} href={editUrl}>← Back to Product</Link><button className={styles.secondary} disabled={!ready || busy} onClick={() => save()}>Save Draft</button><button className={styles.primary} form="ip-objection-form" type="submit" disabled={!ready || busy}>Submit Objection →</button></footer>
    </div>}
    <dialog ref={dialog} className={common.dialog} aria-labelledby="ip-dialog-title"><header><h2 id="ip-dialog-title"><ShieldCheckIcon /> {info.title}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button className={styles.primary} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
