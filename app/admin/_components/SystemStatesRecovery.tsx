"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CloseIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import base from "./AddProductBasic.module.css";
import common from "./IdentityVerification.module.css";
import styles from "./SystemStatesRecovery.module.css";

function screenSubscribe(callback: () => void) {
  const query = window.matchMedia("(max-width: 1000px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function StateIcon({ type }: { type: string }) {
  const paths: Record<string, ReactNode> = {
    loading: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 9 9" /></>,
    empty: <><path d="m3 8 9-5 9 5v12H3V8Zm0 0 9 4 9-4M12 12v8M6 6l12 4M2 12h20" /></>,
    error: <><path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v1" /></>,
    network: <><path d="M7 16H6a4 4 0 0 1-1-8 7 7 0 0 1 13-1 5 5 0 0 1 1 9M8 12l8 8m0-8-8 8" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 4v3" /></>,
    success: <><circle cx="12" cy="12" r="9" /><path d="m7 12 3 3 7-7" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 3" /></>,
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type] || paths.error}</svg>;
}

export function SystemStatesRecovery() {
  const compact = useSyncExternalStore(screenSubscribe, () => window.matchMedia("(max-width: 1000px)").matches, () => false);
  const [progress, setProgress] = useState(60);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("lumea@");
  const [business, setBusiness] = useState("Lumea Jewellery");
  const [validated, setValidated] = useState(false);
  const [retried, setRetried] = useState(false);
  const [successVisible, setSuccessVisible] = useState(true);
  const [conflict, setConflict] = useState(true);
  const [revoked, setRevoked] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [mode, setMode] = useState("info");
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const emailError = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const nameError = !business.trim();
  const fieldErrors = Number(emailError) + Number(nameError);
  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setProgress((value) => Math.min(100, value + 10)), 200);
    return () => window.clearInterval(timer);
  }, [loading]);
  useEffect(() => {
    if (loading && progress === 100) {
      const timer = window.setTimeout(() => { setLoading(false); setFeedback("Loading example completed. No catalogue request was made."); }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [progress, loading]);
  function show(title: string, text: string, nextMode = "info") { setInfo({ title, text }); setMode(nextMode); dialog.current?.showModal(); }
  function validate() {
    setValidated(true);
    if (emailError) emailInput.current?.focus();
    else if (nameError) nameInput.current?.focus();
    else { setSuccessVisible(true); setFeedback("Example form is valid. Your account information has not been changed."); }
  }
  function saveDraft() {
    try { sessionStorage.setItem("sidra-system-states-demo-v1", JSON.stringify({ email, business })); setFeedback("Example form draft saved in this browser. No account changes were submitted."); } catch { setFeedback("Browser storage is unavailable. Your entered values are still here; please retry."); }
  }
  function restoreDraft() {
    try {
      const saved = JSON.parse(sessionStorage.getItem("sidra-system-states-demo-v1") || "null");
      if (!saved || typeof saved.email !== "string" || typeof saved.business !== "string") { setFeedback("No example draft has been saved yet."); return; }
      setEmail(saved.email.slice(0, 254)); setBusiness(saved.business.slice(0, 120)); setFeedback("Example form draft restored.");
    } catch { setFeedback("The saved example draft could not be restored."); }
  }
  function card(number: number, title: string, caption: string, icon: string, preview: string, children: ReactNode, className = "") {
    return <details className={`${styles.card} ${className}`} open={!compact || number <= 3}><summary><StateIcon type={icon} /><span><strong>{number}. {title}</strong><small>{compact && number > 3 ? preview : caption}</small></span></summary><div className={styles.cardBody}>{children}</div></details>;
  }
  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="" fill unoptimized sizes="100vw" /><nav><Link href="/admin/settings">Settings</Link> &rsaquo; System States &amp; Recovery</nav><h1>System States &amp; Recovery</h1><p>Consistent loading, empty, error, permission and recovery patterns across Seller Center.</p><p className={base.signature}>Reliable<br />Secure<br />Transparent<br />Together</p></div>;
  return <SellerOnboardingFrame current={0} completed={[]} review dashboard activeSection="Settings" settingsSubnav={<></>} businessName="Lumea Jewellery" headerContent={header} promotionTitle={<>Building<br />Trusted<br />Jewellery<br />Businesses</>} promotionDescription="Secure platform. Verified sellers. Global customers. A brighter tomorrow." onNavigate={(title) => show(title, "This service is not connected yet.")}>
    <div className={styles.page}><p className={styles.demo}>Interactive state examples · Actions on this page do not change live products, permissions or sessions.</p>{feedback && <div className={styles.feedback} role="status"><span>{feedback}</span><button aria-label="Dismiss message" onClick={() => setFeedback("")}><CloseIcon /></button></div>}
      <div className={styles.grid}>
        {card(1, "Loading State", "Use skeletons and progress indicators for data loading.", "loading", "Loading your products...", <><div className={styles.skeletons} aria-hidden="true">{[1, 2, 3].map((index) => <div key={index}><i /><span /><span /><span /></div>)}</div><div className={styles.loadingLabel}><span className={styles.spinner} /><div><strong>{progress === 100 ? "Products loaded (example)" : "Loading your products..."}</strong><p>Fetching latest items from your store.</p></div></div><div className={styles.progress}><progress aria-label="Product loading example" max={100} value={progress} /><span>{progress}%</span></div><button className={styles.textButton} disabled={loading} onClick={() => { setProgress(0); setLoading(true); }}>{loading ? "Loading..." : "Replay loading"}</button></>, styles.large)}
        {card(2, "Empty State", "Show a clear message and next step when there is no data.", "empty", "No products yet", <div className={styles.empty}><span className={`${styles.roundIcon} ${styles.amber}`}><StateIcon type="empty" /></span><div><h3>No products yet</h3><p>Start by adding your first product to showcase your jewellery collection.</p><Link className={styles.primary} href="/admin/products/new">+ Add Product</Link></div></div>, styles.large)}
        {card(3, "Validation Error State", "Show specific error messages and move focus to the first invalid field.", "error", "Please fix the errors below.", <form noValidate onSubmit={(event) => { event.preventDefault(); validate(); }}><div className={`${styles.banner} ${fieldErrors ? styles.red : styles.green}`} role={validated && fieldErrors ? "alert" : undefined}><StateIcon type={fieldErrors ? "error" : "success"} /><div><strong>{fieldErrors ? "Please fix the errors below before continuing." : "Your information is valid."}</strong><p>{fieldErrors ? `${fieldErrors} ${fieldErrors === 1 ? "field needs" : "fields need"} your attention.` : "You can continue with this example."}</p></div></div><label className={styles.field}>Business Email <em>*</em><input ref={emailInput} type="email" autoComplete="off" maxLength={254} value={email} aria-invalid={emailError} aria-describedby={emailError ? "state-email-error" : undefined} onChange={(event) => setEmail(event.target.value)} />{emailError && <small id="state-email-error">● Enter a valid business email address (e.g. name@company.com).</small>}</label><label className={styles.field}>Business Name <em>*</em><input ref={nameInput} maxLength={120} value={business} aria-invalid={nameError} aria-describedby={nameError ? "state-name-error" : undefined} onChange={(event) => setBusiness(event.target.value)} />{nameError && <small id="state-name-error">Enter a business name.</small>}</label><div className={styles.buttons}><button className={styles.secondary}>Validate Form</button><button className={styles.textButton} type="button" onClick={restoreDraft}>Restore Draft</button></div></form>, styles.large)}
        {card(4, "Network Error State", "Show a clear message with retry option and keep user's data safe.", "network", retried ? "Connection restored (example)." : "Couldn't save changes.", <div className={styles.network}><span className={`${styles.roundIcon} ${retried ? styles.green : styles.red}`}><StateIcon type={retried ? "success" : "network"} /></span><h3>{retried ? "Connection restored" : "Couldn't save changes"}</h3><p>{retried ? "The recovery example succeeded. Your entered form values are preserved." : "We're having trouble connecting to our servers. Your draft is preserved. Please check your internet connection and try again."}</p><div className={styles.buttons}><button className={styles.primary} onClick={() => { setRetried(!retried); setFeedback(retried ? "Network error example reset." : "Retry example completed. No data was sent to a server."); }}>{retried ? "Reset Example" : "Retry"}</button><button className={styles.secondary} onClick={saveDraft}>Save Draft</button></div></div>, styles.large)}
        {card(5, "Permission Denied", "Do not show sensitive data and guide the user.", "lock", "You don't have permission to perform this action.", <div className={styles.message}><span className={`${styles.roundIcon} ${styles.red}`}><StateIcon type="lock" /></span><div><h3>You don&apos;t have permission to perform this action</h3><p>Please contact your account owner or support team to request the required access.</p><Link className={styles.secondary} href="/admin/support">Contact Support</Link></div></div>)}
        {card(6, "Success State", "Confirm successful actions with a clear message.", "success", successVisible ? "Changes saved." : "Message dismissed.", successVisible ? <div className={`${styles.banner} ${styles.green}`} role="status"><StateIcon type="success" /><div><h3>Changes saved</h3><p>Your product information has been updated successfully (example).</p><Link className={styles.secondary} href="/admin/products/sample-1/edit">View Product</Link></div><button className={styles.dismiss} aria-label="Dismiss success message" onClick={() => setSuccessVisible(false)}><CloseIcon /></button></div> : <button className={styles.secondary} onClick={() => setSuccessVisible(true)}>Show Success Message</button>)}
        {card(7, "Conflict State", "Handle data conflicts with clear options.", "error", conflict ? "This record changed while you were editing." : "Latest example loaded.", <div className={styles.message}><span className={`${styles.roundIcon} ${styles.amber}`}><StateIcon type={conflict ? "error" : "success"} /></span><div><h3>{conflict ? "This record changed while you were editing" : "Latest example loaded"}</h3><p>{conflict ? "Another user or process has updated this information. Please review the latest version before continuing." : "The conflict example is resolved. Your entered form values have been kept."}</p></div><div className={styles.buttons}><button className={styles.primary} onClick={() => show("Review Changes", `Example comparison:\nYour form: ${business || "(empty business name)"}\nLatest example: Lumea Jewellery Studio\n\nReview this comparison before reloading. Your form will be preserved.`, "conflict")}>Review Changes</button><button className={styles.secondary} onClick={() => { setConflict(false); setFeedback("Latest conflict example loaded. Your form values were preserved."); }}>Reload Latest</button></div></div>)}
        {card(8, "Session Expired", "Clear message and easy re-authentication.", "clock", "Session verification required.", <div className={styles.message}><span className={`${styles.roundIcon} ${styles.red}`}><StateIcon type="clock" /></span><div><h3>Session verification required</h3><p>Your session has expired for security reasons. Your draft is preserved.</p><button className={styles.secondary} onClick={() => show("Sign in again", "Save the example form draft before opening the sign-in page. This demonstration does not expire your current session.", "signin")}>Sign In Again</button></div></div>)}
        {card(9, "Disabled / Gated Action", "Show the reason for disabled actions, not just color.", "lock", "Complete required compliance information first.", <><button className={`${styles.secondary} ${styles.publish}`} disabled aria-describedby="publish-gate"><StateIcon type="lock" /> Publish Product</button><div className={`${styles.banner} ${styles.amber}`} id="publish-gate"><StateIcon type="error" /><div><strong>Complete required compliance information first</strong><p>Please add product compliance details (e.g. material, certificate) to enable publishing.</p><Link className={styles.textButton} href="/admin/products/new/compliance-safety">Complete Compliance →</Link></div></div></>)}
        {card(10, "Destructive Confirmation", "Use a clear confirmation dialog for destructive actions.", "error", revoked ? "Example session revoked." : "Revoke session?", <div className={styles.confirmPreview}><button className={styles.dismiss} aria-label="About confirmation example" onClick={() => show("Destructive confirmation", "Use the revoke button to open the confirmation example. Real sessions are not changed.")}><CloseIcon /></button><h3>{revoked ? "Example session revoked" : "Revoke session?"}</h3><p>This will immediately end the selected session. The user will need to sign in again. This action cannot be undone.</p><div className={styles.buttons}><button className={styles.secondary} onClick={() => { setRevoked(false); setFeedback("Revocation example cancelled. No session was changed."); }}>Cancel</button><button className={styles.danger} onClick={() => show("Revoke session?", "This confirmation simulates ending a selected session. No real session will be revoked.", "revoke")}>{revoked ? "Try Again" : "Revoke Session"}</button></div></div>)}
      </div>
    </div>
    <dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="system-state-dialog-title"><header><h2 id="system-state-dialog-title">{info.title}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><footer className={styles.buttons}><button className={styles.secondary} autoFocus onClick={() => dialog.current?.close()}>{mode === "info" ? "Close" : "Cancel"}</button>{mode === "revoke" && <button className={styles.danger} onClick={() => { setRevoked(true); setFeedback("Example session revoked. Your actual sessions are unchanged."); dialog.current?.close(); }}>Confirm Example Revocation</button>}{mode === "conflict" && <button className={styles.primary} onClick={() => { setConflict(false); setFeedback("Conflict example resolved. Your form values were preserved."); dialog.current?.close(); }}>Use Latest Example</button>}{mode === "signin" && <><button className={styles.secondary} onClick={saveDraft}>Save Draft</button><Link className={styles.primary} href="/admin">Open Sign In</Link></>}</footer></dialog>
  </SellerOnboardingFrame>;
}
