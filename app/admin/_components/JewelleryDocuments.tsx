"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowRightIcon, CheckIcon, CloseIcon, DiamondIcon, LeafIcon, ShieldCheckIcon, TruckIcon } from "@/components/Icons";
import { ApplicationProgress, SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { DRAFT_KEY, PREFILL_KEY, parseBusinessDraft } from "./business-information-model";
import { IDENTITY_READY_KEY } from "./payout-account-model";
import { validateIdFile } from "./identity-verification-model";
import {
  daysUntilExpiry, documentDefinitions, documentIssues, DOCUMENTS_DRAFT_KEY,
  getDocumentStatus, isDocumentApplicable, isDocumentRequired, localISODate,
  parseDocumentDraft, PAYOUT_READY_KEY, type DocumentDraft, type DocumentId, type DocumentMetadata, type DocumentStatus,
} from "./jewellery-documents-model";
import common from "./IdentityVerification.module.css";
import styles from "./JewelleryDocuments.module.css";
import { DOCUMENTS_READY_KEY } from "./shipping-returns-model";

type DocumentFile = { file: File; url: string };
type Files = Partial<Record<DocumentId, DocumentFile>>;
const statusLabels: Record<DocumentStatus, string> = {
  "not-uploaded": "Not uploaded", "not-applicable": "Not Applicable", "action-required": "Action Required", pending: "Pending review",
};

function DocumentIcon({ name }: { name: string }) {
  if (name === "diamond" || name === "gem") return <DiamondIcon />;
  if (name === "truck") return <TruckIcon />;
  if (name === "leaf") return <LeafIcon />;
  if (name === "shield") return <ShieldCheckIcon />;
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 2h9l5 5v15H5V2Zm9 0v6h5M8 12h8m-8 4h8" /></svg>;
}

function UploadIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 15v6h16v-6M12 17V3m-5 5 5-5 5 5" /></svg>;
}

function subscribeDraft(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidra-documents-draft", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sidra-documents-draft", callback);
  };
}

function readSnapshot() {
  try {
    return JSON.stringify({
      documents: sessionStorage.getItem(DOCUMENTS_DRAFT_KEY) || "",
      business: localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(PREFILL_KEY) || "",
      identityReady: sessionStorage.getItem(IDENTITY_READY_KEY) === "true",
      payoutReady: sessionStorage.getItem(PAYOUT_READY_KEY) === "true",
    });
  } catch {
    return "";
  }
}

function displayDate(value: string) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(date) : "—";
}

