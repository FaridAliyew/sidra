"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDownIcon, CloseIcon, HelpCircleIcon, ShieldCheckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SettingsNavigation } from "./SettingsNavigation";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { AGREEMENT_CASE_KEY, parseAgreementCase } from "./seller-agreement-model";
import { useAdminApiResource } from "./admin-api-data";
import { workspaceRequest } from "@/lib/seller-workspace/client";
import { agreementReadState, agreementFeeRows, agreementFeeDetails, agreementContent, agreementDate, agreementRecord, agreementText } from "./agreement-api-data";
import { loadShipmentFiles, saveShipmentFiles, shipmentFileIssue, type ShipmentFile } from "./prepare-shipment-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import d from "./OrderDetails.module.css";
import styles from "./SellerAgreement.module.css";

function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("sidra-agreement-draft", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-agreement-draft", callback); }; }
function snapshot() { try { return sessionStorage.getItem(AGREEMENT_CASE_KEY) || ""; } catch { return ""; } }
function screenSubscribe(callback: () => void) { const query = window.matchMedia("(max-width: 1000px)"); query.addEventListener("change", callback); return () => query.removeEventListener("change", callback); }
function Badge({ children }: { children: ReactNode }) { return <span className={styles.badge} data-status={String(children)}>{children}</span>; }
function Rows({ rows }: { rows: [string, ReactNode][] }) { return <dl className={styles.rows}>{rows.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>; }

export function SellerAgreement() {
  const currentResource = useAdminApiResource<Record<string, unknown>>("currentAgreement");
  const acceptedResource = useAdminApiResource<unknown[]>("acceptedAgreements");
  const restrictionResource = useAdminApiResource<unknown[]>("restrictions");
  const { published, acceptance, history, previous, previousVersion, change, restriction } = agreementReadState(currentResource.data, acceptedResource.data, restrictionResource.data);
  const agreementSections = agreementContent(published);
  const currentAcceptance = acceptance?.agreementVersionId === published?.id ? acceptance : null;
  const changeNotice = agreementRecord(change?.adverseNotice);
  const serviceNote = currentResource.error || acceptedResource.error || restrictionResource.error || (published ? "Agreement data is supplied by the service. Case drafts remain local and are not submitted." : "The service has not supplied a published agreement. Case drafts remain local and are not submitted.");
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const saved = parseAgreementCase(raw);
  const narrow = useSyncExternalStore(screenSubscribe, () => window.matchMedia("(max-width: 1000px)").matches, () => false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState("info");
  const [viewedVersion, setViewedVersion] = useState<Record<string, unknown> | null>(null);
  const dialogSections = agreementContent(viewedVersion);
  const [info, setInfo] = useState({ title: "", text: "" });
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [evidence, setEvidence] = useState<ShipmentFile[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const feeSection = useRef<HTMLElement>(null);
  useEffect(() => { let active = true; loadShipmentFiles("agreement:case-evidence").then((files) => { if (active) { setEvidence(files); setReady(true); } }).catch(() => { if (active) setFeedback("Document storage is unavailable. Reload to retry; existing evidence has not been overwritten."); }); return () => { active = false; }; }, []);
  function open(title: string, text: string) { setMode("info"); setInfo({ title, text }); setFeedback(""); dialog.current?.showModal(); }
  async function openVersion(showPrevious = false) {
    let selected = showPrevious ? previousVersion : published;
    try {
      if (showPrevious && !selected && Number.isSafeInteger(previous?.agreementVersionId)) selected = await workspaceRequest<Record<string, unknown>>("agreement", { versionId: Number(previous?.agreementVersionId) });
      if (!selected) { open("Agreement", currentResource.error || "The service has not supplied this agreement version."); return; }
      setViewedVersion(selected); setMode(showPrevious ? "previous" : "current");
      setInfo({ title: (showPrevious ? "Previously Accepted Version · " : "Current Agreement · ") + agreementText(selected.versionCode), text: "" }); dialog.current?.showModal();
    } catch (error) { open("Agreement", error instanceof Error ? error.message : "The agreement could not be loaded."); }
  }
  function openCase(category: "appeal" | "support") { setMode(category); setInfo({ title: category === "appeal" ? "Restriction / Suspension Appeal" : "Support Case Draft", text: "" }); setMessage(saved?.category === category ? saved.message : ""); setFeedback(""); dialog.current?.showModal(); }
  function saveCase() { if (!message.trim()) { setFeedback("Write an explanation before saving the draft."); return; } try { sessionStorage.setItem(AGREEMENT_CASE_KEY, JSON.stringify({ category: mode === "appeal" ? "appeal" : "support", message: message.trim(), at: new Date().toISOString() })); window.dispatchEvent(new Event("sidra-agreement-draft")); setFeedback("Case draft saved in this browser. No appeal or support message was submitted, and no restriction was changed."); } catch { setFeedback("The case draft could not be saved. Check browser storage and retry."); } }
  async function upload(files: FileList | null) { if (!files || busy || !ready) return; const incoming = Array.from(files); const issue = incoming.map((file) => shipmentFileIssue(file, "insurance")).find(Boolean); if (issue) { setFeedback(issue); return; } if (evidence.length + incoming.length > 5) { setFeedback("Upload up to five supporting documents."); return; } setBusy(true); try { const next = [...evidence, ...incoming.map((file): ShipmentFile => ({ id: crypto.randomUUID(), kind: "insurance", name: file.name, type: file.type, size: file.size, blob: file }))]; await saveShipmentFiles("agreement:case-evidence", next); setEvidence(next); setFeedback("Supporting documents saved on this device. They have not been submitted."); } catch { setFeedback("The documents could not be saved."); } finally { setBusy(false); } }
  async function remove(id: string) { if (busy) return; setBusy(true); try { const next = evidence.filter((file) => file.id !== id); await saveShipmentFiles("agreement:case-evidence", next); setEvidence(next); } catch { setFeedback("The document could not be removed."); } finally { setBusy(false); } }
  function downloadEvidence(file: ShipmentFile) { const url = URL.createObjectURL(file.blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = file.name; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  function card(id: string, title: string, children: ReactNode, badge?: ReactNode) { const isOpen = expanded[id] ?? (!narrow || ["current", "fees"].includes(id)); return <section className={`${styles.card} ${styles[id] || ""}`} ref={id === "fees" ? feeSection : undefined}><button className={styles.heading} aria-expanded={isOpen} aria-controls={`agreement-${id}`} onClick={() => setExpanded((current) => ({ ...current, [id]: !isOpen }))}><h2>{title}</h2><span>{badge}<ChevronDownIcon /></span></button><div className={styles.body} hidden={!isOpen} id={`agreement-${id}`}>{children}</div></section>; }
  function showFees() { setExpanded((current) => ({ ...current, fees: true })); requestAnimationFrame(() => feeSection.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  const fees: [string, ReactNode][] = agreementFeeRows(published);
  const settingsNav = <SettingsNavigation current="agreement" onInfo={open} />;
  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="" fill unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><nav><Link href="/admin/settings">Settings</Link> › <span>Seller Agreement &amp; Fees</span></nav><h1>Seller Agreement &amp; Fees</h1><p>Review your marketplace agreement, fee structure and important commercial terms.</p><p className={base.signature}>Clear Rules<br />Fair Partnership<br />Lasting Growth</p></div>;
  return <SellerOnboardingFrame current={0} completed={[]} businessName="Lumea Jewellery" review dashboard activeSection="Settings" settingsSubnav={settingsNav} headerContent={header} promotionTitle={<>Build Jewellery<br />Businesses Together</>} promotionDescription="Trusted platform. Fair rules. Sustainable growth." onNavigate={(title) => open(title, "This service is not connected yet.")}>
    <div className={styles.page}><p className={d.sampleNote}>{serviceNote}</p><div className={styles.top}>
      {card("current", "▤ Current Agreement", <><Rows rows={[["Version", agreementText(published?.versionCode)], ["Effective Date", agreementDate(published?.effectiveFrom)], ["Accepted On", agreementDate(currentAcceptance?.acceptedAt,true)]]} /><div className={styles.buttons}><button className={d.primary} onClick={() => openVersion()}>◉ View Agreement</button><a className={d.secondary} href="/admin/settings/agreement/document?version=current" download>↧ Download PDF</a></div></>, <Badge>{agreementText(published?.status)}</Badge>)}
      {card("previous", "▤ Previously Accepted Version", <><Rows rows={[["Version", agreementText(previous?.versionCode)], ["Accepted On", agreementDate(previous?.acceptedAt,true)]]} /><button className={d.secondary} onClick={() => openVersion(true)}>View Previous Version</button></>)}
      {card("fees", "% Fee Schedule (Current)", <><Rows rows={fees} /><button className={d.secondary} onClick={() => open("Fee Schedule", agreementFeeDetails(published))}>▤ View Fee Schedule</button></>)}
    </div>
    {card("change", "⚑ Commercial Term Change", <div className={styles.changeContent}><p>Commercial terms, fees or policies may change. The connected agreement service provides the authoritative terms, effective dates and notification records.</p><div><small>Latest Change</small><p>{agreementText(change?.title)}<br />Notified on {agreementDate(changeNotice?.noticeAt)}<br />Effective from {agreementDate(change?.effectiveFrom)}</p><button className={d.secondary} onClick={() => open("Commercial Term Change Notice", [agreementText(change?.title),agreementText(change?.versionCode),agreementDate(changeNotice?.noticeAt),agreementDate(change?.effectiveFrom)].join(String.fromCharCode(10)))}>View Notice</button></div></div>)}
    <div className={styles.mainGrid}><section className={styles.contents}><h2>▤ Agreement Content</h2>{agreementSections.map((section, index) => <details key={section.title}><summary><span>{index + 1}</span><ShieldCheckIcon /><div><strong>{section.title}</strong><small>{section.summary}</small></div><ChevronDownIcon /></summary><p>{section.text}</p>{index === 2 && <button className={styles.textLink} onClick={showFees}>View current sample fee schedule →</button>}</details>)}</section><aside className={styles.side}>
      {card("appeal", "⚠ Restriction / Suspension Appeal", <><Rows rows={[["Current Status", <Badge key="status">{agreementText(restriction?.status)}</Badge>], ["Reason", agreementText(restriction?.reasonText??restriction?.reasonCode)], ["Reference", agreementText(restriction?.caseNumber)], ["Applied On", agreementDate(restriction?.createdAt,true)]]} /><p className={styles.description}>Review the reason and prepare an explanation with supporting documents.</p><button className={d.primary} onClick={() => openCase("appeal")}>⚖ Submit Appeal</button></>, <Badge>{agreementText(restriction?.status)}</Badge>)}
      {card("acknowledgement", "✓ Your Acknowledgement", <><p className={styles.description}>Viewing or downloading does not create agreement acceptance.</p><Rows rows={[["Accepted Version", agreementText(acceptance?.versionCode)], ["Accepted On", agreementDate(acceptance?.acceptedAt,true)]]} /><button className={d.secondary} onClick={() => open("Acceptance History", history.map(row=>agreementText(row.versionCode)+" · "+agreementDate(row.acceptedAt,true)).join(String.fromCharCode(10)) || acceptedResource.error || "No acceptance history was returned by the service.")}>View Acceptance History</button></>, <Badge>{acceptance?"Acknowledged":"—"}</Badge>)}
      <section className={styles.support}><h2><HelpCircleIcon /> Need Help?</h2><p>Our support team can help with agreements, fees or restrictions.</p><div className={styles.buttons}><button className={d.primary} onClick={() => openCase("support")}>Contact Support</button><button className={d.secondary} onClick={() => openCase("support")}>Open a Case</button></div>{saved && <small>Local {saved.category} draft available · Not submitted</small>}</section>
    </aside></div></div>
    <dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="agreement-dialog-title"><header><h2 id="agreement-dialog-title">{info.title}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header>{mode === "current" || mode === "previous" ? <><p className={styles.description}>{agreementText(viewedVersion?.title)}</p>{dialogSections.map((section, index) => <div key={section.title}><h3>{index + 1}. {section.title}</h3><p>{section.text}</p></div>)}<a className={d.secondary} href={`/admin/settings/agreement/document?version=${mode}`} download>Download Sample PDF</a></> : mode === "appeal" || mode === "support" ? <form onSubmit={(event) => { event.preventDefault(); saveCase(); }}><p className={styles.description}>Prepare a local case draft. A connected support service is required to submit it.</p>{mode === "appeal" && <p>{agreementText(restriction?.caseNumber)}</p>}<label>{mode === "appeal" ? "Appeal Explanation" : "Support Message"}<textarea rows={6} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} /></label><label className={styles.upload}>↥ Add Supporting Documents<input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={!ready || busy} onChange={(event) => { void upload(event.target.files); event.target.value = ""; }} /></label><small>PDF, JPG, PNG or WEBP · Max 10 MB each · Up to 5 files</small><ul className={styles.evidence}>{evidence.map((file) => <li key={file.id}><button type="button" onClick={() => downloadEvidence(file)}>{file.name}</button><button type="button" aria-label={`Remove ${file.name}`} disabled={busy} onClick={() => void remove(file.id)}><CloseIcon /></button></li>)}</ul>{feedback && <p role="status" className={styles.feedback}>{feedback}</p>}<footer><button type="button" className={d.secondary} onClick={() => dialog.current?.close()}>Close</button><button className={d.primary} disabled={busy}>Save Case Draft</button></footer></form> : <><p className={styles.info}>{info.text}</p><button className={d.primary} onClick={() => dialog.current?.close()}>Close</button></>}</dialog>
  </SellerOnboardingFrame>;
}
