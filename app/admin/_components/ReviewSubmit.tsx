"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon } from "@/components/Icons";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { DRAFT_KEY, PREFILL_KEY, phoneCountries } from "./business-information-model";
import { IDENTITY_DRAFT_KEY, identityCountries } from "./identity-verification-model";
import { IDENTITY_READY_KEY, normalizeAccountNumber, PAYOUT_DRAFT_KEY } from "./payout-account-model";
import { DOCUMENTS_DRAFT_KEY, PAYOUT_READY_KEY } from "./jewellery-documents-model";
import { DOCUMENTS_READY_KEY, SHIPPING_DRAFT_KEY, shippingCarriers } from "./shipping-returns-model";
import { SHIPPING_READY_KEY, STORE_DRAFT_KEY } from "./store-setup-model";
import { buildApplicationReview, parseReviewSnapshot, reviewFingerprint, REVIEW_DRAFT_KEY, savedReviewConsent, STORE_READY_KEY, type ApplicationReview, type ReviewSection } from "./review-submit-model";
import common from "./IdentityVerification.module.css";
import styles from "./ReviewSubmit.module.css";
import { APPLICATION_PREVIEW_KEY, createApplicationPreview } from "./application-status-model";
import { submitSellerOnboarding } from "@/lib/seller-workspace/confirmed-actions";
import { useSellerProfile } from "./SellerSessionBoundary";

const draftEvents = ["storage", "sidra-business-draft", "sidra-identity-draft", "sidra-payout-draft", "sidra-documents-draft", "sidra-shipping-draft", "sidra-store-draft", "sidra-review-draft"];

function subscribeDrafts(callback: () => void) {
  draftEvents.forEach((event) => window.addEventListener(event, callback));
  window.addEventListener("focus", callback);
  return () => {
    draftEvents.forEach((event) => window.removeEventListener(event, callback));
    window.removeEventListener("focus", callback);
  };
}

function readSnapshot(): string {
  try {
    return JSON.stringify({
      business: localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(PREFILL_KEY) || "",
      identity: sessionStorage.getItem(IDENTITY_DRAFT_KEY) || "",
      payout: sessionStorage.getItem(PAYOUT_DRAFT_KEY) || "",
      documents: sessionStorage.getItem(DOCUMENTS_DRAFT_KEY) || "",
      shipping: sessionStorage.getItem(SHIPPING_DRAFT_KEY) || "",
      store: sessionStorage.getItem(STORE_DRAFT_KEY) || "",
      identityReady: sessionStorage.getItem(IDENTITY_READY_KEY) === "true",
      payoutReady: sessionStorage.getItem(PAYOUT_READY_KEY) === "true",
      documentsReady: sessionStorage.getItem(DOCUMENTS_READY_KEY) === "true",
      shippingReady: sessionStorage.getItem(SHIPPING_READY_KEY) === "true",
      storeReady: sessionStorage.getItem(STORE_READY_KEY) || "",
      review: sessionStorage.getItem(REVIEW_DRAFT_KEY) || "",
    });
  } catch { return ""; }
}

function SectionIcon({ kind }: { kind: ReviewSection["id"] }) {
  const paths = {
    business: <><path d="M4 21V6l8-3 8 3v15M2 21h20M8 8v2m4-3v3m4-2v2M8 13v2m4-2v2m4-2v2m-6 6v-3h4v3" /></>,
    identity: <><path d="M4 8h16v13H4V8Zm4 0V4h8v4M7 18c0-5 10-5 10 0" /><circle cx="12" cy="12" r="2" /></>,
    payout: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M7 15h5M7 18h3" /></>,
    documents: <><path d="m3 8 9-5 9 5H3Zm2 3v7m5-7v7m5-7v7m5-7v7M2 21h20" /></>,
    shipping: <><path d="M2 5h13v13H2V5Zm13 5h4l3 4v4h-7" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="19" r="2" /></>,
    store: <><path d="M4 9h16v12H4V9ZM3 9l2-6h14l2 6M9 21v-7h6v7M3 9a3 3 0 0 0 4 0 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 4 0" /></>,
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

function Status({ section }: { section: ReviewSection }) {
  const label = section.ready ? section.pending ? "Ready for Review" : "Complete" : section.started ? "In Progress" : "Not Started";
  return <span className={styles.status} data-tone={section.ready ? section.pending ? "pending" : "complete" : "missing"}>{section.ready && !section.pending ? <CheckIcon /> : <span aria-hidden="true">{section.ready ? "△" : "○"}</span>}{label}</span>;
}

function Facts({ rows, columns = false }: { rows: [string, ReactNode][]; columns?: boolean }) {
  return <dl className={styles.facts} data-columns={columns}>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || <span className={styles.empty}>Not provided</span>}</dd></div>)}</dl>;
}

