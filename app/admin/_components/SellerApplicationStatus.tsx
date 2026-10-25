"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRightIcon, ChevronRightIcon, CloseIcon } from "@/components/Icons";
import rings from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { APPLICATION_PREVIEW_KEY, applicationDate, readApplicationPreview, sampleApplication, verificationLabel, verificationSections, type ApplicationStatusData, type TimelineEvent, type VerificationId } from "./application-status-model";
import common from "./IdentityVerification.module.css";
import styles from "./SellerApplicationStatus.module.css";

function subscribeApplication(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("focus", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("focus", callback);
  };
}

function readSnapshot() {
  try { return sessionStorage.getItem(APPLICATION_PREVIEW_KEY) || ""; } catch { return ""; }
}

function StatusIcon({ kind }: { kind: VerificationId | "clock" | "calendar" | "eye" | "support" | "info" }) {
  const paths = {
    business: <><path d="m3 8 9-5 9 5H3Zm2 3v8m5-8v8m5-8v8m5-8v8M2 22h20" /></>,
    identity: <><rect x="2" y="5" width="20" height="15" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M4 17c0-5 8-5 8 0m3-7h4m-4 4h4" /></>,
    payout: <><rect x="2" y="5" width="20" height="15" rx="2" /><path d="M2 10h20M6 15h4" /></>,
    documents: <><path d="m12 2 8 8v7l-8 5-8-5v-7l8-8Z" /><path d="m12 7 4 5-4 5-4-5 4-5Z" /></>,
    shipping: <><path d="M2 5h13v13H2V5Zm13 5h4l3 4v4h-7" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="19" r="2" /></>,
    store: <><path d="M4 10v11h16V10M3 7l2-4h14l2 4v3a3 3 0 0 1-4 0 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-4 0V7Zm0 0h18M9 21v-7h6v7" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 3" /></>,
    calendar: <><rect x="3" y="5" width="18" height="17" rx="2" /><path d="M7 2v6m10-6v6M3 11h18" /></>,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    support: <><path d="M12 3C6 3 2 6.5 2 11s3 7 7 8l3 3 1-3c5 0 9-3.5 9-8S18 3 12 3Z" /><path d="M7 11h.1m5 0h.1m5 0h.1" strokeWidth="3" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-11v1" /></>,
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

function Timeline({ events, full = false }: { events: TimelineEvent[]; full?: boolean }) {
  return <ol className={styles.timeline} data-full={full}>{events.map((event) => <li key={event.id} data-tone={event.tone}><time dateTime={event.at}>{applicationDate(event.at, true)}</time><div><h3>{event.title}</h3><p>{event.description}</p></div><span className={styles.source}>{event.source}</span></li>)}</ol>;
}

function ApplicationFacts({ application, full = false }: { application: ApplicationStatusData; full?: boolean }) {
  const facts = [
    ["Legal Business Name", application.legalName], ["Seller ID", application.sellerId || "Not assigned"],
    ["Commercial Activity", application.activity], ["Tax Number (VKN)", application.taxNumber],
    ["Registered Address", application.address], ["Business Type", application.businessType],
    ...(full ? [["Store Name", application.storeName], ["MERSİS Number", application.mersis], ["Business Email", application.email], ["Business Phone", application.phone], ["Branch / Store", application.branches], ["Application ID", application.applicationId || "Not assigned"], ["Submitted On", applicationDate(application.submittedAt)]] : []),
  ];
  return <dl className={styles.facts}>{facts.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value || <span>Not provided</span>}</dd></div>)}</dl>;
}