export function JewelleryDocuments() {
  const router = useRouter();
  const snapshot = useSyncExternalStore(subscribeDraft, readSnapshot, () => "");
  const initial = useMemo(() => {
    let saved = { documents: "", business: "", identityReady: false, payoutReady: false };
    try { if (snapshot) saved = JSON.parse(snapshot); } catch { /* Use an empty document draft. */ }
    return { data: parseDocumentDraft(saved.documents), business: parseBusinessDraft(saved.business), identityReady: saved.identityReady, payoutReady: saved.payoutReady };
  }, [snapshot]);
  const [edits, setEdits] = useState<DocumentDraft | null>(null);
  const data = edits ?? initial.data;
  const [files, setFiles] = useState<Files>({});
  const [errors, setErrors] = useState<Partial<Record<DocumentId, string>>>({});
  const [expanded, setExpanded] = useState<Partial<Record<DocumentId, boolean>>>({});
  const [dragging, setDragging] = useState<DocumentId | null>(null);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [info, setInfo] = useState({ title: "", text: "" });
  const fileInputs = useRef<Partial<Record<DocumentId, HTMLInputElement | null>>>({});
  const objectUrls = useRef(new Set<string>());
  const dialog = useRef<HTMLDialogElement>(null);
  const today = localISODate();
  const businessName = initial.business.tradeName || initial.business.legalName || "Your Business";
  const completed = [
    ...(initial.business.legalName && initial.business.address && initial.business.mersis ? [1] : []),
    ...(initial.identityReady ? [2] : []),
    ...(initial.payoutReady ? [3] : []),
  ];
  const statuses = Object.fromEntries(documentDefinitions.map((definition) => [definition.id, getDocumentStatus(definition.id, data, Boolean(files[definition.id]), today)])) as Record<DocumentId, DocumentStatus>;
  const applicable = documentDefinitions.filter((definition) => isDocumentApplicable(definition.id, data));
  const required = documentDefinitions.filter((definition) => isDocumentRequired(definition.id, data));
  const ready = applicable.filter((definition) => statuses[definition.id] === "pending");
  const requiredReady = required.filter((definition) => statuses[definition.id] === "pending");
  const actionRequired = applicable.filter((definition) => statuses[definition.id] === "action-required").length;
  const missing = applicable.filter((definition) => statuses[definition.id] === "not-uploaded").length;
  const percentage = Math.round(ready.length / Math.max(1, applicable.length) * 100);
  const pendingArc = ready.length / Math.max(1, applicable.length) * 360;
  const actionArc = actionRequired / Math.max(1, applicable.length) * 360;
  const expiring = documentDefinitions.map((definition) => ({ ...definition, days: daysUntilExpiry(data.documents[definition.id].expires, today) })).filter((definition) => isDocumentApplicable(definition.id, data) && files[definition.id] && definition.days !== null && definition.days >= 0 && definition.days <= 120).sort((first, second) => first.days! - second.days!);
  const healthItems = [
    { id: "business" as DocumentId, title: "Business certificate provided" },
    { id: "hallmark" as DocumentId, title: data.applicability.hallmark ? "Hallmark document provided" : "Hallmark marked not applicable" },
    { id: "sourcing" as DocumentId, title: "Sourcing declaration provided" },
    { id: "supplier" as DocumentId, title: "Supplier invoices provided" },
    { id: "gemstone" as DocumentId, title: data.applicability.gemstone ? "Gemstone certificates provided" : "Gemstone certificates not applicable" },
  ];
  const health = Math.round(healthItems.filter((item) => statuses[item.id] === "pending" || statuses[item.id] === "not-applicable").length / healthItems.length * 100);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => { urls.forEach((url) => URL.revokeObjectURL(url)); urls.clear(); };
  }, []);

  function updateMetadata(id: DocumentId, field: keyof DocumentMetadata, value: string) {
    setEdits({ ...data, documents: { ...data.documents, [id]: { ...data.documents[id], [field]: value } } });
    setFeedback("");
  }

  function changeApplicability(id: "hallmark" | "gemstone" | "kimberley", applies: boolean) {
    setEdits({ ...data, applicability: { ...data.applicability, [id]: applies } });
    setFeedback("");
  }

  function chooseFile(id: DocumentId, selected?: File) {
    if (!selected) return;
    const error = validateIdFile(selected);
    setErrors((current) => ({ ...current, [id]: error }));
    if (error) return;
    const url = URL.createObjectURL(selected);
    objectUrls.current.add(url);
    const previous = files[id];
    if (previous) { URL.revokeObjectURL(previous.url); objectUrls.current.delete(previous.url); }
    setFiles((current) => ({ ...current, [id]: { file: selected, url } }));
    setExpanded((current) => ({ ...current, [id]: true }));
    if (id === "hallmark" || id === "gemstone" || id === "kimberley") changeApplicability(id, true);
    setFeedback("");
  }

  function removeFile(id: DocumentId) {
    if (files[id]) {
      URL.revokeObjectURL(files[id]!.url);
      objectUrls.current.delete(files[id]!.url);
    }
    setFiles((current) => ({ ...current, [id]: undefined }));
    setErrors((current) => ({ ...current, [id]: "" }));
  }

  function openInfo(title: string, text: string) {
    setInfo({ title, text });
    dialog.current?.showModal();
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(DOCUMENTS_DRAFT_KEY, JSON.stringify(data));
      window.dispatchEvent(new Event("sidra-documents-draft"));
      setFeedback("Document details saved for this browser session. Please reselect document files if you reload or leave this page.");
      return true;
    } catch {
      setFeedback("Your draft could not be saved. Please allow browser storage and try again.");
      return false;
    }
  }

  function continueToShipping(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const incomplete = required.filter((definition) => statuses[definition.id] !== "pending");
    const invalidExtras = applicable.filter((definition) => files[definition.id] && statuses[definition.id] === "action-required");
    const first = incomplete[0] || invalidExtras[0];
    if (first) {
      setFeedback(`Please complete ${first.title} before continuing.`);
      document.getElementById(`document-${first.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (saveDraft()) {
      try {
        sessionStorage.setItem(DOCUMENTS_READY_KEY, "true");
        router.push("/admin/onboarding/shipping-returns");
      } catch {
        setFeedback("The next page could not be opened. Please allow browser storage and try again.");
      }
    }
  }

  function showExpiries() {
    const dated = documentDefinitions.filter((definition) => isDocumentApplicable(definition.id, data) && files[definition.id] && data.documents[definition.id].expires);
    openInfo("Document Expiry Dates", dated.length ? dated.map((definition) => `${definition.title}: ${displayDate(data.documents[definition.id].expires)}${(daysUntilExpiry(data.documents[definition.id].expires, today) ?? 0) < 0 ? " (expired)" : ""}`).join("\n\n") : "No selected documents have an expiry date yet.");
  }

  return <SellerOnboardingFrame current={4} completed={completed} businessName={businessName}>
    <div className={common.columns}>
      <form className={`${common.form} ${styles.form}`} onSubmit={continueToShipping} onInvalidCapture={(event) => {
        const section = (event.target as HTMLElement).closest<HTMLElement>("[data-document-id]");
        const id = section?.dataset.documentId as DocumentId | undefined;
        if (id) flushSync(() => setExpanded((current) => ({ ...current, [id]: true })));
      }}>
        <header className={styles.title}><h2>Jewellery &amp; Trade Documents</h2><p className={common.description}>Upload the required documents to verify your jewellery business, product authenticity and sourcing.<br />This helps us ensure a safe and trusted marketplace for all buyers.</p></header>
        <div className={styles.documentCards}>{documentDefinitions.map((definition) => {
          const id = definition.id;
          const metadata = data.documents[id];
          const file = files[id];
          const status = statuses[id];
          const applies = isDocumentApplicable(id, data);
          const mandatory = isDocumentRequired(id, data);
          const compact = id === "industry" || id === "kimberley";
          const showFields = applies && (!compact || Boolean(expanded[id]) || Boolean(file));
          const issues = file || (submitted && mandatory) ? documentIssues(metadata, today) : [];
          return <section key={id} id={`document-${id}`} data-document-id={id} className={styles.documentCard} data-status={status}>
            <input ref={(input) => { fileInputs.current[id] = input; }} id={`file-${id}`} type="file" accept="application/pdf,image/jpeg,image/png" className={styles.fileInput} aria-label={`Choose ${definition.title} file`} onChange={(event) => { chooseFile(id, event.target.files?.[0]); event.target.value = ""; }} />
            <div className={styles.documentHeader}><span className={styles.documentIcon}><DocumentIcon name={definition.icon} /></span><div className={styles.documentHeading}><h3>{definition.title} {id === "industry" && <span>(Optional)</span>}{id === "kimberley" && <span>(If Applicable)</span>}</h3><p>{definition.description}</p></div><div className={styles.cardActions}><span className={styles.badge} data-status={status}>{status === "pending" ? "◷" : status === "action-required" ? "!" : "○"} {statusLabels[status]}</span>{compact && <button type="button" className={common.outlineButton} onClick={() => fileInputs.current[id]?.click()}>+ {file ? "Replace File" : "Upload File"}</button>}</div></div>
            {(id === "hallmark" || id === "gemstone" || id === "kimberley") && <label className={styles.applicability}><input type="checkbox" checked={data.applicability[id]} onChange={(event) => changeApplicability(id, event.target.checked)} />{id === "kimberley" ? "I handle rough diamonds" : "Applies to my business"}</label>}
            {showFields && <div className={styles.documentBody}><div className={styles.metadata}><div><label htmlFor={`${id}-authority`}>{definition.authorityLabel}</label><input id={`${id}-authority`} value={metadata.authority} onChange={(event) => updateMetadata(id, "authority", event.target.value)} placeholder={definition.authorityPlaceholder} required={mandatory || Boolean(file)} pattern={String.raw`.*\S.*`} /></div><div><label htmlFor={`${id}-number`}>{definition.numberLabel}</label><input id={`${id}-number`} value={metadata.number} onChange={(event) => updateMetadata(id, "number", event.target.value)} placeholder={definition.numberPlaceholder} required={mandatory || Boolean(file)} pattern={String.raw`.*\S.*`} /></div><div><label htmlFor={`${id}-issued`}>Issue Date</label><input id={`${id}-issued`} type="date" value={metadata.issued} onChange={(event) => updateMetadata(id, "issued", event.target.value)} max={today} required={mandatory || Boolean(file)} /></div><div><label htmlFor={`${id}-expires`}>Expiry Date</label><input id={`${id}-expires`} type="date" value={metadata.expires} onChange={(event) => updateMetadata(id, "expires", event.target.value)} min={metadata.issued || undefined} /></div></div>
              {file ? <div className={styles.fileRow}><div className={styles.selectedFile}><span className={styles.fileIcon}><DocumentIcon name="document" /></span><div><strong>{file.file.name}</strong><small>{(file.file.size / 1024 / 1024).toFixed(2)} MB{metadata.issued ? ` · ${displayDate(metadata.issued)}` : ""}</small></div><button type="button" aria-label={`Remove ${definition.title}`} onClick={() => removeFile(id)}><CloseIcon /></button></div><button type="button" className={common.outlineButton} onClick={() => fileInputs.current[id]?.click()}>Replace File</button></div> : <div className={styles.dropzone} data-dragging={dragging === id} onDragOver={(event) => { event.preventDefault(); setDragging(id); }} onDragLeave={() => setDragging(null)} onDrop={(event) => { event.preventDefault(); setDragging(null); chooseFile(id, event.dataTransfer.files[0]); }}><span><UploadIcon /></span><div><p>Drag and drop your file here, or <button type="button" onClick={() => fileInputs.current[id]?.click()}>choose a file</button></p><small>PDF, JPG or PNG (max 10 MB)</small></div><button type="button" className={common.outlineButton} onClick={() => fileInputs.current[id]?.click()}><UploadIcon />Choose File</button></div>}
              {issues.length > 0 && <ul className={styles.issues}>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
            </div>}
            {errors[id] && <p role="alert" className={styles.error}>{errors[id]}</p>}
          </section>;
        })}</div>
        <section className={styles.uploadedSection} aria-labelledby="uploaded-documents-title"><h3 id="uploaded-documents-title">Uploaded Documents</h3><div className={styles.tableScroll}><table><thead><tr><th>Document Name</th><th>Category</th><th>Document Number</th><th>Issue Date</th><th>Expiry Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{documentDefinitions.map((definition) => <tr key={definition.id}><td title={files[definition.id]?.file.name}>{files[definition.id]?.file.name || "—"}</td><td>{definition.category}</td><td>{data.documents[definition.id].number || "—"}</td><td>{displayDate(data.documents[definition.id].issued)}</td><td>{displayDate(data.documents[definition.id].expires)}</td><td><span className={styles.tableBadge} data-status={statuses[definition.id]}>{statusLabels[statuses[definition.id]]}</span></td><td>{files[definition.id] ? <div className={styles.tableActions}><a href={files[definition.id]!.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${definition.title}`}>View</a><button type="button" aria-label={`Remove ${definition.title} file`} onClick={() => removeFile(definition.id)}><CloseIcon /></button></div> : <button type="button" className={styles.uploadTableButton} onClick={() => fileInputs.current[definition.id]?.click()}>Upload</button>}</td></tr>)}</tbody></table></div></section>
        {feedback && <p role="status" className={common.feedback}>{feedback}</p>}
        <footer className={common.formActions}><Link href="/admin/onboarding/payout-account" className={common.outlineButton}>← Back</Link><div><button type="button" className={common.outlineButton} onClick={saveDraft}><DocumentIcon name="document" />Save Draft</button><button type="submit" className={common.continueButton}>Continue to Shipping &amp; Returns<ArrowRightIcon /></button></div></footer>
      </form>
      <aside className={common.rightRail} aria-label="Document application information">
        <ApplicationProgress current={4} completed={completed} />
        <section><h3>Document Verification Status</h3><div className={styles.verificationChart}><div className={styles.donut} role="img" aria-label={`${percentage}% prepared. ${ready.length} pending review, ${actionRequired} require action, ${missing} not uploaded.`} style={{ background: `conic-gradient(#ffc05c 0deg ${pendingArc}deg, #ff875b ${pendingArc}deg ${pendingArc + actionArc}deg, #e5e6e8 ${pendingArc + actionArc}deg 360deg)` }}><div><strong>{percentage}%</strong><small>Prepared</small></div></div><ul><li><span data-tone="verified" />Verified <b>0</b></li><li><span data-tone="pending" />Pending <b>{ready.length}</b></li><li><span data-tone="action" />Action required <b>{actionRequired}</b></li><li><span data-tone="missing" />Not uploaded <b>{missing}</b></li></ul></div></section>
        <section><div className={styles.railHeading}><h3>Required Documents</h3><span>{requiredReady.length}/{required.length}</span></div><ul className={styles.checklist}>{required.map((definition) => <li key={definition.id} data-ready={statuses[definition.id] === "pending"}><span>{statuses[definition.id] === "pending" ? <CheckIcon /> : statuses[definition.id] === "action-required" ? "!" : "○"}</span><a href={`#document-${definition.id}`}>{definition.id === "business" ? "Business certificate" : definition.id === "hallmark" ? "Hallmark / Assay document" : definition.id === "gemstone" ? "Gemstone & diamond certificate" : definition.id === "kimberley" ? "Kimberley Process certificate" : "Supplier/source invoices"}</a></li>)}</ul></section>
        <section><h3>Conditional Documents</h3><div className={styles.conditional}><span><ShieldCheckIcon /></span><div><a href="#document-kimberley">Kimberley Process (if applicable)</a><p>{data.applicability.kimberley ? "Required for your selected activity" : "Not applicable for your business"}</p></div></div></section>
        <section><div className={styles.railHeading}><h3>Optional Documents</h3><span>{statuses.industry === "pending" ? 1 : 0}/1</span></div><div className={styles.conditional}><span><DocumentIcon name="document" /></span><div><a href="#document-industry">RJC / Industry certifications</a><p data-status={statuses.industry}>{statusLabels[statuses.industry]}</p></div></div></section>
        <section><div className={styles.railHeading}><h3>Expiring Soon</h3><button type="button" onClick={showExpiries}>View All →</button></div>{expiring.length ? <ul className={styles.expiring}>{expiring.slice(0, 2).map((definition) => <li key={definition.id}><span aria-hidden="true">◷</span><div><a href={`#document-${definition.id}`}>{data.documents[definition.id].authority || definition.title}</a><strong>{definition.days === 0 ? "Expires today" : `Expires in ${definition.days} days`}</strong><small>{displayDate(data.documents[definition.id].expires)}</small></div></li>)}</ul> : <p className={styles.emptyExpiry}>No selected documents expire in the next 120 days.</p>}</section>
        <section><h3>Source &amp; Provenance Health</h3><div className={styles.healthLabel} data-good={health >= 80}>{health >= 80 ? "Good" : health >= 40 ? "In progress" : "Needs attention"}</div><div className={styles.healthMeter}><div><span style={{ width: `${health}%` }} /></div><span>{health}%</span></div><ul className={styles.healthChecklist}>{healthItems.map((item) => <li key={item.id} data-ready={statuses[item.id] === "pending" || statuses[item.id] === "not-applicable"}><span>{statuses[item.id] === "pending" || statuses[item.id] === "not-applicable" ? <CheckIcon /> : "!"}</span>{item.title}</li>)}</ul></section>
        <section className={common.support}><DocumentIcon name="shield" /><div><h3>Need Help?</h3><p>Our team is here to help you with document requirements.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Jewellery Document Guide", "Select clear PDF, JPG or PNG files under 10 MB. Enter the authority, document number and issue date exactly as shown on each document. Leave expiry blank if no expiry date is shown. Mark hallmark, gemstone and Kimberley documents according to your business activity. Document verification is not connected yet.")}>View Document Guide<ArrowRightIcon /></button><button type="button" className={common.outlineButton} onClick={() => openInfo("Contact Support", "Seller support is not connected yet. Save your draft details and return to this page later.")}>Contact Support<ArrowRightIcon /></button></section>
      </aside>
    </div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="documents-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><h2 id="documents-dialog-title">{info.title}</h2><p className={styles.dialogText}>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
