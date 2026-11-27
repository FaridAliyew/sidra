"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import rings from "@/app/images/brands/hero.png";
import styles from "./SellerRegistration.module.css";
import { PhoneCountrySelect } from "./PhoneCountrySelect";
import { PREFILL_KEY } from "./business-information-model";

type IconName = "business" | "tag" | "user" | "mail" | "lock" | "eye" | "hidden" | "diamond" | "chart" | "shield" | "globe" | "help" | "menu" | "arrow";

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    business: <><path d="M5 22V6l7-4 7 4v16M3 22h18M9 7v2m6-2v2m-6 3v2m6-2v2m-6 3v5m6-5v5M9 17h6" /></>,
    tag: <><path d="M3 3h8l10 10-8 8L3 11V3Z" /><circle cx="7.5" cy="7.5" r="1" /></>,
    user: <><circle cx="12" cy="7" r="4" /><path d="M4 22v-3a8 8 0 0 1 16 0v3" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></>,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    hidden: <><path d="m3 3 18 18M10 5h2c6 0 10 7 10 7l-3 4M6 6l-4 6s4 7 10 7l5-1M10 10a3 3 0 0 0 4 4" /></>,
    diamond: <><path d="m2 8 5-5h10l5 5-10 14L2 8Zm0 0h20M7 3l5 19 5-19M7 8l5-5 5 5" /></>,
    chart: <><path d="M3 21h19M5 20V12h3v8m4 0V7h3v13m4 0V2h3v18" /></>,
    shield: <><path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z" /><path d="m7 12 3 3 7-7" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18M5 7h14M5 17h14" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3v.1" /></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const countries = [
  { code: "TR", label: "+90", name: "Türkiye", placeholder: "532 123 45 67", length: 10 },
  { code: "AZ", label: "+994", name: "Azerbaijan", placeholder: "50 123 45 67", length: 9 },
  { code: "GB", label: "+44", name: "United Kingdom", placeholder: "7400 123456", length: 10 },
  { code: "US", label: "+1", name: "United States", placeholder: "202 555 0123", length: 10 },
];