export function SellerApplicationStatus() {
  const raw = useSyncExternalStore(subscribeApplication, readSnapshot, () => "");
  const application = useMemo(() => readApplicationPreview(raw) || sampleApplication(), [raw]);
  const [info, setInfo] = useState({ title: "", text: "" });
  const infoDialog = useRef<HTMLDialogElement>(null);
  const informationDialog = useRef<HTMLDialogElement>(null);
  const timelineDialog = useRef<HTMLDialogElement>(null);
  const underReview = application.status === "under-review";
  const viewLabel = underReview ? "View Submitted Information" : "View Application Information";
  const stages = [
    { title: "Submitted", description: underReview ? applicationDate(application.submittedAt) : "Awaiting submission" },
    { title: "Under Review", description: underReview ? "In progress" : "Not started" },
    { title: "Action Required", description: "If needed" },
    { title: "Approved", description: "Activate store" },
    { title: "Rejected", description: "If not approved" },
  ];

  function openInfo(title: string, text: string) {
    setInfo({ title, text });
    infoDialog.current?.showModal();
  }

  const header = <div className={styles.hero}>
    <Image src={rings} alt="" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" />
    <div className={styles.breadcrumb}><Link href="/admin/onboarding/store-setup">Store Setup</Link><ChevronRightIcon /><span>Seller Application</span></div>
    <div className={styles.title}><h1>Seller Application Status</h1>{application.kind === "sample" && <span className={styles.sampleBadge}>Sample application</span>}</div>
    <p>Track the progress of your seller application and complete any remaining requirements.</p>
    <p className={styles.signature}>Build<br />Your Jewellery<br />Business<br />with Sidra</p>
    <ol className={styles.stages} aria-label="Application status stages">{stages.map((stage, index) => <li key={stage.title} data-current={underReview && index === 1} aria-current={underReview && index === 1 ? "step" : undefined}><span>{index + 1}</span><strong>{stage.title}</strong><small>{stage.description}</small></li>)}</ol>
  </div>;

  return <SellerOnboardingFrame current={7} completed={[]} businessName={application.storeName || application.legalName || "Your Business"} review headerContent={header}>
    <div className={styles.content}>
      <section className={styles.overview} aria-labelledby="application-state-title">
        <button type="button" className={styles.overviewMore} aria-label="View application information" onClick={() => informationDialog.current?.showModal()}><ChevronRightIcon /></button><div className={styles.overviewTop}><span className={styles.stateIcon}><StatusIcon kind="clock" /></span><div className={styles.overviewCopy}><h2 id="application-state-title">{underReview ? "Application Under Review" : "Application Ready to Submit"}</h2><p>{underReview ? "Your application has been submitted and is currently under review by our team. We will notify you once the review is completed or if any additional information is required." : "Your application details have been prepared. Submission is not connected yet, so your application and documents have not been sent for review."}</p></div><dl className={styles.applicationMeta}><div><dt>Submitted on</dt><dd>{applicationDate(application.submittedAt, true)}</dd></div><div><dt>Application ID</dt><dd>{application.applicationId || "Not assigned"}</dd></div></dl></div>
        <div className={styles.overviewNotes}><div className={styles.nextNote}><StatusIcon kind="clock" /><div><h3>What happens next?</h3><p>{underReview ? "We are verifying your business information, documents and compliance details. The review time may vary depending on your business type and required approvals (e.g. KTBS). We will notify you by email once the review is completed." : "Your draft remains available in this browser session. Return to Review & Submit to check your details. Verification starts after a successful application submission."}</p>{!underReview && <Link href="/admin/onboarding/review-submit">Return to Review &amp; Submit<ArrowRightIcon /></Link>}</div></div><div className={styles.estimate}><StatusIcon kind="calendar" /><div><h3>Estimated Review Time</h3><p>{underReview ? "Typically a few business days. For KTBS-required businesses (e.g. gold retail), the review may take longer as it is processed through the official system." : "A review estimate will be available once your application has been submitted."}</p></div></div></div>
      </section>
      <div className={styles.detailsGrid}>
        <section className={styles.details} aria-labelledby="application-details-title"><h2 id="application-details-title">Application Details</h2><ApplicationFacts application={application} /><button type="button" className={styles.viewInformation} onClick={() => informationDialog.current?.showModal()}><StatusIcon kind="eye" />{viewLabel}</button></section>
        <section className={styles.verification} aria-labelledby="verification-status-title"><h2 id="verification-status-title">Verification Status</h2><nav aria-label="Verification sections">{verificationSections.map((section) => <Link key={section.id} href={section.href}><StatusIcon kind={section.id} /><span><span className={styles.fullTitle}>{section.title}</span><span className={styles.mobileTitle}>{section.mobileTitle}</span></span><span className={styles.badge} data-status={application.verification[section.id]}>{verificationLabel(application.verification[section.id])}</span><ChevronRightIcon /></Link>)}</nav></section>
      </div>
      <section className={styles.history} aria-labelledby="timeline-history-title"><div className={styles.historyMain}><header><h2 id="timeline-history-title">Timeline &amp; History</h2><button type="button" onClick={() => timelineDialog.current?.showModal()}>View All<ChevronRightIcon /></button></header><Timeline events={application.timeline} /></div><aside className={styles.ktbsNote}><StatusIcon kind="info" /><div><h3>About KTBS (for Gold Retail)</h3><p>{application.ktbsRequired ? "For gold retail businesses in Türkiye, the application is processed through the official KTBS system and reviewed by the relevant Provincial Directorate of Trade." : "KTBS requirements depend on the commercial activity selected in your business details."}</p><p>Sidra does not issue the KTBS certificate. We check the verification status and proceed after approval.</p><button type="button" onClick={() => openInfo("KTBS Verification", "Your commercial activity and each branch are recorded in Business Information. KTBS verification requires the relevant authority. This screen does not issue a certificate or approve your business.")}>Learn more<ArrowRightIcon /></button></div></aside></section>
      <footer className={styles.actions}><button type="button" className={common.outlineButton} onClick={() => openInfo("Contact Support", "Seller support is not connected yet. Keep your application ID when contacting Sidra about your application. You can review your saved information or return to the onboarding sections from this page.")}><StatusIcon kind="support" />Contact Support</button><div><Link href="/admin/dashboard" className={common.outlineButton}>Return to Dashboard</Link><button type="button" className={common.continueButton} onClick={() => informationDialog.current?.showModal()}>{viewLabel}<ArrowRightIcon /></button></div></footer>
    </div>
    <dialog ref={informationDialog} className={`${common.dialog} ${styles.informationDialog}`} aria-labelledby="application-information-title"><header className={styles.dialogHeader}><h2 id="application-information-title">{underReview ? "Submitted Information" : "Application Information"}</h2><button type="button" aria-label="Close application information" onClick={() => informationDialog.current?.close()}><CloseIcon /></button></header>{application.kind === "sample" && <p>This is the sample application shown in the design.</p>}<ApplicationFacts application={application} full /><button type="button" className={common.continueButton} onClick={() => informationDialog.current?.close()}>Close</button></dialog>
    <dialog ref={timelineDialog} className={`${common.dialog} ${styles.timelineDialog}`} aria-labelledby="full-timeline-title"><header className={styles.dialogHeader}><h2 id="full-timeline-title">Timeline &amp; History</h2><button type="button" aria-label="Close full timeline" onClick={() => timelineDialog.current?.close()}><CloseIcon /></button></header><Timeline events={application.timeline} full /><button type="button" className={common.continueButton} onClick={() => timelineDialog.current?.close()}>Close</button></dialog>
    <dialog ref={infoDialog} className={common.dialog} aria-labelledby="application-info-title"><header className={styles.dialogHeader}><h2 id="application-info-title">{info.title}</h2><button type="button" aria-label="Close information" onClick={() => infoDialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => infoDialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
