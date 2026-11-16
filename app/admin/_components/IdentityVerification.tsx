"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import {
  ArrowRightIcon, BagIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon,
  CreditCardIcon, GlobeIcon, GridIcon, HelpCircleIcon, HomeIcon,
  MenuIcon, ReturnBoxIcon, SearchIcon, ShieldCheckIcon, TruckIcon,
} from "@/components/Icons";
import rings from "@/app/images/brands/hero.png";
import { DRAFT_KEY, PREFILL_KEY, parseBusinessDraft } from "./business-information-model";
import { IDENTITY_DRAFT_KEY, identityCountries, namesMatch, parseIdentityDraft, validateIdFile, type IdentityData } from "./identity-verification-model";
import styles from "./IdentityVerification.module.css";
import { SellerApiAvailabilityNotice } from "./SellerApiAvailabilityNotice";
import { CountryFlag } from "./PhoneCountrySelect";
import { IDENTITY_READY_KEY } from "./payout-account-model";

type IconName = "id" | "car" | "picture" | "upload" | "camera" | "save" | "clock" | "lock" | "message" | "chart" | "settings" | "bell" | "megaphone" | "headset";

function DetailIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    id: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M6 16a3 3 0 0 1 6 0m3-7h3m-3 4h3" /></>,
    car: <><path d="m5 9 2-5h10l2 5M3 10h18v9H3v-9ZM5 19v2m14-2v2M3 14h18M7 11v1m10-1v1" /></>,
    picture: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8" cy="8" r="1.5" /><path d="m3 17 6-6 4 4 3-3 5 5" /></>,
    upload: <><path d="M4 15v6h16v-6M12 17V3m-5 5 5-5 5 5" /></>,
    camera: <><path d="M3 7h4l2-3h6l2 3h4v14H3V7Z" /><circle cx="12" cy="13" r="4" /></>,
    save: <><path d="M3 3h15l3 3v15H3V3Zm4 0v7h10V3M7 21v-7h10v7" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 3" /></>,
    lock: <><rect x="4" y="10" width="16" height="12" rx="2" /><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 4v4" /></>,
    message: <path d="M3 3h18v14H9l-6 5V3Z" />,
    chart: <><path d="M3 21h18M5 18v-5h3v5m4 0V7h3v11m4 0V3h3v15" /></>,
    settings: <><path d="m9 3 1-2h4l1 2 3 1 2 1 2 4-1 2v3l1 2-2 4-3 1-2 1h-4l-1-2-3-1-2-1-2-4 1-2V9L2 7l2-4 3 1 2-1Z" /><circle cx="12" cy="12" r="4" /></>,
    bell: <><path d="M4 17h16l-2-3V8a6 6 0 0 0-12 0v6l-2 3Zm5 3a3 3 0 0 0 6 0" /></>,
    megaphone: <><path d="M3 9h5l13-6v18L8 15H3V9Zm5 6 2 7H6l-2-7m4-6v6" /></>,
    headset: <><path d="M3 13v-1a9 9 0 0 1 18 0v6a4 4 0 0 1-4 4h-3M3 11h4v8H3v-8Zm14 0h4v8h-4v-8Z" /></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const stages = ["Business Information", "Identity Verification", "Payout Account", "Jewellery Documents", "Shipping & Returns", "Store Setup", "Review & Submit"];
const navigation = [
  { title: "Overview", icon: <HomeIcon />, href: "/admin/onboarding/business-information" },
  { title: "Products", icon: <DetailIcon name="id" /> },
  { title: "Collections", icon: <GridIcon /> },
  { title: "Inventory", icon: <BagIcon /> },
  { title: "Orders", icon: <BagIcon /> },
  { title: "Returns", icon: <ReturnBoxIcon /> },
  { title: "Messages", icon: <DetailIcon name="message" /> },
  { title: "Marketing", icon: <DetailIcon name="megaphone" /> },
  { title: "Analytics", icon: <DetailIcon name="chart" /> },
  { title: "Finance", icon: <CreditCardIcon /> },
  { title: "Storefront", icon: <TruckIcon />, href: "/" },
  { title: "Account Health", icon: <ShieldCheckIcon /> },
  { title: "Settings", icon: <DetailIcon name="settings" /> },
];

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidra-identity-draft", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sidra-identity-draft", callback);
  };
}

