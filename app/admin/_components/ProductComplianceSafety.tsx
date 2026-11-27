"use client";

import Image from "next/image";
import { useSellerProfile } from "./SellerSessionBoundary";
import { readLinkedCompliance, saveLinkedCompliance, type LinkedCompliance } from "@/lib/seller-workspace/product-draft-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, CloseIcon, HelpCircleIcon, ShieldCheckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { CountryFlag, PhoneCountrySelect } from "./PhoneCountrySelect";
import { DRAFT_KEY, PREFILL_KEY, parseBusinessDraft, phoneCountries } from "./business-information-model";
import { PRODUCT_BASIC_KEY, parseProductBasic, productBasicIssues } from "./product-basic-model";
import { jewelleryDraftKey, jewelleryReadyKey, parseJewelleryDraft, jewelleryIssues } from "./product-jewellery-model";
import { complianceKey, complianceReadiness, conformityMarkings, evidenceTypes, operatorRoles, parseCompliance, prefillCompliance, type ProductCompliance } from "./product-compliance-model";
import { CATALOG_KEY, readCatalog } from "./seller-products-model";
import { validateIdFile } from "./identity-verification-model";
import { localISODate } from "./jewellery-documents-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./ProductComplianceSafety.module.css";

type SelectedFile = { owner: string; id: string; file: File; url: string };
type SectionId = "operator" | "trace" | "safety" | "evidence";

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-product-basic-updated", "sidra-product-jewellery-updated", "sidra-product-compliance-updated"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}

function snapshot() {
  try {
    const basic = sessionStorage.getItem(PRODUCT_BASIC_KEY) || "";
    const { id } = parseProductBasic(basic);
    return JSON.stringify({ basic, business: localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(PREFILL_KEY) || "", catalog: sessionStorage.getItem(CATALOG_KEY) || "", details: id ? sessionStorage.getItem(jewelleryDraftKey(id)) || "" : "", ready: id ? sessionStorage.getItem(jewelleryReadyKey(id)) || "" : "", compliance: id ? sessionStorage.getItem(complianceKey(id)) || "" : "" });
  } catch { return ""; }
}

