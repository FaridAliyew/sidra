"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, ChevronDownIcon, CloseIcon, CreditCardIcon, HelpCircleIcon, ShieldCheckIcon, UserIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { DRAFT_KEY } from "./business-information-model";
import { ownerIssues, passwordIssues, sampleSessions, SECURITY_DRAFT_KEY, type SecurityDraft } from "./settings-security-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import d from "./OrderDetails.module.css";
import styles from "./SettingsSecurity.module.css";
import { useAdminApiResource } from "./admin-api-data";
import { useSellerProfile } from "./SellerSessionBoundary";
import { settingsSupportHistory, settingsPrivacyHistory, settingsRestrictionDetails } from "./settings-service-details";
import { workspaceRequest } from "@/lib/seller-workspace/client";
import { settingsInitial, settingsAgreement, settingsNotices, ownerUpdates, ownerVerification, securityList, securityObject, type SecurityProfileData, type SecurityLegalData, type SecurityRecord } from "./settings-security-api";

function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("sidra-security-draft", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-security-draft", callback); }; }
function screenSubscribe(callback: () => void) { const query = window.matchMedia("(max-width: 1000px)"); query.addEventListener("change", callback); return () => query.removeEventListener("change", callback); }
function snapshot() { try { return JSON.stringify({ draft: sessionStorage.getItem(SECURITY_DRAFT_KEY) || "", business: localStorage.getItem(DRAFT_KEY) || "" }); } catch { return ""; } }
function Badge({ children }: { children: ReactNode }) { return <span className={styles.badge} data-status={String(children)}>{children}</span>; }
function Rows({ values }: { values: [string, ReactNode][] }) { return <dl className={styles.rows}>{values.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>; }
function LockIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="12" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3" /></svg>; }

export function SettingsSecurity() {
  const router = useRouter();
  const actorId = useSellerProfile()?.id;
  const accountResource = useAdminApiResource<SecurityRecord>("account");
  const communicationsResource = useAdminApiResource<SecurityRecord[]>("communications");
  const privacyResource = useAdminApiResource<SecurityRecord[]>("privacyRequests");
  const profileResource = useAdminApiResource<SecurityProfileData>("profile");
  const legalResource = useAdminApiResource<SecurityLegalData>("legal");
  const agreementResource = useAdminApiResource<SecurityRecord>("currentAgreement");
  const noticesResource = useAdminApiResource<SecurityRecord[]>("notices");
  const restrictionsResource = useAdminApiResource<SecurityRecord[]>("restrictions");
  const ownerSubmissionLock = useRef(false);
  const agreementNotices = useMemo(() => settingsNotices(noticesResource.data, agreementResource.data), [noticesResource.data, agreementResource.data]);
  const agreement = settingsAgreement(agreementResource.data);
  const restrictionStates = [...new Set(securityList(restrictionsResource.data).flatMap((item) => typeof item.status === "string" ? [item.status] : []))];
  const restrictionLabel = restrictionsResource.data ? restrictionStates.length ? restrictionStates.join(", ") : "No restrictions returned" : "Unavailable";
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const narrow = useSyncExternalStore(screenSubscribe, () => window.matchMedia("(max-width: 1000px)").matches, () => false);
  const initial = useMemo(() => settingsInitial(raw, profileResource.data, legalResource.data, agreementNotices.map((notice) => notice.id)), [raw, profileResource.data, legalResource.data, agreementNotices]);
  const [edited, setEdited] = useState<SecurityDraft | null>(null);
  const draft = edited || initial.draft;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState("info");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [operationFeedback, setFeedback] = useState("");
  const feedback = operationFeedback || profileResource.error || legalResource.error || agreementResource.error || noticesResource.error || restrictionsResource.error || accountResource.error;
  const [formError, setFormError] = useState("");
  const [owner, setOwner] = useState<SecurityDraft["owner"]>(initial.draft.owner);
  const [password, setPassword] = useState({ current: "", next: "", confirm: "" });
  const [selectedSession, setSelectedSession] = useState("");
  const [message, setMessage] = useState("");
  const [noticeId, setNoticeId] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const businessName = initial.business.legalName || "Not provided";
  function update(patch: Partial<SecurityDraft>) { setEdited({ ...draft, ...patch }); }
  function open(title: string, text: string) { setMode("info"); setInfo({ title, text }); setFormError(""); dialog.current?.showModal(); }
  function openForm(nextMode: string, title: string) { setMode(nextMode); setInfo({ title, text: "" }); setFormError(""); setOwner({ ...draft.owner }); setPassword({ current: "", next: "", confirm: "" }); setMessage(nextMode === "support" ? draft.support : draft.appeal); dialog.current?.showModal(); }
  function save(patch: Partial<SecurityDraft> = {}) { const next = { ...draft, ...patch, savedAt: new Date().toISOString() }; const issues = ownerIssues(next.owner); if (issues.length) { setFeedback(issues.join(" ")); return false; } try { sessionStorage.setItem(SECURITY_DRAFT_KEY, JSON.stringify(next)); setEdited(next); window.dispatchEvent(new Event("sidra-security-draft")); setFeedback("Security preferences and requests saved as local drafts. Account, authentication and live sessions are unchanged."); return true; } catch { setFeedback("The draft could not be saved. Check browser storage and retry."); return false; } }
  async function submit() {
    if (mode === "owner") {
      if (ownerSubmissionLock.current) return;
      const issues = ownerIssues(owner);
      if (issues.length) { setFormError(issues.join(" ")); return; }
      if (!save({ owner })) return;
      if (!actorId) { setFormError("Sign in again before saving account details."); return; }
      ownerSubmissionLock.current = true;
      const confirmed: string[] = [];
      let accepted = "";
      try {
        const [freshLegal, freshProfile] = await Promise.all([workspaceRequest<SecurityLegalData>("legal", {}, undefined, undefined, actorId), workspaceRequest<SecurityProfileData>("profile", {}, undefined, undefined, actorId)]);
        const updates = ownerUpdates(owner, freshLegal, freshProfile);
        if (!updates) throw new Error("Complete current legal and profile context is required to save these fields.");
        if (updates.legal) {
          await workspaceRequest("saveLegal", {}, updates.legal, undefined, actorId);
          accepted = "representative name";
          const reloaded = await workspaceRequest<SecurityLegalData>("legal", {}, undefined, undefined, actorId);
          if (Object.keys(updates.legal).some((key) => reloaded[key] !== updates.legal![key])) throw new Error("Legal values could not be confirmed by the separate read.");
          confirmed.push(accepted); accepted = "";
        }
        if (updates.profile) {
          await workspaceRequest("saveProfile", {}, updates.profile, undefined, actorId);
          accepted = "business contact details";
          const reloaded = await workspaceRequest<SecurityProfileData>("profile", {}, undefined, undefined, actorId);
          if ((Object.keys(updates.profile) as (keyof SecurityProfileData)[]).some((key) => reloaded[key] !== updates.profile![key])) throw new Error("Profile values could not be confirmed by the separate read.");
          confirmed.push(accepted); accepted = "";
        }
        setFeedback(confirmed.length ? "Local draft retained. Saved and reloaded from the service: " + confirmed.join(", ") + ". This save does not confirm contact verification or a change of account ownership or permissions." : "Local owner draft saved. No supported server values changed.");
        profileResource.refresh(); legalResource.refresh();
        dialog.current?.close();
      } catch (error) {
        const detail = error instanceof Error ? error.message : "The owner save result could not be confirmed.";
        const result = "Your local owner draft is saved. " + (confirmed.length ? "Confirmed: " + confirmed.join(", ") + ". " : "") + (accepted ? "The " + accepted + " save was accepted but not confirmed by readback. " : "") + detail;
        setFormError(result); setFeedback(result);
      } finally { ownerSubmissionLock.current = false; }
      return;
    }
    if (mode === "password") { const issues = passwordIssues(password.current, password.next, password.confirm); if (issues.length) { setFormError(issues.join(" ")); return; } setPassword({ current: "", next: "", confirm: "" }); setMode("info"); setInfo({ title: "Password Service Not Connected", text: "The form passed local format checks. Your password has not been changed. A connected authentication service is required to verify the current password and complete the change." }); }
    if (mode === "support" || mode === "appeal") { if (!message.trim()) { setFormError("Write a message before saving the draft."); return; } if (save({ [mode]: message.trim() })) { setFormError("Draft saved locally. No support message or appeal was submitted."); } }
  }
  function revoke() { const target = sampleSessions.find((session) => session.id === selectedSession && !session.current); if (!target) { setFeedback("Select a non-current sample session first."); return; } update({ revocations: [...new Set([...draft.revocations, target.id])] }); setFeedback(`Revocation request for ${target.device} prepared locally. Save the draft to keep it. The session has not been revoked.`); }
  function viewNotice(id: string) { const notice = agreementNotices.find((item) => item.id === id); if (!notice) return; setNoticeId(id); setMode("notice"); setInfo({ title: notice.description, text: `${notice.date} · ${notice.type} · ${notice.version}\n${notice.body}` }); setFormError(""); dialog.current?.showModal(); }
  function downloadAgreement() {
    const published = securityObject(agreementResource.data?.currentPublished);
    if (published.status !== "PUBLISHED" || typeof published.id !== "number") { setFeedback(agreementResource.error || "No current published agreement document is available."); return; }
    router.push("/admin/settings/agreement/document?version=current");
  }
  function viewFees() {
    const published = securityObject(agreementResource.data?.currentPublished);
    const feeSchedules = securityList(published.feeSchedules);
    const value = (item: SecurityRecord, key: string) => typeof item[key] === "number" && Number.isFinite(item[key]) ? String(item[key]) : "Unavailable";
    const details = published.status === "PUBLISHED" && feeSchedules.length ? feeSchedules.map((item) =>
      "Tax category: " + (typeof item.taxCategory === "string" ? item.taxCategory : "Unavailable") +
      " · Commission rate: " + value(item, "commissionRate") + " · Payment fee rate: " + value(item, "paymentFeeRate") +
      " · Listing fee: " + value(item, "listingFeeAmount") + " " + (typeof item.currency === "string" ? item.currency : "")
    ).join("\n") : agreementResource.error || "No current published fee schedule is available.";
    open("Fee Schedule", details);
  }
  function section(id: string, title: string, children: ReactNode, badge?: ReactNode) { const isOpen = expanded[id] ?? (!narrow || id === "owner"); return <section className={styles.section} data-section={id}><button className={styles.heading} aria-expanded={isOpen} aria-controls={`security-${id}`} onClick={() => setExpanded((current) => ({ ...current, [id]: !isOpen }))}><span>{id === "owner" ? <UserIcon /> : id === "password" ? <LockIcon /> : id === "support" ? <HelpCircleIcon /> : id === "sessions" ? <CreditCardIcon /> : <ShieldCheckIcon />}<h2>{title}</h2></span><span>{badge}<ChevronDownIcon /></span></button><div className={styles.body} id={`security-${id}`} hidden={!isOpen}>{children}</div></section>; }
  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="" fill unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><nav><Link href="/admin/settings">Settings</Link> › <span>Settings &amp; Security</span></nav><h1>Settings &amp; Security</h1><p>Manage your account, security, agreements and preferences.</p><p className={base.signature}>Your<br />Jewellery<br />Business<br />Together</p></div>;
  return <SellerOnboardingFrame current={0} completed={[]} businessName={profileResource.data?.displayName || ""} review dashboard activeSection="Settings" headerContent={header} promotionTitle={<>A Trusted Marketplace<br />for Timeless Beauty</>} promotionDescription="Secure tools for your jewellery business." onNavigate={(title) => open(title, "This service is not connected yet.")}>
    <div className={styles.page}><p className={d.sampleNote}>Owner, agreement and notice data use the seller service. Sessions, MFA and other unsupported security actions remain local previews.</p>{feedback && <p role="status" className={d.feedback}>{feedback}</p>}<div className={styles.grid}><div className={styles.left}>
      {section("owner", "Account Owner", <><div className={styles.editRow}><button className={d.secondary} onClick={() => openForm("owner", "Edit Account Owner")}>Edit</button></div><Rows values={[["Authorized Representative", draft.owner.name], ["Business Name", businessName], ["Business Email", <span key="email" className={styles.contact}>{draft.owner.email}<Badge>{draft.owner.email !== initial.ownerBaseline.email ? "Draft change" : ownerVerification(draft.owner.email, legalResource.data, "email")}</Badge></span>], ["Phone Number", <span key="phone" className={styles.contact}>{draft.owner.phone}<Badge>{draft.owner.phone !== initial.ownerBaseline.phone ? "Draft change" : ownerVerification(draft.owner.phone, legalResource.data, "phone")}</Badge></span>], ["Role", typeof accountResource.data?.role === "string" ? accountResource.data.role : "Unavailable"]]} /><div className={styles.staff}><UserIcon /><div><strong>Staff Delegation</strong><p>Adding team members and role management will be available in a future release.</p></div><Badge>Coming Soon</Badge></div></>)}
      {section("sessions", "Active Sessions", <><div className={styles.success}><ShieldCheckIcon /><div><strong>No unusual login activity (sample)</strong><p>This is a sample session list; live account monitoring is not connected.</p></div></div><div className={styles.table}><table><thead><tr><th>Device / Browser</th><th>Location</th><th>Last Active</th><th>Status</th></tr></thead><tbody>{sampleSessions.map((session) => <tr key={session.id}><td><label><input type="radio" name="session" disabled={session.current} checked={selectedSession === session.id} onChange={() => setSelectedSession(session.id)} /><span><strong>{session.device}</strong><small>{session.browser}</small></span></label></td><td>{session.location}</td><td>{session.at}</td><td><Badge>{draft.revocations.includes(session.id) ? "Revocation draft" : session.current ? "Current (sample)" : "Active (sample)"}</Badge></td></tr>)}</tbody></table></div><div className={styles.buttons}><button className={d.secondary} onClick={() => open("Review Sessions", sampleSessions.map((item) => `${item.device} · ${item.browser} · ${item.location} · ${item.current ? "Current (sample)" : "Active (sample)"}`).join("\n"))}>Review Sessions</button><button className={d.danger} onClick={revoke}>Revoke Session</button></div></>, <Badge>3 sample sessions</Badge>)}
      {section("history", "Agreement & Notice History", <div className={styles.table}><table><thead><tr>{["Date", "Type", "Description", "Status", "Action"].map((title) => <th key={title}>{title}</th>)}</tr></thead><tbody>{agreementNotices.map((notice) => <tr key={notice.id}><td>{notice.date}</td><td>{notice.type}</td><td>{notice.description}</td><td><Badge>{draft.acknowledgements.includes(notice.id) ? "Local acknowledgement" : notice.status}</Badge></td><td><button className={styles.textLink} onClick={() => viewNotice(notice.id)}>View</button></td></tr>)}</tbody></table></div>)}
      {section("privacy", "Privacy & Audit", <><p className={styles.description}>Bank details and business information are private. Security-sensitive actions require server-side authentication and audit logging.</p><button className={styles.textLink} onClick={() => open("Privacy & Audit", settingsPrivacyHistory(privacyResource.data, privacyResource.loading, privacyResource.error))}>View Privacy & Audit →</button></>)}
    </div><div className={styles.right}>
      {section("password", "Password & MFA", <><div className={styles.passwordRow}><div><strong>Password &nbsp; ••••• •••••</strong><p>Last changed: 12 Aug 2026 (sample)</p></div><button className={d.secondary} onClick={() => openForm("password", "Change Password")}>Change Password</button></div><div className={styles.mfaTitle}><ShieldCheckIcon /><div><strong>Two-Factor Authentication</strong><p>Protect your account with an authenticator and a backup method.</p></div><Badge>Enabled (sample)</Badge></div><Rows values={[["Authenticator App", "Enabled (sample)"], ["Backup Method", initial.baseline.owner.phone], ["Recovery Codes", <span key="codes" className={styles.contact}>8 codes (sample)<button className={styles.textLink} onClick={() => open("Recovery Codes", "Recovery codes require an authenticated account service. No real recovery codes are stored or displayed by this demo. Connect authentication to view or regenerate your codes.")}>View Codes</button></span>]]} /><label className={styles.alerts}><input type="checkbox" checked={draft.alerts} onChange={(event) => update({ alerts: event.target.checked })} /><div><strong>Security Alerts</strong><small>Email notification preference draft</small></div><Badge>{draft.alerts ? "Enabled (draft)" : "Disabled (draft)"}</Badge></label></>, <Badge>Enabled (sample)</Badge>)}
      {section("sensitive", "Sensitive Actions", <><p className={styles.description}>The following actions require re-authentication and MFA in the connected service.</p><ul className={styles.sensitive}>{["Bank account / payout details changes", "Business ownership or legal entity changes", "Email or phone number changes", "High-value product approvals", "Other security-sensitive actions"].map((title) => <li key={title}><button onClick={() => open("Step-up Verification", `${title}\nA connected authentication service must verify your identity before this action can be completed. This demo does not grant authorization.`)}><LockIcon />{title}</button></li>)}</ul></>, <Badge>Protected (sample)</Badge>)}
      {section("agreement", "Seller Agreement & Fees", <><Rows values={[["Current Agreement Version", <span key="version" className={styles.contact}>{agreement.current}<button className={d.secondary} onClick={() => router.push("/admin/settings/agreement")}>View</button><button className={d.secondary} onClick={downloadAgreement}>Download</button></span>], ["Accepted Version", agreement.accepted], ["Marketplace Commission", agreement.commission], ["Payment Processing Fee", agreement.payment], ["Shipping Fee (if using Sidra)", "Varies by carrier"], ["Optional Services", "Featured placement, etc."]]} /><button className={styles.textLink} onClick={viewFees}>View Fee Details →</button><p className={styles.notice}>ⓘ Any live restriction or fee reason must come from the connected account service.</p></>)}
      <div className={styles.bottomCards}>{section("appeal", "Restriction / Suspension & Appeal", <><Badge>{restrictionLabel}</Badge><p className={styles.description}>{settingsRestrictionDetails(restrictionsResource.data, restrictionsResource.loading, restrictionsResource.error)}</p><button className={d.secondary} onClick={() => openForm("appeal", "Prepare Appeal Draft")}>Prepare Appeal Draft</button></>, <Badge>{restrictionLabel}</Badge>)}{section("support", "Support", <><p className={styles.description}>Need help with your account, security or compliance? Prepare a support request.</p><div className={styles.buttons}><button className={d.secondary} onClick={() => openForm("support", "Support Request Draft")}>Contact Support</button><button className={d.secondary} onClick={() => open("Support Cases", settingsSupportHistory(communicationsResource.data, communicationsResource.loading, communicationsResource.error, draft.support))}>View Support Cases</button></div></>)}</div>
    </div></div><footer className={styles.saveBar}><button className={d.primary} onClick={() => save()}>Save Security Settings <ArrowRightIcon /></button></footer></div>
    <dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="security-dialog-title" onClose={() => setPassword({ current: "", next: "", confirm: "" })}><header><h2 id="security-dialog-title">{info.title}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header>{["owner", "password", "support", "appeal"].includes(mode) ? <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
      {mode === "owner" && <><p className={styles.description}>Prepare account-owner changes. Email and phone verification require a connected account service.</p>{[["name", "Authorized Representative"], ["email", "Business Email"], ["phone", "Phone Number"]].map(([key, label]) => <label key={key}>{label}<input required type={key === "email" ? "email" : key === "phone" ? "tel" : "text"} maxLength={key === "phone" ? 30 : 120} value={owner[key as keyof typeof owner]} onChange={(event) => setOwner({ ...owner, [key]: event.target.value })} /></label>)}</>}
      {mode === "password" && <><p className={styles.description}>Passwords are used only in this form and are never saved to browser storage.</p>{[["current", "Current Password"], ["next", "New Password"], ["confirm", "Confirm New Password"]].map(([key, label]) => <label key={key}>{label}<input required type="password" autoComplete={key === "current" ? "current-password" : "new-password"} maxLength={128} value={password[key as keyof typeof password]} onChange={(event) => setPassword({ ...password, [key]: event.target.value })} /></label>)}</>}
      {(mode === "support" || mode === "appeal") && <label>{mode === "support" ? "Support Message" : "Appeal Reason"}<textarea rows={6} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} /></label>}
      {formError && <p role="status" className={styles.formMessage}>{formError}</p>}<footer><button type="button" className={d.secondary} onClick={() => dialog.current?.close()}>Close</button><button className={d.primary}>{mode === "password" ? "Validate Change" : "Save Draft"}</button></footer>
    </form> : <><p className={styles.info}>{info.text}</p>{mode === "notice" && <button className={d.secondary} onClick={() => { if (save({ acknowledgements: [...new Set([...draft.acknowledgements, noticeId])] })) dialog.current?.close(); }}>Save Acknowledgement Draft</button>}<button className={d.primary} onClick={() => dialog.current?.close()}>Close</button></>}</dialog>
  </SellerOnboardingFrame>;
}