export function SellerRegistration() {
  const router = useRouter();
  const [country, setCountry] = useState("TR");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const submissionLock = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialogContent, setDialogContent] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const confirmationInput = useRef<HTMLInputElement>(null);
  const selectedCountry = countries.find((item) => item.code === country)!;
  const rules = [
    { label: "8 or more characters", valid: password.length >= 8 },
    { label: "At least one uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "At least one lowercase letter", valid: /[a-z]/.test(password) },
    { label: "At least one number or special character", valid: /[0-9]|[^A-Za-z0-9\s]/.test(password) },
  ];

  function openDialog(title: string, text: string) {
    setDialogContent({ title, text });
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    if (!rules.every((rule) => rule.valid)) {
      setFeedback("Please meet all the password requirements.");
      passwordInput.current?.focus();
      return;
    }
    if (password !== confirmation) {
      setFeedback("The passwords do not match.");
      confirmationInput.current?.focus();
      return;
    }
    const form = new FormData(event.currentTarget);
    submissionLock.current = true;
    setPending(true);
    setFeedback("");
    let response: Response;
    try {
      response = await fetch("/api/seller/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: form.get("contactName"), email: form.get("email"), password, phone: selectedCountry.label + String(form.get("phone") ?? "").replace(/\s/g, "") }) });
    } catch {
      setFeedback("Account creation could not be confirmed. Please check your account before trying again.");
      setPending(false);
      submissionLock.current = false;
      return;
    }
    if (!response.ok) {
      setFeedback(response.status === 400 ? "Please check the account details." : response.status === 503 ? "Seller service is temporarily unavailable. Please check your account before trying again." : "Account creation could not be confirmed. Please check your account before trying again.");
      setPending(false);
      submissionLock.current = false;
      return;
    }
    let registration: { signedIn?: boolean };
    try { registration = await response.json(); }
    catch {
      setFeedback("Account creation could not be confirmed. Please check your account before trying again.");
      setPending(false); submissionLock.current = false; return;
    }
    // Business fields remain the original local prefill; account creation also sends the existing phone input.
    try {
      window.sessionStorage.setItem(PREFILL_KEY, JSON.stringify({
        legalName: String(form.get("businessName") ?? ""),
        tradeName: String(form.get("brandName") ?? ""),
        representative: String(form.get("contactName") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? ""),
        country,
      }));
    } catch {
      // A storage failure must not make a completed registration look like a failed request.
      setFeedback("Account created. Your extra business details were not saved in this browser; enter them on the next page.");
    } finally {
      setPending(false);
    }
    router.push(registration.signedIn === false ? "/admin?returnTo=%2Fadmin%2Fonboarding%2Fbusiness-information" : "/admin/onboarding/business-information");
    router.refresh();
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <button type="button" className={styles.menuButton} aria-label="Seller account menu" aria-controls="registration-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Icon name="menu" /></button>
          <Link href="/admin" className={styles.logo}>SIDRA<span>SELLER CENTER</span></Link>
          <div className={styles.headerActions}><span><Icon name="globe" />English<svg className={styles.languageChevron} width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></span><button type="button" onClick={() => openDialog("Seller Support", "Seller support will be available when account services are connected.")}><Icon name="help" /><span>Help</span></button></div>
        </header>
        {menuOpen && <nav id="registration-menu" className={styles.menu} aria-label="Seller account"><Link href="/admin" onClick={() => setMenuOpen(false)}>Sign In</Link><Link href="/admin/account-recovery" onClick={() => setMenuOpen(false)}>Account Recovery</Link><Link href="/admin/email-verification" onClick={() => setMenuOpen(false)}>Email Verification</Link><Link href="/admin/register" onClick={() => setMenuOpen(false)}>Create Seller Account</Link><Link href="/admin/onboarding/business-information" onClick={() => setMenuOpen(false)}>Business Information</Link><Link href="/admin/onboarding/identity-verification" onClick={() => setMenuOpen(false)}>Identity Verification</Link><Link href="/admin/onboarding/payout-account" onClick={() => setMenuOpen(false)}>Payout Account</Link><Link href="/admin/onboarding/jewellery-documents" onClick={() => setMenuOpen(false)}>Jewellery Documents</Link><Link href="/admin/onboarding/shipping-returns" onClick={() => setMenuOpen(false)}>Shipping &amp; Returns</Link><Link href="/admin/onboarding/store-setup" onClick={() => setMenuOpen(false)}>Store Setup</Link><Link href="/admin/onboarding/review-submit" onClick={() => setMenuOpen(false)}>Review &amp; Submit</Link><Link href="/admin/onboarding/application-status" onClick={() => setMenuOpen(false)}>Application Status</Link><Link href="/admin/dashboard" onClick={() => setMenuOpen(false)}>Overview</Link></nav>}
        <div className={styles.content}>
          <section className={styles.hero} aria-labelledby="registration-welcome">
            <div className={styles.heroArt}><Image src={rings} alt="Gold diamond ring on warm natural stone" fill preload unoptimized sizes="(min-width: 1024px) 600px, 100vw" /></div>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}><span>SIDRA</span> Seller Center</p>
              <h1 id="registration-welcome">Start Your<br />Jewellery Business<br />with SIDRA</h1>
              <p className={styles.intro}>Create your seller account and take the first step to reach customers across Türkiye and beyond.</p>
              <ul className={styles.benefits}>
                <li><Icon name="diamond" /><span>Showcase your unique jewellery collection to a global audience</span></li>
                <li><Icon name="chart" /><span>Manage your sales, orders and payouts with ease</span></li>
                <li><Icon name="shield" /><span>Sell with confidence on a secure and compliant platform</span></li>
              </ul>
              <div className={styles.goldLine} />
            </div>
          </section>
          <section className={styles.formPanel} aria-labelledby="register-title">
            <h2 id="register-title">Create Seller Account</h2>
            <p className={styles.subtitle}>Contact name, email and password create the account. Other business details remain a draft in this browser.</p>
            <ol className={styles.progress} aria-label="Seller registration stages">
              <li aria-current="step"><span>1</span><p>Account<br />Creation</p></li><li><span>2</span><p>Business<br />Verification</p></li><li><span>3</span><p>Store<br />Activation</p></li>
            </ol>
            <form className={styles.form} onSubmit={submit}>
              <div className={styles.field}><label htmlFor="legal-business">Legal Business Name <b>*</b></label><div className={styles.inputWrap}><Icon name="business" /><input id="legal-business" name="businessName" autoComplete="organization" placeholder="e.g. Lumea Kuyumculuk Ticaret Limited Şirketi" required pattern=".*\S.*" /></div></div>
              <div className={styles.field}><label htmlFor="brand-name">Store / Brand Name <span>(Optional)</span></label><div className={styles.inputWrap}><Icon name="tag" /><input id="brand-name" name="brandName" placeholder="e.g. Lumea Jewellery" /></div></div>
              <div className={styles.field}><label htmlFor="contact-name">Authorized Contact Full Name <b>*</b></label><div className={styles.inputWrap}><Icon name="user" /><input id="contact-name" name="contactName" autoComplete="name" placeholder="e.g. Ahmet Yılmaz" required pattern=".*\S.*" /></div></div>
              <div className={styles.field}><label htmlFor="register-email">Business Email <b>*</b></label><div className={styles.inputWrap}><Icon name="mail" /><input id="register-email" name="email" type="email" autoComplete="email" placeholder="you@yourcompany.com" required /></div></div>
              <div className={styles.field}><label htmlFor="register-phone">Phone Number <b>*</b></label><div className={styles.phoneRow}><PhoneCountrySelect countries={countries} value={country} onChange={setCountry} /><input id="register-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder={selectedCountry.placeholder} required pattern={`(?:[0-9]\\s*){${selectedCountry.length}}`} title={`Enter a ${selectedCountry.length}-digit phone number without the country code.`} /></div></div>
              <div className={styles.field}><label htmlFor="register-password">Password <b>*</b></label><div className={styles.inputWrap}><Icon name="lock" /><input ref={passwordInput} id="register-password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Create a strong password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} aria-describedby="register-password-rules" required /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}><Icon name={showPassword ? "eye" : "hidden"} /></button></div></div>
              <div className={styles.field}><label htmlFor="register-confirm">Confirm Password <b>*</b></label><div className={styles.inputWrap}><Icon name="lock" /><input ref={confirmationInput} id="register-confirm" name="confirmPassword" type={showConfirmation ? "text" : "password"} autoComplete="new-password" placeholder="Confirm your password" minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /><button type="button" aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"} aria-pressed={showConfirmation} onClick={() => setShowConfirmation(!showConfirmation)}><Icon name={showConfirmation ? "eye" : "hidden"} /></button></div></div>
              <div id="register-password-rules" className={styles.passwordRules}><p>Your password must contain at least:</p><ul>{rules.map((rule) => <li key={rule.label} data-valid={rule.valid}><span aria-hidden="true">{rule.valid ? "✓" : "⊙"}</span>{rule.label}</li>)}</ul></div>
              <div className={styles.agreement}><input id="seller-agreement" name="agreement" type="checkbox" required /><label htmlFor="seller-agreement">I understand that account creation does not verify or approve my business.</label><b>*</b></div>
              {feedback && <p className={styles.feedback} role="alert">{feedback}</p>}
              <button type="submit" className={styles.submit} disabled={pending}>{pending ? "Creating account..." : "Create Seller Account"} <Icon name="arrow" /></button>
            </form>
            <p className={styles.signIn}>Already have a seller account? <Link href="/admin">Sign In</Link></p>
            <aside className={styles.notice}><span aria-hidden="true">ⓘ</span><div><h3>Account creation is not seller verification.</h3><p>After registration, you will need to complete business information and document verification before you can publish products or receive payouts.</p></div></aside>
          </section>
        </div>
      </div>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="register-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><h2 id="register-dialog-title">{dialogContent.title}</h2><p>{dialogContent.text}</p><button type="button" onClick={() => dialog.current?.close()}>Close</button></dialog>
    </main>
  );
}