function subscribeCompact(callback: () => void) {
  const media = window.matchMedia("(max-width: 1023px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function TextField({ label, value, onChange, required = false, maxLength = 180, type = "text", max }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; maxLength?: number; type?: string; max?: string }) {
  return <label className={styles.field}>{label}{required && <b> *</b>}<input value={value} onChange={(event) => onChange(event.target.value)} required={required} maxLength={maxLength} type={type} max={max} /></label>;
}

function CountryField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className={styles.field}>{label}<b> *</b><span className={styles.country}><CountryFlag code={value} /><select value={value} onChange={(event) => onChange(event.target.value)} required>{phoneCountries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</select></span></label>;
}

function Panel({ id, title, subtitle, ready, optional, open, onToggle, children }: { id: SectionId; title: string; subtitle: string; ready: boolean; optional?: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  return <details className={styles.panel} id={`compliance-${id}`} open={open}><summary onClick={(event) => { event.preventDefault(); onToggle(); }}><span><h2>{title}</h2><small>{subtitle}</small></span><span className={styles.panelStatus}><span className={styles.badge} data-ready={ready}>{optional ? "Not applicable" : ready ? "Complete" : "Missing"}</span><ChevronDownIcon /></span></summary><div className={styles.panelBody}>{children}</div></details>;
}

function linkedComplianceData(base: ProductCompliance, profile: LinkedCompliance | null): ProductCompliance {
  if (!profile) return base;
  const role = profile.manufacturer?.name ? 'manufacturer' : profile.importer?.name ? 'importer' : profile.responsibleOperator?.name ? 'other' : base.role;
  const operator = role === 'manufacturer' ? profile.manufacturer : role === 'importer' ? profile.importer : profile.responsibleOperator;
  const marks = profile.conformityMarks?.split(', ').filter(Boolean);
  return {...base,role,
    legalName: typeof operator?.name === 'string' ? operator.name : base.legalName,
    address: typeof operator?.address === 'string' ? operator.address : base.address,
    email: typeof operator?.contact === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(operator.contact) ? operator.contact : base.email,
    productCode: typeof profile.traceabilityReference === 'string' ? profile.traceabilityReference : base.productCode,
    safety: typeof profile.warnings === 'string' ? profile.warnings : base.safety,
    markings: marks && marks.every(mark=>conformityMarkings.includes(mark)) ? marks : base.markings};
}

export function ProductComplianceSafety() {
  const router = useRouter();
  const actor = useSellerProfile();
  const [linked, setLinked] = useState<{actorId:number;draftId:string;profile:LinkedCompliance}|null>(null);
  const changed = useRef<{owner:string;fields:Set<string>}>({owner:"",fields:new Set()});
  const syncInFlight = useRef(false);
  const localVersion = useRef(0);
  const latestSync = useRef<Promise<boolean> | null>(null);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const compact = useSyncExternalStore(subscribeCompact, () => window.matchMedia("(max-width: 1023px)").matches, () => false);
  const initial = useMemo(() => {
    let saved = { basic: "", business: "", catalog: "", details: "", ready: "", compliance: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Start with an empty draft. */ }
    const basic = parseProductBasic(saved.basic);
    const business = parseBusinessDraft(saved.business);
    const product = readCatalog(saved.catalog).products.find((item) => item.id === basic.id);
    const details = parseJewelleryDraft(saved.details, basic.id);
    return { basic, business, hasLocalCompliance: Boolean(saved.compliance), sku: product?.sku || "", data: parseCompliance(saved.compliance, basic.id, prefillCompliance(basic, business, product?.sku)), detailsReady: Boolean(saved.ready && saved.ready === JSON.stringify(details) && !jewelleryIssues(details, basic, Boolean(details.certificate)).length) };
  }, [raw]);
  const { basic } = initial;
  const [edits, setEdits] = useState<ProductCompliance | null>(null);
  const remote = linked?.actorId === actor?.id && linked?.draftId === basic.id ? linked.profile : null;
  const data = edits?.productId === basic.id ? edits : initial.hasLocalCompliance ? initial.data : linkedComplianceData(initial.data, remote);
  const [selected, setSelected] = useState<SelectedFile[]>([]);
  const activeFiles = selected.filter((file) => file.owner === basic.id);
  const [opened, setOpened] = useState<Partial<Record<SectionId, boolean>>>({});
  const [feedback, setFeedback] = useState("");
  const [fileError, setFileError] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const today = localISODate();
  const readiness = complianceReadiness(data, activeFiles.map((file) => file.id), today);
  const basicReady = Boolean(basic.id && !productBasicIssues(basic).length);
  const previousReady = basicReady && initial.detailsReady;
  const canReview = previousReady && !readiness.issues.length;
  const detailTitle = basic.type === "physical" || basic.type === "custom" ? "Jewellery Details" : "Product Details";
  const steps = ["Basic Info", detailTitle, "Compliance & Safety", "Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"];
  const shortSteps = ["Basic Info", "Details", "Compliance", "Media", "Variants", "Pricing", "Review"];

  useEffect(() => {
    const current = urls.current;
    return () => { current.forEach((url) => URL.revokeObjectURL(url)); current.clear(); };
  }, []);

  useEffect(() => {
    if (!actor?.id || !basic.id) return;
    const controller = new AbortController();
    readLinkedCompliance(actor.id, basic.id, controller.signal).then((profile) => {
      if (!controller.signal.aborted && profile) setLinked({actorId:actor.id!,draftId:basic.id,profile});
    }).catch((error) => { if (!controller.signal.aborted) setFeedback(error instanceof Error ? error.message : "The server compliance context could not be read. Your local draft is unchanged."); });
    return () => controller.abort();
  }, [actor?.id, basic.id]);

  async function syncSavedCompliance(saved: ProductCompliance, version: number): Promise<boolean> {
    if (syncInFlight.current) { setFeedback("Draft saved in this browser session. Another server save is in progress; the latest local changes have not been sent."); return false; }
    syncInFlight.current = true;
    try {
      if (!actor?.id) throw new Error("The seller session could not be verified. Server compliance was not saved.");
      const profile = await saveLinkedCompliance(actor.id, basic.id, {...saved,changed:changed.current.owner === `${actor.id}:${basic.id}` ? [...changed.current.fields] : []});
      if (version === localVersion.current) {
        if (profile) {
          setLinked({actorId:actor.id,draftId:basic.id,profile});
          setFeedback("Draft saved in this browser session. Supported compliance fields saved to the server using its existing market context. Other fields and document selection remain local; no evidence was uploaded or clearance requested.");
        } else setFeedback("Draft saved in this browser session. Server compliance was not saved because Pricing has not created a linked listing. Evidence selection remains local.");
      }
      return true;
    } catch (error) {
      if (version === localVersion.current) setFeedback("Draft saved in this browser session. Server compliance save is not confirmed. " + (error instanceof Error ? error.message : "Refresh and check before retrying."));
      return false;
    } finally { syncInFlight.current = false; }
  }

  function update<K extends keyof ProductCompliance>(key: K, value: ProductCompliance[K]) { const owner = `${actor?.id}:${basic.id}`; if (changed.current.owner !== owner) changed.current = {owner,fields:new Set()}; changed.current.fields.add(key); setEdits({ ...data, [key]: value }); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function openSection(id: SectionId) {
    setOpened((current) => ({ ...current, [id]: true }));
    requestAnimationFrame(() => document.getElementById(`compliance-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }
  function saveDraft() {
    if (!basic.id) { setFeedback("Save Basic Info before saving compliance information."); return false; }
    const saved = { ...data, savedAt: new Date().toISOString() };
    try {
      sessionStorage.setItem(complianceKey(basic.id), JSON.stringify(saved));
      setEdits(saved);
      window.dispatchEvent(new Event("sidra-product-compliance-updated"));
      setFeedback(`Draft saved in this browser session.${data.evidence.length ? " Document names are saved; reselect the files after leaving or reloading this page." : ""}`);
      localVersion.current += 1;
      latestSync.current = syncSavedCompliance(saved, localVersion.current);
      return true;
    } catch { setFeedback("Unable to save. Please allow browser storage and try again."); return false; }
  }
  async function continueToMedia() {
    if (!previousReady) { setFeedback("Complete and continue from Basic Info and Jewellery / Product Details first."); return; }
    if (readiness.coreIssues.length) { setFeedback(readiness.coreIssues.join(" ")); return; }
    if (saveDraft() && await latestSync.current) router.push("/admin/products/new/media");
  }
  function addFiles(files: FileList | File[] | null) {
    if (!files) return;
    const nextEvidence = [...data.evidence];
    const nextSelected = [...selected];
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      const error = validateIdFile(file);
      if (error) { errors.push(`${file.name}: ${error}`); continue; }
      const existing = nextEvidence.find((item) => item.name === file.name && item.size === file.size && item.type === file.type);
      if (!existing && nextEvidence.length >= 5) { errors.push("You can attach up to five documents."); continue; }
      const id = existing?.id || crypto.randomUUID();
      const old = nextSelected.findIndex((item) => item.owner === basic.id && item.id === id);
      if (old >= 0) { URL.revokeObjectURL(nextSelected[old].url); urls.current.delete(nextSelected[old].url); nextSelected.splice(old, 1); }
      const url = URL.createObjectURL(file); urls.current.add(url);
      nextSelected.push({ owner: basic.id, id, file, url });
      if (!existing) nextEvidence.push({ id, name: file.name, type: file.type, size: file.size, category: "Other" });
    }
    setSelected(nextSelected);
    setEdits({ ...data, evidence: nextEvidence, evidenceNotApplicable: nextEvidence.length ? false : data.evidenceNotApplicable });
    setFileError(errors.join(" "));
    setFeedback("");
  }
  function removeFile(id: string) {
    const file = activeFiles.find((item) => item.id === id);
    if (file) { URL.revokeObjectURL(file.url); urls.current.delete(file.url); }
    setSelected((current) => current.filter((item) => item.owner !== basic.id || item.id !== id));
    update("evidence", data.evidence.filter((item) => item.id !== id));
  }
  const header = <section className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="Diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><nav aria-label="Breadcrumb"><Link href="/admin/products">Products</Link><span>›</span><Link href="/admin/products/new">Edit Product</Link><span>›</span><span>Compliance &amp; Safety</span></nav><h1>Product Compliance &amp; Safety</h1><p>Provide required compliance, safety and traceability information for your product.</p><p className={base.signature}>Safe<br />Jewellery<br />Trusted<br />Together</p></section>;
  const field = (key: "legalName" | "brand" | "taxNumber" | "email" | "productCode" | "batch" | "supplier" | "supplierReference" | "productionDate", label: string, required = false, maxLength = 180, type = "text") => <TextField label={label} value={data[key]} onChange={(value) => update(key, value)} required={required} maxLength={maxLength} type={type} max={type === "date" ? today : undefined} />;
  const panel = (id: SectionId, title: string, subtitle: string, children: ReactNode) => {
    const section = readiness.sections.find((item) => item.id === id)!;
    const open = opened[id] ?? (!compact && id !== "evidence");
    return <Panel id={id} title={title} subtitle={subtitle} ready={section.ready} optional={section.optional} open={open} onToggle={() => setOpened((current) => ({ ...current, [id]: !open }))}>{children}</Panel>;
  };

  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.business.tradeName || "Your Business"} review dashboard activeSection="Products" headerContent={header} onNavigate={(title) => openInfo(title, "Save your draft before leaving. This seller section is being prepared.")}>
    <div className={styles.page}>
      <nav className={styles.steps} aria-label="Product creation steps"><ol>{steps.map((title, index) => <li key={title} data-current={index === 2} data-complete={index === 0 ? basicReady : index === 1 && initial.detailsReady}><span className={styles.stepCircle}>{index + 1}</span>{index < 2 ? <Link href={index === 0 ? "/admin/products/new" : "/admin/products/new/jewellery-details"}><span>{title}</span><small>{shortSteps[index]}</small></Link> : <button type="button" aria-current={index === 2 ? "step" : undefined} onClick={() => { if (index === 3) continueToMedia(); else if (index > 3) openInfo(title, "This step will be prepared on the next pages. Save your current draft before leaving."); }}><span>{title}</span><small>{shortSteps[index]}</small></button>}</li>)}</ol></nav>
      <section className={styles.product} aria-label="Current product"><Image src={storeProductImages["solitaire-ring"]} alt="Example ring; product media has not been added" width={118} height={82} /><div><h2>{basic.name || "Product Name"} <span className={styles.badge} data-ready={basic.status === "draft"}>● {basic.status === "archived" ? "Archived" : "Draft"}</span></h2><p>SKU: {initial.sku || "Not assigned"}<span> · Product ID: {basic.id ? basic.id.slice(0, 12) : "Not saved"}</span></p><p>Category: {basic.category || "Not selected"} › {basic.subcategory || "Not selected"}</p></div><div className={styles.productActions}><button type="button" className={common.outlineButton} onClick={() => openInfo("Store Preview", "This product is an unpublished draft. Add your own product media and complete the remaining steps before publishing.")}>View on Store ↗</button><small>{data.savedAt ? `Last saved: ${new Date(data.savedAt).toLocaleString("en-GB")}` : "Not saved yet"}</small></div></section>
      {!previousReady && <p className={styles.notice}>Complete <Link href="/admin/products/new">Basic Info</Link> and <Link href="/admin/products/new/jewellery-details">{detailTitle}</Link> before continuing. You can inspect this page now.</p>}
      <div className={styles.columns}>
        <section className={`${styles.card} ${styles.readiness}`}><h2>Compliance Readiness</h2><div className={styles.readinessHeading}><div className={styles.donut} role="img" aria-label={`${readiness.readyCount} of 5 sections complete; regulatory review is pending`} style={{ background: `conic-gradient(#965512 ${readiness.readyCount * 72}deg, #e6e8e9 0deg)` }}><strong>{readiness.readyCount}/5</strong></div><div><h3>{readiness.readyCount === 4 ? "Almost complete" : "Complete your information"}</h3><p>Complete all required sections to publish your product.</p></div></div><ul className={styles.checklist}>{readiness.sections.map((section) => <li key={section.id}><button type="button" onClick={() => openSection(section.id as SectionId)}><span className={styles.statusIcon} data-ready={section.ready}>{section.ready ? <CheckIcon /> : "!"}</span><span>{section.title}</span><span className={styles.badge} data-ready={section.ready}>{section.optional ? "N/A" : section.ready ? "Complete" : "Missing"}</span><span>›</span></button></li>)}<li><button type="button" onClick={() => openInfo("Regulatory Review", "Regulatory review is pending. Completing this form does not approve your product. Review submission will be available when seller services are connected.")}><span className={styles.pending}>○</span><span>Regulatory review</span><span className={styles.badge}>Pending</span><span>›</span></button></li></ul></section>
        <form noValidate id="product-compliance-form" className={styles.form} onSubmit={(event) => { event.preventDefault(); continueToMedia(); }}>
          {panel("operator", "Economic Operator", "Provide the manufacturer, importer or other responsible operator, where applicable.", <>
            <label className={styles.checkbox}><input type="checkbox" checked={data.operatorApplicable} onChange={(event) => update("operatorApplicable", event.target.checked)} />Economic operator information applies to this product</label>
            {data.operatorApplicable && <><fieldset className={styles.roles}><legend>Role in Supply Chain <b>*</b></legend>{operatorRoles.map((role) => <label key={role.id} data-selected={data.role === role.id}><input type="radio" name="operator-role" value={role.id} checked={data.role === role.id} onChange={() => update("role", role.id)} /><span><strong>{role.title}</strong><small>{role.description}</small></span></label>)}</fieldset><div className={styles.twoColumns}>{field("legalName", "Registered Trade Name", true)}{field("brand", "Brand Name", false, 120)}</div><div className={styles.fourColumns}><CountryField label="Country" value={data.country} onChange={(value) => update("country", value)} />{field("taxNumber", "Tax Number (optional)", false, 30)}{field("email", "Contact Email", true, 254, "email")}<div className={styles.field}><label htmlFor="operator-phone">Phone Number <b>*</b></label><div className={styles.phone}><PhoneCountrySelect countries={phoneCountries} value={data.phoneCountry} onChange={(value) => update("phoneCountry", value)} /><input id="operator-phone" type="tel" value={data.phone} maxLength={20} required onChange={(event) => update("phone", event.target.value)} /></div></div></div><label className={styles.field}>Registered Address <b>*</b><textarea value={data.address} onChange={(event) => update("address", event.target.value)} required maxLength={500} rows={2} /></label></>}
          </>)}
          {panel("trace", "Product Traceability", "Provide traceability information to help support product safety and recall processes.", <><label className={styles.checkbox}><input type="checkbox" checked={data.traceApplicable} onChange={(event) => update("traceApplicable", event.target.checked)} />Traceability information applies to this product</label>{data.traceApplicable && <div className={styles.threeColumns}>{field("productCode", "Model / Product Code", true, 80)}{field("batch", "Batch / Serial Number", false, 100)}<CountryField label="Country of Origin" value={data.origin} onChange={(value) => update("origin", value)} />{field("supplier", "Supplier / Source (optional)")}{field("supplierReference", "Supplier Reference (optional)", false, 100)}{field("productionDate", "Production Date (optional)", false, 10, "date")}</div>}</>)}
          {panel("safety", "Safety Information & Warnings", "Provide applicable safety information, warnings and conformity markings for buyers.", <><p className={styles.notice}>Applicable warnings and safety information should be available to buyers before purchase.</p><label className={styles.field}>Safety Information<textarea value={data.safety} onChange={(event) => update("safety", event.target.value)} maxLength={500} rows={3} placeholder="Add relevant handling, care or safety warnings." required={!data.noWarnings} /><small>{data.safety.length}/500</small></label><label className={styles.checkbox}><input type="checkbox" checked={data.noWarnings} onChange={(event) => update("noWarnings", event.target.checked)} />I have checked this product and have no specific safety warnings to add.</label><fieldset className={styles.markings}><legend>Conformity / Marking Information (where applicable)</legend><p>Select only markings that apply to this product and that you can support with evidence.</p>{conformityMarkings.map((marking) => <label key={marking}><input type="checkbox" checked={data.markings.includes(marking)} onChange={(event) => setEdits({ ...data, markings: event.target.checked ? [...data.markings, marking] : data.markings.filter((item) => item !== marking), evidenceNotApplicable: event.target.checked ? false : data.evidenceNotApplicable })} />{marking}</label>)}</fieldset></>)}
          {panel("evidence", "Compliance Evidence", "Attach certificates, test reports or other supporting documents.", <><label className={styles.checkbox}><input type="checkbox" checked={data.evidenceNotApplicable} disabled={data.markings.length > 0} onChange={(event) => update("evidenceNotApplicable", event.target.checked)} />Supporting evidence is not applicable to this product</label>{data.evidenceNotApplicable ? <label className={styles.field}>Reason <b>*</b><textarea required value={data.evidenceReason} onChange={(event) => update("evidenceReason", event.target.value)} maxLength={300} rows={2} /></label> : <><input ref={picker} className={styles.fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} /><div className={styles.dropzone} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); addFiles(event.dataTransfer.files); }}><ShieldCheckIcon /><strong>Drag and drop your files here, or choose files</strong><small>PDF, JPG or PNG · up to 10 MB each · maximum 5 documents</small><button type="button" className={common.outlineButton} onClick={() => picker.current?.click()}>↑ Choose Files</button></div><ul className={styles.files}>{data.evidence.map((file) => { const selectedFile = activeFiles.find((item) => item.id === file.id); return <li key={file.id}><div>{selectedFile ? <a href={selectedFile.url} target="_blank" rel="noopener noreferrer">{file.name} ↗</a> : <strong>{file.name}</strong>}<small>{(file.size / 1024 / 1024).toFixed(2)} MB · {selectedFile ? "Selected locally" : "Reselect file"}</small></div><select aria-label={`Document type for ${file.name}`} value={file.category} onChange={(event) => update("evidence", data.evidence.map((item) => item.id === file.id ? { ...item, category: event.target.value } : item))}>{evidenceTypes.map((type) => <option key={type}>{type}</option>)}</select><button type="button" aria-label={`Remove ${file.name}`} onClick={() => removeFile(file.id)}><CloseIcon /></button></li>; })}</ul><p className={styles.muted}>Files remain on this page until you leave or reload. Saving a draft stores document names, not the files.</p></>}{fileError && <p className={styles.error} role="alert">{fileError}</p>}</>)}
        </form>
        <aside className={styles.rail}><section className={styles.card}><h2>Regulatory Information <small>(where applicable)</small></h2><p className={styles.information}>Requirements depend on your product type and the markets where you sell. Confirm applicable product safety and traceability requirements before listing.</p><button type="button" className={styles.textButton} onClick={() => openInfo("Product Safety Requirements", "Check the official requirements for the product and destination market. Provide accurate operator details, warnings and supporting documents where applicable. This draft form does not certify regulatory compliance.")}>Learn more <ArrowRightIcon /></button></section><section className={`${styles.card} ${styles.productStatus}`}><h2>Product Status</h2><span className={styles.badge}>{basic.status === "archived" ? "Archived" : "● Draft"}</span><p>Complete missing information to submit for review.</p><div className={styles.error}><strong>Cannot publish yet</strong><p>{canReview ? "Your information is prepared. Review and publishing services are not connected yet." : "Please complete all required compliance information and supporting documents."}</p></div><button type="button" className={common.continueButton} disabled={!canReview} onClick={() => { if (saveDraft()) openInfo("Review Submission", "Your draft has been saved. Review submission is not connected yet; no application has been sent."); }}>Submit for Review</button></section><section className={`${styles.card} ${styles.help}`}><HelpCircleIcon /><div><h2>Need Help?</h2><p>Prepare accurate product information before submitting your listing.</p></div></section></aside>
      </div>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
      <div className={styles.actions}><Link href="/admin/products/new/jewellery-details" className={common.outlineButton}>← <span>Back to {detailTitle}</span><small>Back</small></Link><button type="button" className={common.outlineButton} onClick={saveDraft}>Save Draft</button><button type="submit" form="product-compliance-form" className={common.continueButton}><span>Continue to Media</span><small>Continue</small><ArrowRightIcon /></button></div>
    </div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="compliance-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><header className={styles.dialogHeader}><h2 id="compliance-dialog-title">{info.title}</h2><button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