function readSnapshot() {
  try {
    return JSON.stringify({
      identity: sessionStorage.getItem(IDENTITY_DRAFT_KEY) || "",
      business: localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(PREFILL_KEY) || "",
    });
  } catch {
    return "";
  }
}

type SelectedFile = { file: File; preview: string };

function DocumentUpload({ side, title, value, onChange }: { side: "front" | "back"; title: string; value: SelectedFile | null; onChange: (file: SelectedFile | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  useEffect(() => () => { if (value?.preview) URL.revokeObjectURL(value.preview); }, [value]);

  function choose(file?: File) {
    if (!file) return;
    const issue = validateIdFile(file);
    setError(issue);
    if (issue) return;
    onChange({ file, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : "" });
  }

  return <div className={styles.uploadField}>
    <label htmlFor={`identity-${side}`}>{title} <b>*</b></label>
    <div className={styles.dropzone} data-dragging={dragging} data-selected={Boolean(value)} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files[0]); }}>
      {value?.preview ? <Image src={value.preview} width={140} height={82} unoptimized alt={`${title} document preview`} className={styles.documentPreview} /> : <span className={styles.uploadIcon}><DetailIcon name={value ? "id" : "picture"} /></span>}
      <p className={styles.fileName}>{value ? value.file.name : `Upload ${side === "front" ? "front side" : "back side"}`}</p>
      <span>{value ? `${(value.file.size / 1024 / 1024).toFixed(2)} MB · Ready to submit` : "JPG, PNG or PDF (max 10 MB)"}</span>
      <input ref={input} id={`identity-${side}`} type="file" accept="image/jpeg,image/png,application/pdf" className={styles.fileInput} aria-describedby={error ? `${side}-file-error` : undefined} onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
      <div className={styles.uploadActions}><button type="button" onClick={() => input.current?.click()}><DetailIcon name="upload" />{value ? "Replace File" : "Choose File"}</button>{value && <button type="button" aria-label={`Remove ${title.toLowerCase()}`} onClick={() => { onChange(null); setError(""); }}><CloseIcon /></button>}</div>
    </div>
    {error && <p id={`${side}-file-error`} role="alert" className={styles.fileError}>{error}</p>}
  </div>;
}

