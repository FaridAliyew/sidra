"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon } from "@/components/Icons";
import { CountryFlag } from "./PhoneCountrySelect";
import { ApplicationProgress, SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { DRAFT_KEY, PREFILL_KEY, parseBusinessDraft } from "./business-information-model";
import { validateIdFile } from "./identity-verification-model";
import { PAYOUT_READY_KEY } from "./jewellery-documents-model";
import { workspaceRequest } from "@/lib/seller-workspace/client";
import { useAdminApiResource } from "./admin-api-data";
import {
  bankCountries, holderNamesMatch, IDENTITY_READY_KEY, normalizeAccountNumber,
  parsePayoutDraft, PAYOUT_DRAFT_KEY, payoutCurrencies, validSwift, validateAccountNumber, type PayoutData,
} from "./payout-account-model";
import common from "./IdentityVerification.module.css";
import styles from "./PayoutAccount.module.css";

function BankIcon({ name }: { name: "bank" | "document" | "upload" | "calendar" | "clock" | "lock" | "headset" | "save" }) {
  const paths: Record<typeof name, ReactNode> = {
    bank: <><path d="m2 8 10-6 10 6H2Zm2 0v13m5-13v13m6-13v13m5-13v13M2 22h20" /></>,
    document: <><path d="M5 2h9l5 5v15H5V2Zm9 0v6h5M8 12h8m-8 4h8" /></>,
    upload: <path d="M4 15v6h16v-6M12 17V3m-5 5 5-5 5 5" />,
    calendar: <><rect x="3" y="5" width="18" height="17" rx="2" /><path d="M7 2v6m10-6v6M3 11h18m-14 4h3m4 0h3m-10 4h3" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 3" /></>,
    lock: <><rect x="4" y="10" width="16" height="12" rx="2" /><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 4v4" /></>,
    headset: <path d="M3 13v-1a9 9 0 0 1 18 0v6a4 4 0 0 1-4 4h-3M3 11h4v8H3v-8Zm14 0h4v8h-4v-8Z" />,
    save: <path d="M3 3h15l3 3v15H3V3Zm4 0v7h10V3M7 21v-7h10v7" />,
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function CurrencyFlag({ currency }: { currency: string }) {
  if (currency !== "EUR") return <CountryFlag code={({ USD: "US", TRY: "TR", AZN: "AZ", GBP: "GB" } as Record<string, string>)[currency]} />;
  return <svg viewBox="0 0 30 20" width="24" height="16" className={styles.currencyFlag} aria-hidden="true"><path fill="#003399" d="M0 0h30v20H0z" />{Array.from({ length: 12 }, (_, index) => <circle key={index} cx={15 + 6 * Math.sin(index * Math.PI / 6)} cy={10 - 6 * Math.cos(index * Math.PI / 6)} r=".7" fill="#fc0" />)}</svg>;
}

function subscribeDraft(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidra-payout-draft", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sidra-payout-draft", callback);
  };
}

function readSnapshot() {
  try {
    return JSON.stringify({
      payout: sessionStorage.getItem(PAYOUT_DRAFT_KEY) || "",
      business: localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(PREFILL_KEY) || "",
      identityReady: sessionStorage.getItem(IDENTITY_READY_KEY) === "true",
    });
  } catch {
    return "";
  }
}

type BankFile = { file: File; preview: string };
type Errors = Partial<Record<keyof PayoutData, string>>;
type BankData = { bankName?: string; iban?: string; accountHolder?: string };

export function PayoutAccount() {
  const router = useRouter();
  const bankResource = useAdminApiResource<BankData>("bank");
  const submissionLock = useRef(false);
  const snapshot = useSyncExternalStore(subscribeDraft, readSnapshot, () => "");
  const initial = useMemo(() => {
    let saved = { payout: "", business: "", identityReady: false };
    try { if (snapshot) saved = JSON.parse(snapshot); } catch { /* Start with empty bank details. */ }
    const business = parseBusinessDraft(saved.business);
    const payout = parsePayoutDraft(saved.payout || JSON.stringify({ holder: business.legalName, country: business.country }));
    return { business, payout, identityReady: saved.identityReady, hasPayoutDraft: Boolean(saved.payout) };
  }, [snapshot]);
  const [edits, setEdits] = useState<PayoutData | null>(null);
  const data = edits ?? (initial.hasPayoutDraft ? initial.payout : {
    ...initial.payout,
    ...(typeof bankResource.data?.accountHolder === "string" ? { holder: bankResource.data.accountHolder } : {}),
    ...(typeof bankResource.data?.bankName === "string" ? { bank: bankResource.data.bankName } : {}),
    ...(typeof bankResource.data?.iban === "string" ? { accountNumber: bankResource.data.iban } : {}),
  });
  const [file, setFile] = useState<BankFile | null>(null);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [consent, setConsent] = useState(false);
  const [message, setFeedback] = useState("");
  const feedback = message || bankResource.error;
  const [info, setInfo] = useState({ title: "", text: "" });
  const fileInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const holderInput = useRef<HTMLInputElement>(null);
  const accountInput = useRef<HTMLInputElement>(null);
  const swiftInput = useRef<HTMLInputElement>(null);
  const businessName = initial.business.tradeName || initial.business.legalName || "Your Business";
  const completed = [
    ...(initial.business.legalName && initial.business.address && initial.business.mersis ? [1] : []),
    ...(initial.identityReady ? [2] : []),
  ];
  const scheduleLabel = data.schedule === "weekly" ? "Weekly" : "Monthly";
  const accountIssue = validateAccountNumber(data.accountNumber, data.country);
  const nameMatches = !initial.business.legalName || holderNamesMatch(data.holder, initial.business.legalName);
  const requiredDetails = [
    { title: "Account holder name", ready: Boolean(data.holder.trim()) && nameMatches },
    { title: "IBAN / Account number", ready: !accountIssue },
    { title: "SWIFT / BIC", ready: validSwift(data.swift, data.country) },
    { title: "Bank country", ready: bankCountries.some((country) => country.code === data.country) },
    { title: "Payout currency", ready: payoutCurrencies.some((currency) => currency.code === data.currency) },
  ];
  const readyCount = requiredDetails.filter((detail) => detail.ready).length;

  useEffect(() => () => { if (file?.preview) URL.revokeObjectURL(file.preview); }, [file]);

  function update<K extends keyof PayoutData>(field: K, value: PayoutData[K]) {
    setEdits({ ...data, [field]: value });
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFeedback("");
  }

  function openInfo(title: string, text: string) {
    setInfo({ title, text });
    dialog.current?.showModal();
  }

  function chooseFile(selected?: File) {
    if (!selected) return;
    const error = validateIdFile(selected);
    setFileError(error);
    if (error) return;
    setFile({ file: selected, preview: selected.type.startsWith("image/") ? URL.createObjectURL(selected) : "" });
    setFeedback("");
  }

  function validateDetails() {
    const next: Errors = {};
    if (!data.holder.trim()) next.holder = "Enter the account holder’s legal name.";
    else if (!nameMatches) next.holder = "The account holder name must match your business legal name.";
    if (!data.bank.trim()) next.bank = "Enter your bank name.";
    if (accountIssue) next.accountNumber = accountIssue;
    if (!validSwift(data.swift, data.country)) next.swift = `Enter an 8- or 11-character SWIFT/BIC for ${data.country}.`;
    setErrors(next);
    if (next.holder) holderInput.current?.focus();
    else if (next.accountNumber) accountInput.current?.focus();
    else if (next.swift) swiftInput.current?.focus();
    return Object.keys(next).length === 0;
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(PAYOUT_DRAFT_KEY, JSON.stringify(data));
      window.dispatchEvent(new Event("sidra-payout-draft"));
      setFeedback("Bank details saved for this browser session. Your document file will need to be selected again if you reload the page.");
      return true;
    } catch {
      setFeedback("The draft could not be saved. Please allow browser storage and try again.");
      return false;
    }
  }

  function requestDeposits() {
    if (!validateDetails()) return;
    openInfo("Test Deposit Verification", "Test deposit verification is not connected yet. No deposits have been requested or sent, and your bank account has not been verified.");
  }

  async function continueToDocuments(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    if (!validateDetails()) return;
    if (data.method === "document" && !file) {
      setFileError("Please select a bank statement or bank confirmation document.");
      fileInput.current?.focus();
      return;
    }
    if (data.method === "deposit") {
      requestDeposits();
      return;
    }
    submissionLock.current = true;
    let saveAccepted = false;
    try {
      const payload = { bankName: data.bank.trim(), iban: normalizeAccountNumber(data.accountNumber), accountHolder: data.holder.trim() };
      await workspaceRequest("saveBank", {}, payload);
      saveAccepted = true;
      const confirmed = await workspaceRequest<BankData>("bank");
      if (confirmed.bankName !== payload.bankName || confirmed.accountHolder !== payload.accountHolder ||
        typeof confirmed.iban !== "string" || normalizeAccountNumber(confirmed.iban) !== payload.iban) {
        throw new Error("Reload the bank details before trying again.");
      }
      if (saveDraft()) {
        try {
          sessionStorage.setItem(PAYOUT_READY_KEY, "true");
          router.push("/admin/onboarding/jewellery-documents");
        } catch {
          setFeedback("The next page could not be opened. Please allow browser storage and try again.");
        }
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "The bank service result could not be confirmed.";
      setFeedback((saveAccepted ? "The bank save was accepted, but persistence could not be confirmed. " : "") + detail);
    } finally {
      submissionLock.current = false;
    }
  }

  return <SellerOnboardingFrame current={3} completed={completed} businessName={businessName}>
    <div className={common.columns}>
      <form className={`${common.form} ${styles.form}`} onSubmit={continueToDocuments}>
        <section className={styles.panel} aria-labelledby="payout-title">
          <h2 id="payout-title">Payout Account</h2>
          <p className={common.description}>Add your bank account details to receive payouts from your sales on Sidra.</p>
          <div className={styles.accountNotice}><span aria-hidden="true">ⓘ</span><p>The account holder name must match your business legal name and tax information{initial.business.legalName ? ` (${initial.business.legalName})` : ""} to avoid payout delays.</p></div>
          <div className={styles.bankGrid}>
            <div className={`${common.field} ${styles.countryField}`}><label htmlFor="bank-country">Bank Country <b>*</b></label><div className={styles.flagSelect}><CountryFlag code={data.country} /><select id="bank-country" name="bankCountry" value={data.country} onChange={(event) => { setEdits({ ...data, country: event.target.value, bank: "", accountNumber: "", swift: "" }); setErrors({}); setFeedback(""); }} required>{bankCountries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</select></div></div>
            <div className={`${common.field} ${styles.half}`}><label htmlFor="account-holder">Account Holder Name <b>*</b></label><input ref={holderInput} id="account-holder" name="accountHolder" value={data.holder} onChange={(event) => update("holder", event.target.value)} placeholder="Your business legal name" autoComplete="organization" required pattern={String.raw`.*\S.*`} aria-invalid={Boolean(errors.holder)} aria-describedby={errors.holder ? "holder-error" : undefined} />{errors.holder && <p id="holder-error" className={styles.error}>{errors.holder}</p>}</div>
            <div className={`${common.field} ${styles.half}`}><label htmlFor="account-type">Account Type <b>*</b></label><select id="account-type" name="accountType" value={data.accountType} onChange={(event) => update("accountType", event.target.value as PayoutData["accountType"])} required><option value="business">Business Account</option><option value="sole-trader">Sole Trader Account</option></select></div>
            <div className={`${common.field} ${styles.full}`}><label htmlFor="bank-name">Bank Name <b>*</b></label><input id="bank-name" name="bankName" placeholder={data.country === "TR" ? "e.g. Türkiye İş Bankası A.Ş." : "Enter the full bank name"} value={data.bank} onChange={(event) => update("bank", event.target.value)} pattern={String.raw`.*\S.*`} required aria-invalid={Boolean(errors.bank)} aria-describedby={errors.bank ? "bank-error" : undefined} />{errors.bank && <p id="bank-error" className={styles.error}>{errors.bank}</p>}</div>
            <div className={`${common.field} ${styles.half}`}><label htmlFor="bank-account">IBAN / Account Number <b>*</b></label><input ref={accountInput} id="bank-account" name="accountNumber" autoCapitalize="characters" spellCheck={false} placeholder={data.country === "US" ? "Account number" : `${data.country}•• •••• •••• •••• •••• ••••`} value={data.accountNumber} onChange={(event) => update("accountNumber", event.target.value.toUpperCase())} onBlur={() => { if (data.accountNumber) { const issue = validateAccountNumber(data.accountNumber, data.country); setErrors((current) => ({ ...current, accountNumber: issue || undefined })); setEdits({ ...data, accountNumber: normalizeAccountNumber(data.accountNumber).replace(/(.{4})/g, "$1 ").trim() }); } }} required aria-invalid={Boolean(errors.accountNumber)} aria-describedby={errors.accountNumber ? "account-error" : undefined} />{errors.accountNumber && <p id="account-error" className={styles.error}>{errors.accountNumber}</p>}</div>
            <div className={`${common.field} ${styles.half}`}><label htmlFor="bank-swift">SWIFT / BIC <b>*</b></label><input ref={swiftInput} id="bank-swift" name="swift" autoCapitalize="characters" spellCheck={false} placeholder="e.g. ISBKTRIS" maxLength={11} value={data.swift} onChange={(event) => update("swift", event.target.value.toUpperCase().replace(/\s/g, ""))} required aria-invalid={Boolean(errors.swift)} aria-describedby={errors.swift ? "swift-error" : undefined} />{errors.swift && <p id="swift-error" className={styles.error}>{errors.swift}</p>}</div>
            <div className={`${common.field} ${styles.third}`}><label htmlFor="payout-currency">Payout Currency <b>*</b></label><div className={styles.flagSelect}><CurrencyFlag currency={data.currency} /><select id="payout-currency" name="currency" value={data.currency} onChange={(event) => update("currency", event.target.value)} required>{payoutCurrencies.map((currency) => <option key={currency.code} value={currency.code}>{currency.label}</option>)}</select></div></div>
            <div className={`${common.field} ${styles.third}`}><label htmlFor="payout-schedule">Payout Schedule <b>*</b></label><select id="payout-schedule" name="schedule" value={data.schedule} onChange={(event) => update("schedule", event.target.value as PayoutData["schedule"])} required><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
            <div className={`${common.field} ${styles.third}`}><label htmlFor="account-nickname">Account Nickname <span className={styles.optional}>(Optional)</span></label><input id="account-nickname" name="nickname" placeholder="Main Business Account" value={data.nickname} onChange={(event) => update("nickname", event.target.value)} maxLength={80} /></div>
          </div>
        </section>
        <section className={styles.panel} aria-labelledby="bank-verification-title">
          <h3 id="bank-verification-title">Bank Account Verification</h3><p className={common.description}>Verify your bank account to start receiving payouts. Choose a verification method below.</p>
          <fieldset className={styles.methods}><legend className={styles.srOnly}>Bank account verification method</legend><label data-selected={data.method === "document"}><input type="radio" name="verificationMethod" value="document" checked={data.method === "document"} onChange={() => update("method", "document")} /><span className={styles.methodIcon}><BankIcon name="document" /></span><span><strong>Bank Document Upload</strong><small>Upload a recent bank statement or bank confirmation document.</small></span></label><label data-selected={data.method === "deposit"}><input type="radio" name="verificationMethod" value="deposit" checked={data.method === "deposit"} onChange={() => update("method", "deposit")} /><span className={styles.methodIcon}><BankIcon name="bank" /></span><span><strong>Test Deposit Verification</strong><small>We will send 2 small deposits to your account for verification.</small></span></label></fieldset>
          {data.method === "document" ? <div className={styles.documentGrid}><div className={styles.uploadField}><label htmlFor="bank-document">Upload Bank Statement or Bank Confirmation <b>*</b></label><div className={styles.dropzone} data-dragging={dragging} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]); }}>{file?.preview ? <Image src={file.preview} width={160} height={100} unoptimized alt="Bank document preview" className={styles.preview} /> : <span className={styles.uploadIcon}><BankIcon name="upload" /></span>}<p>Drag and drop your file here, or <button type="button" onClick={() => fileInput.current?.click()}>choose a file</button></p><span>PDF, JPG or PNG (max 10 MB)</span><input ref={fileInput} id="bank-document" type="file" name="bankDocument" accept="application/pdf,image/jpeg,image/png" className={styles.fileInput} aria-describedby={fileError ? "bank-document-error" : undefined} onChange={(event) => { chooseFile(event.target.files?.[0]); event.target.value = ""; }} />{file && <div className={styles.selectedFile}><span><BankIcon name="document" /></span><div><strong>{file.file.name}</strong><small>{(file.file.size / 1024 / 1024).toFixed(2)} MB · Ready for review</small></div><button type="button" aria-label="Remove bank document" onClick={() => { setFile(null); setFileError(""); }}><CloseIcon /></button></div>}</div>{fileError && <p id="bank-document-error" role="alert" className={styles.error}>{fileError}</p>}</div><div className={styles.requirements}><h4>Requirements</h4><ul>{["Document must be recent (within last 3 months)", "Account holder name must match your legal business name", "Bank name and IBAN must be visible", "Accepted formats: PDF, JPG, PNG (max 10 MB)"].map((text) => <li key={text}><CheckIcon />{text}</li>)}</ul></div></div> : <div className={styles.depositPanel}><span><BankIcon name="bank" /></span><div><h4>Verify with two small deposits</h4><p>Once the bank verification service is connected, request two small deposits and confirm the amounts received in your bank account.</p><button type="button" className={common.outlineButton} onClick={requestDeposits}>Request Test Deposits<ArrowRightIcon /></button></div></div>}
        </section>
        <section className={`${styles.panel} ${styles.schedulePanel}`} aria-labelledby="schedule-title"><div><h3 id="schedule-title">Payout Schedule</h3><div className={styles.scheduleDetails}><span><BankIcon name="calendar" /></span><div><h4>{scheduleLabel} Payouts <small>(Selected)</small></h4><p>Your earnings will be automatically sent to this account {data.schedule === "weekly" ? "every week" : "every month"} after successful verification.</p></div></div></div><ul className={styles.scheduleTips}>{[`Payouts are processed ${data.schedule}`, "Typically arrive in 1–3 business days", "You will be notified after each payout", "You can change the schedule later in Settings"].map((text) => <li key={text}><CheckIcon />{text}</li>)}</ul></section>
        <section className={styles.panel} aria-labelledby="payout-consent-title"><h3 id="payout-consent-title">Declaration &amp; Consent</h3><label className={common.consent}><input type="checkbox" name="payoutConsent" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>I confirm that the payout account details provided are accurate and belong to {initial.business.legalName || "my business"}. I am authorized to use this account to receive payouts from Sidra, and I understand that incorrect information may result in payout delays or account suspension.</span></label></section>
        {feedback && <p className={common.feedback} role="status">{feedback}</p>}
        <footer className={`${common.formActions} ${styles.actions}`}><Link href="/admin/onboarding/identity-verification" className={common.outlineButton}>← Back</Link><div><button type="button" className={common.outlineButton} onClick={saveDraft}><BankIcon name="save" />Save Draft</button><button type="submit" className={common.continueButton}>Continue to Jewellery Documents<ArrowRightIcon /></button></div></footer>
      </form>
      <aside className={common.rightRail} aria-label="Payout application information">
        <ApplicationProgress current={3} completed={completed} />
        <section><h3>Payout Verification Status</h3><div className={common.identityStatus}><span><BankIcon name="clock" /></span><div><strong>Pending Verification</strong><p>Upload your bank document or complete test deposit verification to activate payouts.</p></div></div></section>
        <section><div className={styles.railHeading}><h3>Required Bank Details</h3><span>{readyCount}/5</span></div><ul className={styles.requiredDetails}>{requiredDetails.map((detail) => <li key={detail.title} data-ready={detail.ready}><span>{detail.ready ? <CheckIcon /> : "○"}</span>{detail.title}</li>)}</ul></section>
        <section><h3>Verification Method</h3><fieldset className={styles.railMethods}><legend className={styles.srOnly}>Selected bank verification method</legend><label data-selected={data.method === "document"}><input type="radio" name="verificationMethodRail" checked={data.method === "document"} onChange={() => update("method", "document")} /><span>Bank document upload<small>Recommended method</small></span></label><label data-selected={data.method === "deposit"}><input type="radio" name="verificationMethodRail" checked={data.method === "deposit"} onChange={() => update("method", "deposit")} /><span>Test deposit verification<small>Two small deposits</small></span></label></fieldset></section>
        <section><h3>Expected Payout Schedule</h3><div className={styles.expectedSchedule}><span><BankIcon name="calendar" /></span><div><strong>{scheduleLabel}</strong><p>After verification</p></div></div></section>
        <section className={common.security}><BankIcon name="lock" /><div><h3>Security &amp; Privacy</h3><p>Your bank details are used for payouts and compliance. Review how your information is handled.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Bank Details & Privacy", "Bank details saved with Save Draft remain in this browser session. Your bank document stays in memory on this page. No verification provider or payout service is connected yet.")}>Learn More<ArrowRightIcon /></button></section>
        <section className={common.support}><BankIcon name="headset" /><div><h3>Need Help?</h3><p>Our support team is here to help you with the payout setup process.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Payout Setup Help", "Enter the bank account holder’s legal name, bank name, IBAN or account number, SWIFT/BIC and payout currency. Use a recent statement showing the same holder, bank and account number.")}>View Help Center<ArrowRightIcon /></button><button type="button" className={common.outlineButton} onClick={() => openInfo("Contact Support", "Seller support is not connected yet. You can save your draft and return to this page later.")}>Contact Support<ArrowRightIcon /></button></section>
      </aside>
    </div>
    <footer className={styles.footer}>{["Help Center", "Terms of Service", "Privacy Policy", "Contact Us"].map((title) => <button type="button" key={title} onClick={() => openInfo(title, title === "Help Center" ? "Complete your payout details using the legal information shown on your bank statement." : `${title} will be available before payout services are activated.`)}>{title}</button>)}<span>English</span></footer>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="payout-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><h2 id="payout-dialog-title">{info.title}</h2><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}