function SummaryDetails({ section, review }: { section: ReviewSection; review: ApplicationReview }) {
  const { business, identity, payout, shipping, store, activity } = review;
  const countryName = (code: string) => identityCountries.find((country) => country.code === code)?.name || code;
  if (section.id === "business") return <Facts rows={[
    ["Legal Name", business.legalName], ["Commercial Activity", activity.title], ["MERSİS Number", business.mersis],
    ["Branch", business.branches.map((branch) => [branch.id, branch.name].filter(Boolean).join(" · ")).filter(Boolean).join("; ")],
    ["Business Address", business.address],
  ]} />;
  if (section.id === "identity") return <Facts columns rows={[
    ["Name", identity.fullName], ["ID Type", { national: "National ID Card", passport: "Passport", license: "Driver’s License" }[identity.idType]], ["Country of ID", countryName(identity.idCountry)],
  ]} />;
  if (section.id === "payout") return <Facts columns rows={[
    ["Bank Name", payout.bank], [payout.country === "US" ? "Account Number" : "IBAN", normalizeAccountNumber(payout.accountNumber).match(/.{1,4}/g)?.join(" ")], ["Account Holder", payout.holder], ["Payout Schedule", section.started ? `${payout.schedule === "weekly" ? "Weekly" : "Monthly"} · ${payout.currency}` : ""],
  ]} />;
  if (section.id === "documents") return <Facts rows={[
    ["KTBS Requirement", activity.requirement], ["KTBS Number", business.branches.map((branch) => branch.ktbsNumber).filter(Boolean).join("; ")],
    ["Business Certificate", review.documents.documents.business.number], ["Status", section.ready ? "Details prepared · verification not submitted" : "Complete your required documents"],
  ]} />;
  if (section.id === "shipping") return <Facts rows={[
    ["Shipping Providers", section.started ? shippingCarriers.filter((carrier) => shipping.carriers.includes(carrier.id)).map((carrier) => carrier.title).join(", ") : ""],
    ["Coverage", section.started ? shipping.zones.filter((zone) => zone.enabled).map((zone) => zone.name).join(", ") : ""],
    ["Return Policy", section.started ? `${shipping.allowReturns ? `${shipping.returnDays} days for returns` : "Non-defective returns not accepted"} · ${shipping.returnCost === "buyer" ? "Buyer" : "Seller"} pays return shipping` : ""],
  ]} />;
  return <Facts rows={[
    ["Store Name", store.name], ["Tagline", store.tagline], ["Website", store.website],
    ["Contact", [store.email, store.phone && `${phoneCountries.find((country) => country.code === store.phoneCountry)?.label} ${store.phone}`].filter(Boolean).join(" · ")],
  ]} />;
}