export function IdentityVerification() {
  const router = useRouter();
  const snapshot = useSyncExternalStore(subscribeStorage, readSnapshot, () => "");
  const initial = useMemo(() => {
    let saved = { identity: "", business: "" };
    try { if (snapshot) saved = JSON.parse(snapshot); } catch { /* Use an empty form for unavailable storage. */ }
    const business = parseBusinessDraft(saved.business);
    const identity = parseIdentityDraft(saved.identity || JSON.stringify({ fullName: business.representative, idCountry: business.country }));
    return { identity, business };
  }, [snapshot]);
  const [edits, setEdits] = useState<IdentityData | null>(null);
  const data = edits ?? initial.identity;
  const [front, setFront] = useState<SelectedFile | null>(null);
  const [back, setBack] = useState<SelectedFile | null>(null);
  const [selfie, setSelfie] = useState("");
  const [consent, setConsent] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dialogContent, setDialogContent] = useState({ title: "", text: "" });
  const infoDialog = useRef<HTMLDialogElement>(null);
  const cameraDialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const cameraStream = useRef<MediaStream | null>(null);
  const needsBack = data.idType !== "passport";
  const requiredCount = needsBack ? 3 : 2;
  const readyCount = Number(Boolean(front)) + (needsBack ? Number(Boolean(back)) : 0) + Number(Boolean(selfie));
  const businessDone = Boolean(initial.business.legalName && initial.business.address && initial.business.mersis);
  const businessName = initial.business.tradeName || initial.business.legalName || "Your Business";
  const nameMatches = namesMatch(data.fullName, initial.business.representative);
  const searchPages = [
    { title: "Business Information", href: "/admin/onboarding/business-information" },
    { title: "Identity Verification", href: "/admin/onboarding/identity-verification" },
    { title: "Create Seller Account", href: "/admin/register" },
  ];

  useEffect(() => () => { cameraStream.current?.getTracks().forEach((track) => track.stop()); }, []);

  function update<K extends keyof IdentityData>(field: K, value: IdentityData[K]) {
    setEdits({ ...data, [field]: value });
    setFeedback("");
  }

  function showInfo(title: string, text: string) {
    setDialogContent({ title, text });
    infoDialog.current?.showModal();
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(IDENTITY_DRAFT_KEY, JSON.stringify(data));
      window.dispatchEvent(new Event("sidra-identity-draft"));
      setFeedback("Personal details saved for this browser session. Document files and your selfie must be selected again if you reload this page.");
      return true;
    } catch {
      setFeedback("Your draft could not be saved. Please allow browser storage and try again.");
      return false;
    }
  }

  function stopCamera() {
    cameraStream.current?.getTracks().forEach((track) => track.stop());
    cameraStream.current = null;
    if (video.current) video.current.srcObject = null;
    setCameraReady(false);
  }

  async function startCamera() {
    setCameraError("");
    setCameraBusy(true);
    cameraDialog.current?.showModal();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
      if (!cameraDialog.current?.open || !video.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      cameraStream.current = stream;
      video.current.srcObject = stream;
      await video.current.play();
      setCameraReady(true);
    } catch (error) {
      stopCamera();
      setCameraError(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Camera access was blocked. Allow camera access in your browser and try again."
        : "The camera could not be started. Check that your camera is connected and available, then try again.");
    } finally {
      setCameraBusy(false);
    }
  }

  function captureSelfie() {
    if (!video.current?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.current.videoWidth;
    canvas.height = video.current.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraError("The photo could not be captured. Please try again.");
      return;
    }
    context.drawImage(video.current, 0, 0);
    setSelfie(canvas.toDataURL("image/jpeg", .9));
    stopCamera();
    cameraDialog.current?.close();
    setFeedback("Selfie captured. Identity and liveness checks have not been performed yet.");
  }

  function continueToPayout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!front || (needsBack && !back) || !selfie) {
      setFeedback("Please select all required ID documents and take a selfie before continuing.");
      return;
    }
    if (data.birthDate > new Date().toISOString().slice(0, 10)) {
      setFeedback("Please enter a date of birth in the past.");
      return;
    }
    if (saveDraft()) {
      try {
        sessionStorage.setItem(IDENTITY_READY_KEY, "true");
        router.push("/admin/onboarding/payout-account");
      } catch {
        setFeedback("The next stage could not be opened. Please allow browser storage and try again.");
      }
    }
  }

  return <div className={styles.page}>
    <aside className={styles.sidebar} data-open={menuOpen} id="identity-navigation">
      <Link href="/" className={styles.logo}>SIDRA<span>JEWELLERY LIVES FURTHER</span></Link>
      <h2>Seller Center</h2>
      <nav aria-label="Seller Center">{navigation.map((item) => item.href ? <Link key={item.title} href={item.href} onClick={() => setMenuOpen(false)}>{item.icon}{item.title}</Link> : <button type="button" disabled title="This section is not available yet" key={item.title}>{item.icon}{item.title}</button>)}</nav>
      <div className={styles.promotion}><Image src={rings} alt="Gold diamond ring on natural stone" fill unoptimized sizes="190px" /><div><h3>Brighter<br />Together</h3><p>A more sustainable jewellery future.</p><Link href="/">Our Impact <ArrowRightIcon /></Link></div></div>
      <Link href="/" className={`${styles.logo} ${styles.bottomLogo}`}>SIDRA<span>JEWELLERY LIVES FURTHER</span></Link>
    </aside>
    {menuOpen && <button className={styles.menuBackdrop} type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className={styles.workspace}>
      <header className={styles.header}>
        <button type="button" className={styles.menuButton} aria-label="Seller Center menu" aria-expanded={menuOpen} aria-controls="identity-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <CloseIcon /> : <MenuIcon />}</button>
        <Link href="/" className={styles.mobileLogo}>SIDRA</Link>
        <div className={styles.search}><SearchIcon /><input aria-label="Search Seller Center pages" placeholder="Search products, orders, customers, or help..." value={query} onChange={(event) => setQuery(event.target.value)} />{query && <div className={styles.searchResults}>{searchPages.filter((page) => page.title.toLowerCase().includes(query.toLowerCase())).map((page) => <Link key={page.href} href={page.href} onClick={() => setQuery("")}>{page.title}<ChevronRightIcon /></Link>)}{!searchPages.some((page) => page.title.toLowerCase().includes(query.toLowerCase())) && <p>No matching pages.</p>}</div>}</div>
        <div className={styles.headerActions}><button type="button" className={styles.helpButton} onClick={() => showInfo("Verification Help", "Use a valid government-issued ID. Show all four corners and make sure the document is clear and readable. Your personal details must match your ID and business application.")}><HelpCircleIcon /><span>Help</span></button><button type="button" className={styles.bell} aria-label="Notifications" onClick={() => showInfo("Notifications", "There are no new notifications.")}><DetailIcon name="bell" /></button><div className={styles.account}><button type="button" aria-label="Seller account" aria-expanded={accountOpen} aria-controls="identity-account-menu" onClick={() => setAccountOpen(!accountOpen)}><span className={styles.avatar}>{businessName === "Your Business" ? "AN" : businessName.slice(0, 2).toUpperCase()}</span><span>{businessName}<small>Seller</small></span><ChevronDownIcon /></button>{accountOpen && <nav id="identity-account-menu" aria-label="Account"><Link href="/admin/onboarding/business-information">Business Information</Link><Link href="/admin">Sign In</Link></nav>}</div><Link href="/" className={styles.viewStore}>View Store <ArrowRightIcon /></Link></div>
      </header>
      <main className={styles.main}>
        <SellerApiAvailabilityNotice />
        <div className={styles.banner}><Image src={rings} alt="" fill preload unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><div className={styles.bannerCopy}><div className={styles.breadcrumb}><Link href="/admin/onboarding/business-information">← Seller Center</Link><ChevronRightIcon /><span>Seller Onboarding</span></div><h1>Seller Onboarding</h1><p>Complete your seller profile to start selling on Sidra.<br />Provide accurate information to build trust with our customers.</p></div><p className={styles.signature}>More<br />Beautiful<br />Stories<br />Together</p></div>
        <nav className={styles.stages} aria-label="Seller onboarding progress"><ol>{stages.map((stage, index) => <li key={stage} data-current={index === 1} data-complete={index === 0 && businessDone}><span>{index === 0 && businessDone ? <CheckIcon /> : index + 1}</span>{index === 0 ? <Link href="/admin/onboarding/business-information">{stage}</Link> : <p aria-current={index === 1 ? "step" : undefined}>{stage}</p>}</li>)}</ol></nav>
        <div className={styles.columns}>
          <form className={styles.form} onSubmit={continueToPayout}>
            <section aria-labelledby="identity-title"><h2 id="identity-title">Identity Verification</h2><p className={styles.description}>Verify your identity with a valid government-issued ID. This helps us keep Sidra safe and trusted for all users.</p><div className={`${styles.field} ${styles.idCountry}`}><label htmlFor="id-country">Country of ID <b>*</b></label><div className={styles.countrySelect}><CountryFlag code={data.idCountry} /><select id="id-country" value={data.idCountry} onChange={(event) => { if (event.target.value !== data.idCountry) { setFront(null); setBack(null); } update("idCountry", event.target.value); }} required>{identityCountries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</select></div></div>
              <fieldset className={styles.idTypes}><legend>ID Type <b>*</b></legend>{[{ value: "national", title: "National ID Card", subtitle: data.idCountry === "TR" ? "(T.C. Kimlik Kartı)" : "(Government-issued ID)", icon: <DetailIcon name="id" /> }, { value: "passport", title: "Passport", subtitle: "(Uluslararası Pasaport)", icon: <GlobeIcon /> }, { value: "license", title: "Driver’s License", subtitle: data.idCountry === "TR" ? "(Sürücü Belgesi)" : "(Driving licence)", icon: <DetailIcon name="car" /> }].map((type) => <label key={type.value} data-selected={data.idType === type.value}><input type="radio" name="id-type" value={type.value} checked={data.idType === type.value} onChange={() => { if (data.idType !== type.value) { setFront(null); setBack(null); } update("idType", type.value as IdentityData["idType"]); }} /><span className={styles.typeIcon}>{type.icon}</span><strong>{type.title}</strong><span>{type.subtitle}</span>{type.value === "national" && <small>Recommended</small>}</label>)}</fieldset>
            </section>
            <section aria-labelledby="upload-title"><h3 id="upload-title">Upload Your ID</h3><p className={styles.description}>Upload clear, high-quality photos of your ID. Make sure all details are visible, not cropped or blurred.</p><div className={styles.uploadGrid}><DocumentUpload side="front" title={needsBack ? "Front Side" : "Passport Photo Page"} value={front} onChange={setFront} />{needsBack && <DocumentUpload side="back" title="Back Side" value={back} onChange={setBack} />}</div></section>
            <section aria-labelledby="personal-title"><h3 id="personal-title">Personal Details</h3><p className={styles.description}>These details must match your government ID.</p><div className={styles.personalGrid}>
              <div className={`${styles.field} ${styles.half}`}><label htmlFor="identity-name">Full Legal Name <b>*</b></label><input id="identity-name" name="fullName" autoComplete="name" placeholder="Full name as shown on your ID" value={data.fullName} onChange={(event) => update("fullName", event.target.value)} pattern={String.raw`.*\S.*`} required /></div>
              <div className={`${styles.field} ${styles.half}`}><label htmlFor="identity-birth">Date of Birth <b>*</b></label><input id="identity-birth" name="birthDate" type="date" autoComplete="bday" min="1900-01-01" value={data.birthDate} onChange={(event) => update("birthDate", event.target.value)} required /></div>
              <div className={styles.field}><label htmlFor="identity-nationality">Nationality <b>*</b></label><select id="identity-nationality" value={data.nationality} onChange={(event) => update("nationality", event.target.value)} required>{identityCountries.map((country) => <option value={country.code} key={country.code}>{country.name}</option>)}</select></div>
              <div className={`${styles.field} ${styles.wide}`}><label htmlFor="identity-address">Residential Address <b>*</b></label><input id="identity-address" name="address" autoComplete="street-address" placeholder="Street and building address" value={data.address} onChange={(event) => update("address", event.target.value)} pattern={String.raw`.*\S.*`} required /></div>
              <div className={styles.field}><label htmlFor="identity-city">City <b>*</b></label><input id="identity-city" name="city" autoComplete="address-level2" placeholder="City" value={data.city} onChange={(event) => update("city", event.target.value)} pattern={String.raw`.*\S.*`} required /></div>
              <div className={styles.field}><label htmlFor="identity-postal">Postal Code <b>*</b></label><input id="identity-postal" name="postalCode" autoComplete="postal-code" placeholder="Postal code" value={data.postalCode} onChange={(event) => update("postalCode", event.target.value)} pattern={String.raw`.*\S.*`} required /></div>
              <div className={styles.field}><label htmlFor="identity-country">Country <b>*</b></label><div className={styles.countrySelect}><CountryFlag code={data.country} /><select id="identity-country" autoComplete="country" value={data.country} onChange={(event) => update("country", event.target.value)} required>{identityCountries.map((country) => <option value={country.code} key={country.code}>{country.name}</option>)}</select></div></div>
            </div></section>
            <section aria-labelledby="selfie-title"><h3 id="selfie-title">Selfie Verification</h3><p className={styles.description}>Take a live selfie to confirm that you are the same person as in your ID. This helps prevent fraud and keep the marketplace safe.</p><div className={styles.selfieBox}>{selfie ? <Image src={selfie} width={76} height={76} unoptimized alt="Your captured selfie" className={styles.selfiePreview} /> : <span className={styles.cameraIcon}><DetailIcon name="camera" /></span>}<div><h4>{selfie ? "Selfie captured" : "Take a selfie / start liveness check"}</h4><p>{selfie ? "Your photo is ready. Verification has not been performed yet." : "You will be asked to look at the camera and follow a few simple steps."}</p></div><button type="button" className={styles.outlineButton} onClick={startCamera} disabled={cameraBusy}>{selfie ? "Retake Selfie" : "Start Verification"}<ArrowRightIcon /></button></div></section>
            <div className={styles.matchBox}><ShieldCheckIcon /><div><h3>Information Match</h3><p>{initial.business.representative ? `Your name should match the authorized representative for ${businessName}.` : "Your personal details should match your seller application and business information."}</p></div><span data-match={nameMatches}>{nameMatches ? "✓ Name matches" : "Pending check"}</span></div>
            <section aria-labelledby="consent-title"><h3 id="consent-title">Declaration &amp; Consent</h3><label className={styles.consent}><input name="identityConsent" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>I confirm that the information provided is accurate and up to date. I consent to Sidra verifying my identity using this information and agree to the processing of my personal data in accordance with the <button type="button" onClick={() => showInfo("Privacy & Identity Documents", "Your selected documents and selfie remain in this page until a verification service is connected. Save Draft keeps personal text fields for this browser session; it does not save document images or submit them for verification.")}>Privacy Policy</button> and applicable laws.</span></label></section>
            {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
            <footer className={styles.formActions}><Link href="/admin/onboarding/business-information" className={styles.outlineButton}>← Back</Link><div><button type="button" className={styles.outlineButton} onClick={saveDraft}><DetailIcon name="save" />Save Draft</button><button type="submit" className={styles.continueButton}>Continue to Payout Account<ArrowRightIcon /></button></div></footer>
          </form>
          <aside className={styles.rightRail} aria-label="Application information">
            <section><h3>Application Progress</h3><p className={styles.progressText}>2 / 7 stages</p><div className={styles.progressSegments} aria-label="Current stage: 2 of 7">{stages.map((stage, index) => <span key={stage} data-current={index <= 1} />)}</div><ol className={styles.progressList}>{stages.map((stage, index) => <li key={stage} data-current={index === 1}><span>{index === 0 && businessDone ? <CheckIcon /> : index + 1}</span>{index === 0 ? <Link href="/admin/onboarding/business-information">{stage}</Link> : <span>{stage}</span>}</li>)}</ol></section>
            <section><h3>Identity Verification Status</h3><div className={styles.identityStatus}><span><DetailIcon name="clock" /></span><div><strong>{readyCount ? "In progress" : "Not started"}</strong><p>{readyCount === requiredCount ? "Files are ready. Identity verification is pending." : "Complete all required items to verify your identity."}</p></div></div></section>
            <section><h3>Required Items <span className={styles.count}>{readyCount}/{requiredCount}</span></h3><ul className={styles.requiredItems}>{[{ title: needsBack ? "Front side of ID" : "Passport photo page", ready: Boolean(front), icon: "id" as IconName, text: "Not selected" }, ...(needsBack ? [{ title: "Back side of ID", ready: Boolean(back), icon: "picture" as IconName, text: "Not selected" }] : []), { title: "Selfie verification", ready: Boolean(selfie), icon: "camera" as IconName, text: "Not completed" }].map((item) => <li key={item.title}><span><DetailIcon name={item.icon} /></span><div>{item.title}<small data-ready={item.ready}>{item.ready ? "Ready for review" : item.text}</small></div></li>)}</ul></section>
            <section><h3>Tips for Successful Verification</h3><ul className={styles.tips}>{["Use a valid, government-issued ID", "Make sure the photo is clear and bright", "All corners must be visible", "Information must match your application", "Avoid glare or blurred images"].map((tip) => <li key={tip}><CheckIcon />{tip}</li>)}</ul></section>
            <section><h3>Needs Attention</h3><div className={styles.attention}><span aria-hidden="true">!</span><p>Make sure your name and date of birth match your business information{businessName !== "Your Business" ? ` (${businessName})` : ""}.</p></div></section>
            <section className={styles.security}><DetailIcon name="lock" /><div><h3>Security &amp; Privacy</h3><p>Your documents are used for identity verification. Review how your information is handled before continuing.</p></div><button type="button" className={styles.outlineButton} onClick={() => showInfo("Security & Privacy", "Selected ID documents and selfies remain in memory on this page. They are not uploaded to a verification provider yet. Text drafts are saved in session storage and can be cleared by closing this browser session.")}>Learn More<ArrowRightIcon /></button></section>
            <section className={styles.support}><DetailIcon name="headset" /><div><h3>Need Help?</h3><p>Our support team is here to help you with the verification process.</p></div><button type="button" className={styles.outlineButton} onClick={() => showInfo("Verification Help", "Select National ID Card, Passport or Driver’s License. Upload clear JPG, PNG or PDF files under 10 MB. For a passport, select the page containing your photograph. Match every personal detail to your document.")}>View Help Center<ArrowRightIcon /></button><button type="button" className={styles.outlineButton} onClick={() => showInfo("Contact Support", "Seller support is not connected yet. You can save your draft and return to this page later.")}>Contact Support<ArrowRightIcon /></button></section>
          </aside>
        </div>
      </main>
    </div>
    <dialog ref={infoDialog} className={styles.dialog} aria-labelledby="identity-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) infoDialog.current?.close(); }}><h2 id="identity-dialog-title">{dialogContent.title}</h2><p>{dialogContent.text}</p><button type="button" className={styles.continueButton} onClick={() => infoDialog.current?.close()}>Close</button></dialog>
    <dialog ref={cameraDialog} className={`${styles.dialog} ${styles.cameraDialog}`} aria-labelledby="camera-dialog-title" onClose={stopCamera} onCancel={stopCamera} onClick={(event) => { if (event.target === event.currentTarget) { stopCamera(); cameraDialog.current?.close(); } }}><h2 id="camera-dialog-title">Take your selfie</h2><p>Face the camera in a well-lit place. Keep your face fully visible.</p><video ref={video} autoPlay muted playsInline aria-label="Selfie camera preview" />{cameraBusy && <p role="status">Starting camera…</p>}{cameraError && <p role="alert" className={styles.fileError}>{cameraError}</p>}<p className={styles.cameraNote}>Capturing a photo does not complete identity or liveness verification.</p><div className={styles.cameraActions}><button type="button" className={styles.outlineButton} onClick={() => { stopCamera(); cameraDialog.current?.close(); }}>Cancel</button>{cameraError ? <button type="button" className={styles.continueButton} onClick={startCamera}>Try Again</button> : <button type="button" className={styles.continueButton} disabled={!cameraReady || cameraBusy} onClick={captureSelfie}>Capture Selfie</button>}</div></dialog>
  </div>;
}
