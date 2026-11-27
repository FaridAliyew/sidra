"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, CloseIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { CATALOG_KEY, readCatalog } from "./seller-products-model";
import { PRODUCT_DRAFTS_KEY, parseProductDrafts } from "./seller-dashboard-model";
import { DRAFT_KEY, parseBusinessDraft } from "./business-information-model";
import { complianceKey, parseCompliance } from "./product-compliance-model";
import { validateIdFile } from "./identity-verification-model";
import { loadProductMedia } from "./product-media-model";
import { appendHoldAudit, emptyHoldDraft, evidenceCategories, holdReadiness, holdRoles, loadHoldDraft, maxHoldFiles, saveHoldDraft, type EvidenceCategory, type HoldDraft } from "./product-hold-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./ProductComplianceHold.module.css";
import { useAdminApiResource } from "./admin-api-data";
import { workspaceRequest } from "@/lib/seller-workspace/client";
import { useCaseListing, holdPrefill, holdComplianceBody, type CaseCompliance } from "./product-case-api";

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-products-updated", "sidra-product-draft"];
  events.forEach((event) => window.addEventListener(event, callback));
  return () => events.forEach((event) => window.removeEventListener(event, callback));
}

function subscribeCompact(callback: () => void) {
  const query = window.matchMedia("(max-width: 1023px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function snapshot(productId: string) {
  try { return JSON.stringify({ catalog: sessionStorage.getItem(CATALOG_KEY) || "", drafts: sessionStorage.getItem(PRODUCT_DRAFTS_KEY) || "", business: localStorage.getItem(DRAFT_KEY) || "", compliance: sessionStorage.getItem(complianceKey(productId)) || "" }); } catch { return ""; }
}

function context(raw: string, productId: string) {
  let saved = { catalog: "", drafts: "", business: "", compliance: "" };
  try { if (raw) saved = JSON.parse(raw); } catch { /* Use the local sample catalogue. */ }
  const product = readCatalog(saved.catalog, parseProductDrafts(saved.drafts)).products.find((item) => item.id === productId);
  const business = parseBusinessDraft(saved.business);
  const compliance = parseCompliance(saved.compliance, productId);
  const fallback = { ...emptyHoldDraft(productId), legalName: compliance.legalName || business.legalName, email: compliance.email || business.email, address: compliance.address || business.address, productCode: compliance.productCode || product?.sku || "", batch: compliance.batch, source: compliance.supplier, safety: compliance.safety, markings: compliance.markings.join(", "), role: compliance.role === "importer" ? "Importer" : compliance.role === "other" ? "Authorized representative" : "Manufacturer" };
  return { product, business, fallback };
}

function CaseIcon({ type = "alert" }: { type?: "alert" | "document" | "eye" | "box" | "clock" | "upload" | "bank" | "orders" }) {
  const shapes = {
    alert: <><circle cx="12" cy="12" r="9" /><path d="M12 6v7m0 4v.1" /></>,
    document: <><path d="M6 2h8l4 4v16H6V2Zm8 0v5h4M9 11h6m-6 4h6m-6 4h4" /></>,
    eye: <><path d="m3 3 18 18M9 5c5-2 10 1 13 7a18 18 0 0 1-4 5M6 6a18 18 0 0 0-4 6c4 7 11 9 17 6" /><path d="M10 10a3 3 0 0 0 4 4" /></>,
    box: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5M12 12v10M8 4l9 5v5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 6v7l4 2" /></>,
    upload: <path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6" />,
    bank: <path d="m2 8 10-6 10 6H2Zm3 3v8m5-8v8m5-8v8m5-8v8M2 22h20" />,
    orders: <path d="M3 3h2l3 12h11l3-9H6M9 21h.1M18 21h.1" />,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[type]}</svg>;
}

export function ProductComplianceHold({ productId }: { productId: string }) {
  const canonical = useCaseListing(productId);
  const complianceResource = useAdminApiResource<CaseCompliance>("compliance", { productId: canonical.listing?.id ?? 0 }, Boolean(canonical.listing));
  const remoteCompliance = complianceResource.data?.sellerId === canonical.actor && complianceResource.data?.productId === canonical.listing?.id ? complianceResource.data : null;
  const raw = useSyncExternalStore(subscribe, () => snapshot(productId), () => "");
  const compact = useSyncExternalStore(subscribeCompact, () => window.matchMedia("(max-width: 1023px)").matches, () => false);
  const initial = useMemo(() => context(raw, productId), [raw, productId]);
  const [draft, setDraft] = useState<HoldDraft | null>(null);
  const localData = draft?.productId === productId ? draft : initial.fallback;
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const data = dirty || localData.savedAt || localData.files.length || localData.audit.length ? localData : holdPrefill(localData, remoteCompliance);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const resourceURLs = useRef(new Set<string>());
  const [cover, setCover] = useState<{ url: string; alt: string } | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [activeAction, setActiveAction] = useState("operator");
  const [localFeedback, setFeedback] = useState("");
  const feedback = localFeedback || canonical.error || complianceResource.error;
  const [fileError, setFileError] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const actionDialog = useRef<HTMLDialogElement>(null);
  const auditDialog = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const evidencePanel = useRef<HTMLDetailsElement>(null);
  const submitting = useRef(false);
  const readiness = holdReadiness(data);
  const currentAction = readiness.sections.find((section) => section.id === activeAction)!;
  const { product } = initial;
  const holdStatus = canonical.listing?.complianceStatus || "Unavailable";
  const buyerVisibility = canonical.listing?.buyerVisible === true ? "Visible to buyers" : canonical.listing?.buyerVisible === false ? "Not visible to buyers" : "Unavailable";
  const stageState = (status: string) => canonical.listing?.complianceStatus === status ? "current" : "pending";
  const formatDate = (at: string) => new Date(at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  useEffect(() => {
    let cancelled = false;
    const resources = resourceURLs.current;
    const current = context(snapshot(productId), productId);
    Promise.all([loadHoldDraft(productId, current.fallback), loadProductMedia(productId).catch(() => [])]).then(([saved, media]) => {
      if (cancelled) return;
      const map: Record<string, string> = {};
      saved.files.forEach((file) => { const url = URL.createObjectURL(file.blob); resources.add(url); map[file.id] = url; });
      const image = media.find((asset) => asset.kind === "image");
      if (image) { const url = URL.createObjectURL(image.blob); resources.add(url); setCover({ url, alt: image.alt || image.view }); }
      setDraft(saved); setUrls(map); setLoaded(true);
    }).catch(() => { if (!cancelled) setFeedback("The saved corrective-action draft could not be loaded. Allow local browser storage, then reload this page to retry."); });
    return () => { cancelled = true; resources.forEach((url) => URL.revokeObjectURL(url)); resources.clear(); };
  }, [productId]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function update<K extends keyof HoldDraft>(key: K, value: HoldDraft[K]) { if (!loaded || saving) return; setDraft({ ...data, [key]: value }); setDirty(true); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function openAction(id: string) { setActiveAction(id); actionDialog.current?.showModal(); }
  function showEvidence() { actionDialog.current?.close(); if (evidencePanel.current) { evidencePanel.current.open = true; evidencePanel.current.scrollIntoView({ behavior: "smooth", block: "center" }); } }
  function addFiles(files: FileList | File[] | null) {
    if (!files || !loaded || saving) return;
    let next = { ...data, files: [...data.files] };
    const nextURLs = { ...urls };
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      const issue = validateIdFile(file);
      if (issue) { errors.push(`${file.name}: ${issue}`); continue; }
      if (next.files.length >= maxHoldFiles) { errors.push(`You can attach up to ${maxHoldFiles} documents.`); break; }
      if (next.files.some((item) => item.name === file.name && item.size === file.size && item.type === file.type)) { errors.push(`${file.name} is already attached.`); continue; }
      const id = crypto.randomUUID();
      const url = URL.createObjectURL(file); resourceURLs.current.add(url); nextURLs[id] = url;
      next.files.push({ id, name: file.name, type: file.type, size: file.size, category: "Other", addedAt: new Date().toISOString(), blob: file });
      next = appendHoldAudit(next, "file-added", file.name);
    }
    setDraft(next); setUrls(nextURLs); setDirty(true); setFileError(errors.join(" ")); setFeedback("");
  }
  function removeFile(id: string) {
    if (!loaded || saving) return;
    const file = data.files.find((item) => item.id === id);
    if (!file) return;
    URL.revokeObjectURL(urls[id]); resourceURLs.current.delete(urls[id]);
    const nextURLs = { ...urls }; delete nextURLs[id]; setUrls(nextURLs);
    setDraft(appendHoldAudit({ ...data, files: data.files.filter((item) => item.id !== id) }, "file-removed", file.name));
    setDirty(true); setFeedback("");
  }
  async function saveDraft(prepareSubmission = false) {
    if (!loaded || !product || submitting.current) return;
    if (prepareSubmission && !readiness.ready) { setFeedback(readiness.issues.join(" ")); return; }
    submitting.current = true; setSaving(true);
    const saved = appendHoldAudit({ ...data, savedAt: new Date().toISOString() }, prepareSubmission ? "submission-prepared" : "draft-saved", prepareSubmission ? "Corrective-action evidence prepared locally; not sent to the compliance team." : "Corrective-action draft and documents saved in this browser.");
    try {
      await saveHoldDraft(saved);
      setDraft(saved); setDirty(false);
      setFeedback("Corrective-action draft and documents saved in this browser. The sample hold status has not changed.");
      if (prepareSubmission) {
        if (!canonical.listing || !remoteCompliance) { setFeedback("Your local corrective-action draft is saved. " + (canonical.error || complianceResource.error || "Verified canonical listing and existing market compliance context are required; no server evidence was submitted.")); return; }
        try {
          const body = holdComplianceBody(saved, remoteCompliance);
          await workspaceRequest("saveCompliance", { productId: canonical.listing.id }, body);
          const confirmed = await workspaceRequest<CaseCompliance>("compliance", { productId: canonical.listing.id });
          if (confirmed.sellerId !== canonical.actor || confirmed.productId !== canonical.listing.id || confirmed.warnings !== saved.safety || confirmed.conformityMarks !== saved.markings) throw new Error("The supported compliance save could not be confirmed by readback.");
          setFeedback("Operator, warning and marking fields saved to the service. Files, batch/source metadata and the corrective-action submission were not sent: the evidence reference/issuer contract is not yet resolved. The hold was not cleared.");
          openInfo("Corrective Action Prepared", "Your local documents remain saved in this browser. Supported compliance fields were saved, but evidence submission is not confirmed. Only the compliance service can clear a hold or recall.");
        } catch (error) { setFeedback("Your local corrective-action draft is saved. " + (error instanceof Error ? error.message : "The compliance save result could not be confirmed.") + " Evidence submission and hold clearance are not confirmed."); }
      }
    } catch { setFeedback("The draft could not be saved. Your browser may be out of storage space. Remove large documents and try again."); }
    finally { submitting.current = false; setSaving(false); }
  }
  function accordion(title: string, children: ReactNode, type: "timeline" | "recall") {
    return <details open={!compact} className={`${styles.card} ${styles.accordion} ${type === "recall" ? styles.recall : ""}`}><summary><h2>{type === "recall" && <CaseIcon />}{title}</h2>{type === "recall" && <span className={styles.redBadge}>Sample recall</span>}<ChevronDownIcon /></summary><div className={styles.accordionBody}>{children}</div></details>;
  }
  function field(key: "legalName" | "email" | "address" | "productCode" | "batch" | "source" | "safety" | "markings", label: string, max: number, multiline = false, required = true) {
    return <label className={styles.field}>{label}{required && <b> *</b>}{multiline ? <textarea rows={3} maxLength={max} value={data[key]} required={required} onChange={(event) => update(key, event.target.value)} /> : <input value={data[key]} type={key === "email" ? "email" : "text"} maxLength={max} required={required} onChange={(event) => update(key, event.target.value)} />}</label>;
  }

  const header = <section className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="Diamond ring on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><nav aria-label="Breadcrumb"><Link href="/admin/products">Products</Link><span>›</span><Link href={`/admin/products/${encodeURIComponent(productId)}/edit`}>Edit Product</Link><span>›</span><span>Compliance Hold / Recall</span></nav><h1>Compliance Hold / Recall</h1><p>Manage compliance issues, provide required information and follow corrective actions.</p><p className={base.signature}>Safe<br />Jewellery<br />Trusted<br />Together</p></section>;
  const timeline = <ol className={styles.timeline}>{[{ title: "Active", text: "Product available for sale in the sample case.", state: stageState("ACTIVE") }, { title: "Pending Review", text: "Product details awaiting compliance review.", state: stageState("PENDING_REVIEW") }, { title: "Compliance Hold", text: "Sample product hidden while required evidence is reviewed.", state: stageState("HOLD") }, { title: "Corrective Action", text: data.savedAt ? "Local corrective-action draft saved; not submitted." : "Prepare the required information and documents.", state: stageState("CORRECTIVE_ACTION") }, { title: "Cleared", text: "Only the compliance service can clear a hold.", state: stageState("CLEARED") }].map((stage) => <li key={stage.title} data-state={stage.state}><span>{stage.state === "past" ? <CheckIcon /> : "◆"}</span><div><h3>{stage.title}</h3><p>{stage.text}</p>{stage.title === "Corrective Action" && data.savedAt && <time dateTime={data.savedAt}>{formatDate(data.savedAt)}</time>}</div></li>)}</ol>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.business.tradeName || "Your Business"} review dashboard activeSection="Products" headerContent={header} onNavigate={(title) => openInfo(title, "Save the corrective-action draft before leaving. This seller section is being prepared page by page.")}>
    {!product ? <section className={base.panel}><h2>Product not found</h2><p>This product is not in the current browser catalogue.</p><Link href="/admin/products">Back to Products</Link></section> : <div className={styles.page}>
      <section className={styles.product}><Image src={cover?.url || (product.image ? storeProductImages[product.image] : storeProductImages["solitaire-ring"])} alt={cover?.alt || product.name} width={115} height={80} unoptimized={Boolean(cover)} /><div><h2>{product.name}<span className={styles.redBadge}>● {holdStatus}</span></h2><p>SKU: {product.sku}<span> · Product ID: {product.id}</span></p><p className={styles.category}>Category: {product.category}</p></div><div className={styles.productActions}><button type="button" className={common.outlineButton} onClick={() => openInfo("View on Store", "This is a sample compliance case. The live storefront and compliance service are not connected.")}>View on Store ↗</button><small>{data.savedAt ? `Draft updated: ${formatDate(data.savedAt)}` : "No corrective-action draft saved"}</small></div></section>
      <nav className={styles.tabs} aria-label="Product edit sections"><Link href={`/admin/products/${encodeURIComponent(productId)}/edit`}><span>Product Details</span><small>Details</small></Link><button type="button" aria-current="page">Compliance Hold</button>{["Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"].map((title, index) => <button type="button" key={title} onClick={() => openInfo(title, "The product editing sections are being prepared page by page. This corrective-action draft is saved separately from the product creation flow.")}><span>{title}</span><small>{["Media", "Variants", "Pricing", "Review"][index]}</small></button>)}</nav>
      <p className={styles.sampleNote}>Sample compliance case · no live enforcement data is connected. The catalogue product has not been placed on hold by this page.</p>
      <div className={styles.columns}><div className={styles.main}>
        <section className={styles.holdCard}><header className={styles.holdHeader}><CaseIcon /><div><h2>Compliance Hold</h2><p>This sample shows a product temporarily removed from sale pending compliance information.</p></div></header><div className={styles.holdDetails} data-expanded={detailsVisible}><article><CaseIcon type="document" /><div><h3>Reason</h3><p>Required economic-operator / traceability evidence is incomplete.</p></div></article><article><CaseIcon type="eye" /><div><h3>Buyer Visibility</h3><p>{buyerVisibility}</p></div></article><article><CaseIcon type="box" /><div><h3>Inventory Status</h3><p>Preserved — no new orders while the sample hold is active.</p></div></article><article className={styles.extraDetail}><CaseIcon type="document" /><div><h3>Affected Listings</h3><p>{product.sku} · sample listing</p></div></article><article className={styles.extraDetail}><CaseIcon type="orders" /><div><h3>Affected Orders</h3><p>Not connected. Actual orders will come from the order service.</p></div></article><article className={styles.extraDetail}><CaseIcon type="bank" /><div><h3>Enforcement Source</h3><p>Not connected · no case reference assigned.</p></div></article></div><div className={styles.auditSummary}><div><CaseIcon type="clock" /><p>Hold Applied<small>Live date unavailable</small></p></div><div><p>Last Draft Update<small>{data.savedAt ? formatDate(data.savedAt) : "Not saved"}</small></p></div><button type="button" onClick={() => auditDialog.current?.showModal()}>View Full Audit Trail →</button></div><button type="button" className={styles.showDetails} aria-expanded={detailsVisible} onClick={() => setDetailsVisible(!detailsVisible)}>{detailsVisible ? "Hide Details" : "View Details"}<ChevronDownIcon /></button><p className={styles.notice}>ⓘ You cannot clear a compliance hold yourself. Reactivation requires a decision from the connected compliance service.</p></section>
        <section className={styles.card}><header className={styles.sectionHeading}><div><h2>Required Corrective Action</h2><p>Complete all required items and upload supporting documents.</p></div><small>{readiness.readyCount} of 4 prepared</small></header><ol className={styles.actionList}>{readiness.sections.map((section, index) => <li key={section.id}><button type="button" disabled={!loaded || saving} onClick={() => openAction(section.id)}><span className={styles.actionNumber} data-ready={!section.issues.length}>{!section.issues.length ? <CheckIcon /> : index + 1}</span><span><strong>{section.title}{index < 3 && <b> *</b>}</strong><small>{section.description}</small></span><span className={styles.actionBadge} data-ready={!section.issues.length}>{section.issues.length ? "Pending" : "Prepared"}</span><span>›</span></button></li>)}</ol></section>
        <details open={!compact} ref={evidencePanel} className={`${styles.card} ${styles.evidencePanel}`}><summary><h2>Upload Evidence ({data.files.length})</h2><ChevronDownIcon /></summary><fieldset className={styles.evidenceBody} disabled={!loaded || saving}><legend className={base.srOnly}>Compliance evidence documents</legend><div className={styles.uploadColumns}><div><p className={styles.muted}>Accepted formats: PDF, JPG, PNG (max 10 MB per file). Up to {maxHoldFiles} documents.</p><input hidden ref={picker} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} /><button type="button" className={styles.dropzone} onClick={() => picker.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); addFiles(event.dataTransfer.files); }}><CaseIcon type="upload" /><strong>{loaded ? "Drag and drop files here" : "Loading saved evidence…"}</strong><small>or click to browse</small></button></div><div><h3>Uploaded Files ({data.files.length})</h3><ul className={styles.fileList}>{data.files.map((file) => <li key={file.id}><CaseIcon type="document" /><div><a href={urls[file.id]} target="_blank" rel="noopener noreferrer">{file.name} ↗</a><small>{(file.size / 1024 / 1024).toFixed(2)} MB · selected locally</small><select aria-label={`Evidence category for ${file.name}`} value={file.category} onChange={(event) => update("files", data.files.map((item) => item.id === file.id ? { ...item, category: event.target.value as EvidenceCategory } : item))}>{evidenceCategories.map((category) => <option key={category}>{category}</option>)}</select></div><button type="button" aria-label={`Remove ${file.name}`} onClick={() => removeFile(file.id)}><CloseIcon /></button></li>)}</ul>{!data.files.length && <p className={styles.muted}>No evidence uploaded yet. Assign a category after adding each document.</p>}</div></div>{fileError && <p className={styles.error} role="alert">{fileError}</p>}<label className={styles.field}>Reviewer Note (Optional)<textarea value={data.note} maxLength={500} rows={3} placeholder="Add a note for the compliance team." onChange={(event) => update("note", event.target.value)} /><small>{data.note.length}/500</small></label><label className={styles.declaration}><input type="checkbox" checked={data.declaration} onChange={(event) => update("declaration", event.target.checked)} />I confirm the information and documents relate to this product and are accurate.</label><p className={styles.muted}>Save Draft stores the actual documents in this browser. Files have not been sent to the compliance team.</p></fieldset></details>
      </div><aside className={styles.rail}>
        {accordion("Compliance Status Timeline", <>{timeline}<p className={styles.muted}>Illustrative case stages. Server status updates are not connected.</p></>, "timeline")}
        {accordion("Recall / Unsafe Product", <><p className={styles.muted}>Sample recall scenario. Actual recall instructions must come from the compliance team.</p><dl className={styles.recallFacts}>{[["Status", "Recalled (sample)"], ["Reason", "An unsafe-product finding requires review and corrective action."], ["Affected Orders", "Not connected"], ["Inventory Status", "Blocked in this recall scenario"], ["Buyer Communication", "Not connected — no notifications sent"], ["Enforcement Source", "Not connected"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p className={styles.recallNotice}>Follow the instructions provided by your compliance team. You cannot republish a recalled product yourself.</p><button type="button" className={common.continueButton} disabled>Republish Product</button><p className={styles.muted}>Reactivation can only follow the compliance service’s approval.</p></>, "recall")}
      </aside></div>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}<footer className={styles.actions}><button type="button" className={common.outlineButton} onClick={() => openInfo("Contact Support", "Support messaging is not connected yet. Save your corrective-action draft so the information and documents stay available in this browser.")}>◌ Contact Support</button><button type="button" className={common.outlineButton} disabled={!loaded || saving} onClick={() => void saveDraft()}>{saving ? "Saving…" : "Save Draft"}</button><button type="button" className={common.continueButton} disabled={!loaded || saving} onClick={() => void saveDraft(true)}>Submit Corrective Action<ArrowRightIcon /></button></footer>
    </div>}
    <dialog ref={actionDialog} className={common.dialog} aria-labelledby="hold-action-title"><form onSubmit={(event) => { event.preventDefault(); actionDialog.current?.close(); }}><header className={styles.dialogHeader}><h2 id="hold-action-title">{currentAction.title}</h2><button type="button" aria-label="Close corrective action" onClick={() => actionDialog.current?.close()}><CloseIcon /></button></header><fieldset className={styles.actionForm} disabled={!loaded || saving}><legend className={base.srOnly}>{currentAction.title}</legend>{activeAction === "operator" && <>{field("legalName", "Legal Name", 180)}<label className={styles.field}>Role <b>*</b><select value={data.role} onChange={(event) => update("role", event.target.value)}>{holdRoles.map((role) => <option key={role}>{role}</option>)}</select></label>{field("email", "Contact Email", 254)}{field("address", "Registered Address", 500, true)}</>}{activeAction === "trace" && <>{field("productCode", "Model / Product Code", 80)}{field("batch", "Batch / Serial Number", 100)}{field("source", "Supplier / Source Information", 500, true)}</>}{activeAction === "safety" && <>{field("safety", "Safety / Warning Information", 1000, true)}{field("markings", "Conformity Markings (if applicable)", 200, false, false)}<p className={styles.muted}>Provide applicable warnings, or explain why no specific warning is required. Only include markings you can support with evidence.</p></>}{activeAction === "submit" && <><p className={styles.muted}>Review the prepared items before submitting. Uploading documents does not approve or clear the sample hold.</p><label className={styles.declaration}><input type="checkbox" checked={data.declaration} onChange={(event) => update("declaration", event.target.checked)} />I confirm the information and documents are accurate and relate to this product.</label></>}{currentAction.issues.length > 0 && <ul className={styles.missing}>{[...new Set(currentAction.issues)].map((issue) => <li key={issue}>{issue}</li>)}</ul>}<div className={styles.dialogButtons}><button type="button" className={common.outlineButton} onClick={showEvidence}>Upload Evidence</button><button type="submit" className={common.continueButton}>Done</button></div></fieldset></form></dialog>
    <dialog ref={auditDialog} className={`${common.dialog} ${styles.auditDialog}`} aria-labelledby="hold-audit-title"><header className={styles.dialogHeader}><h2 id="hold-audit-title">Local Corrective-action Audit Trail</h2><button type="button" aria-label="Close audit trail" onClick={() => auditDialog.current?.close()}><CloseIcon /></button></header><p className={styles.muted}>This history records local draft actions. No server hold or recall decisions are available.</p><ol>{data.audit.slice().reverse().map((entry, index) => <li key={`${entry.at}-${index}`}><time dateTime={entry.at}>{formatDate(entry.at)}</time><strong>{entry.action.replaceAll("-", " ")}</strong><p>{entry.detail}</p></li>)}</ol>{!data.audit.length && <p className={styles.muted}>No corrective-action changes recorded yet.</p>}</dialog>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="hold-info-title"><h2 id="hold-info-title">{info.title}</h2><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