export function ReviewSubmit() {
  const actorId = useSellerProfile()?.id;
  const router = useRouter();
  const submissionLock = useRef(false);
  const rawSnapshot = useSyncExternalStore(subscribeDrafts, readSnapshot, () => "");
  const snapshot = useMemo(() => parseReviewSnapshot(rawSnapshot), [rawSnapshot]);
  const review = useMemo(() => buildApplicationReview(snapshot), [snapshot]);
  const fingerprint = reviewFingerprint(snapshot);
  const [consentEdit, setConsentEdit] = useState<{ fingerprint: string; checked: boolean } | null>(null);
  const consent = consentEdit?.fingerprint === fingerprint ? consentEdit.checked : savedReviewConsent(snapshot.review, fingerprint);
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const ready = review.readyCount === 6;
  const businessName = review.store.name || review.business.tradeName || review.business.legalName || "Your Business";

  function openInfo(title: string, text: string) {
    setInfo({ title, text });
    dialog.current?.showModal();
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(REVIEW_DRAFT_KEY, JSON.stringify({ consent, fingerprint, savedAt: new Date().toISOString() }));
      window.dispatchEvent(new Event("sidra-review-draft"));
      setFeedback("Review draft saved for this browser session.");
      return true;
    } catch {
      setFeedback("Your review draft could not be saved. Please allow browser storage and try again.");
      return false;
    }
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    if (!ready || !consent) { setFeedback("Complete all six sections and confirm the declaration before submitting."); return; }
    if (!saveDraft()) return;
    submissionLock.current = true;
    try {
      if (!actorId) throw new Error("Sign in again before submitting.");
      await submitSellerOnboarding(actorId, sessionStorage);
      try {
        const preview = createApplicationPreview(review);
        // This remains a local copy; submission identity, dates and history come only from the service.
        preview.timeline = [];
        sessionStorage.setItem(APPLICATION_PREVIEW_KEY, JSON.stringify(preview));
        router.push("/admin/onboarding/application-status");
      } catch { setFeedback("The service confirmed submission, but the local copy or status page could not be opened. Check application status before submitting again."); }
    } catch (error) {
      setFeedback("Your local draft is saved. " + (error instanceof Error ? error.message : "Application submission could not be confirmed.") + " Check application status before trying again.");
    } finally {
      submissionLock.current = false;
    }
  }

  return <SellerOnboardingFrame current={7} completed={review.sections.flatMap((section, index) => section.ready ? [index + 1] : [])} businessName={businessName} review>
    <div className={styles.columns}>
      <section className={styles.summary} aria-labelledby="application-summary-title">
        <header><h2 id="application-summary-title">Application Summary</h2><p>Review your details below. You can edit any section before submitting.</p></header>
        <div className={styles.summaryCards}>{review.sections.map((section) => <article className={styles.summaryCard} key={section.id}>
          <header><span className={styles.sectionIcon}><SectionIcon kind={section.id} /></span><div><h3>{section.title}</h3><p>{section.description}</p></div><Status section={section} /><Link href={section.href} className={styles.editLink} aria-label={`Edit ${section.title}`}>Edit<ChevronRightIcon /></Link></header>
          <SummaryDetails section={section} review={review} />
        </article>)}</div>
      </section>
      <aside className={styles.rail} aria-label="Application review and submission">
        <section className={styles.readiness} aria-labelledby="application-readiness-title">
          <h2 id="application-readiness-title">Application Readiness</h2>
          <div className={styles.readinessIntro}><div className={styles.donut} role="img" aria-label={`${review.readyCount} of 6 required sections prepared`} style={{ background: `conic-gradient(#008e56 ${review.readyCount * 60}deg, #e7eee9 0deg)` }}><span>{review.readyCount}/6</span></div><div><h3>{ready ? "All required sections completed" : "Complete your required sections"}</h3><p>{ready ? "Your saved details are ready for application review." : `${6 - review.readyCount} ${6 - review.readyCount === 1 ? "section needs" : "sections need"} your attention before submitting.`}</p></div></div>
          <nav className={styles.readinessList} aria-label="Edit application sections">{review.sections.map((section) => <Link key={section.id} href={section.href}><span className={styles.smallIcon}><SectionIcon kind={section.id} /></span><span className={styles.readinessLabel}>{section.shortTitle}</span><Status section={section} /><ChevronRightIcon /></Link>)}</nav>
        </section>
        <section className={styles.ktbs} aria-labelledby="review-ktbs-title"><header><h2 id="review-ktbs-title">KTBS &amp; Commercial Activity</h2><span className={styles.requirement} data-required={review.business.activity === "gold" || review.business.activity === "mixed"}>{review.activity.requirement.replace("KTBS ", "")}</span></header>
          <Facts rows={[["Commercial Activity", review.activity.title]]} />
          {review.business.branches.map((branch, index) => <div key={branch.key} className={styles.branch}><Facts rows={[[review.business.branches.length > 1 ? `Branch ${index + 1}` : "Branch", [branch.id, branch.name].filter(Boolean).join(" · ")], ...(review.business.activity === "gold" ? [["KTBS Number", branch.ktbsNumber] as [string, ReactNode]] : [])]} /></div>)}
          {review.business.activity === "gold" && <Facts rows={[["Verification Source", "Ticaret Bakanlığı KTBS Sistemi"], ["Status", "Not submitted"]]} />}
          <div className={styles.notice}><span aria-hidden="true">ⓘ</span><p>{review.business.activity === "gold" ? "Your KTBS information will need review by the relevant authority after your application is submitted." : review.business.activity === "mixed" ? "Your commercial activity and KTBS requirement will need manual review." : "KTBS is not required for the commercial activity selected in your business details."}</p></div>
        </section>
        <details className={styles.nextSteps} open><summary><h2>What Happens Next?</h2><ChevronDownIcon /></summary><ol><li>We review your application and documents.</li><li>Your KTBS information is verified with the relevant authority, if required.</li><li>We notify you about the status.</li><li>Once approved, your store will be activated and you can publish products and receive payouts.</li></ol></details>
        <form className={styles.submitForm} onSubmit={submitApplication}>
          <div className={styles.consent}><input id="review-consent" name="reviewConsent" type="checkbox" required checked={consent} onChange={(event) => { setConsentEdit({ fingerprint, checked: event.target.checked }); setFeedback(""); }} /><div><label htmlFor="review-consent">I confirm that all information provided is accurate and complete.</label><p>I agree to the SIDRA <button type="button" onClick={() => openInfo("Seller Terms", "Seller Terms will be published before seller registration opens.")}>Seller Terms</button> and <button type="button" onClick={() => openInfo("Privacy Policy", "The Privacy Policy will be published before seller registration opens.")}>Privacy Policy.</button></p></div></div>
          {!ready && <p className={styles.incomplete}>Complete the sections listed above to enable submission.</p>}
          {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
          <div className={styles.actions}><button type="button" className={common.outlineButton} onClick={saveDraft}>Save Draft</button><button type="submit" className={common.continueButton} disabled={!ready || !consent}>Submit Application<ArrowRightIcon /></button></div>
        </form>
      </aside>
    </div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="review-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><header className={styles.dialogHeader}><h2 id="review-dialog-title">{info.title}</h2><button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
