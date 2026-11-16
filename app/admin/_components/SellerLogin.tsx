"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { safeSellerReturnPath } from "@/lib/auth/seller-path";
import hero from "@/app/images/jewelleryHero.png";
import styles from "./SellerLogin.module.css";

function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    hidden: <><path d="m3 3 18 18M10.5 5.1 12 5c6.5 0 10 7 10 7a20 20 0 0 1-3 4M6 6a21 21 0 0 0-4 6s3.5 7 10 7a13 13 0 0 0 5-1M10 10a3 3 0 0 0 4 4" /></>,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    chevron: <path d="m9 5 7 7-7 7" />,
    user: <><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
    shield: <><path d="m12 2 8 3v6c0 5-8 11-8 11S4 16 4 11V5l8-3Z" /><path d="m8 11 3 3 5-6" /></>,
    warning: <><path d="m10.3 3.5-8 14A2 2 0 0 0 4 20h16a2 2 0 0 0 1.7-2.5l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 8v5m0 3v.1" /></>,
    alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 3v.1" /></>,
    diamond: <><path d="m3 8 4-5h10l4 5-9 13L3 8Zm0 0h18M7 3l5 18 5-18M7 8l5-5 5 5" /></>,
    store: <><path d="M4 10v11h16V10M3 7l2-4h14l2 4v3a3 3 0 0 1-4 0 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-4 0V7Zm0 0h18M9 21v-7h6v7" /></>,
    chart: <><path d="M3 3v18h19M7 16v-5h3v5m4 0V7h3v9m3 0V3" /></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const information = {
  recovery: { 
    title: "Forgot your password?",
    text: "Password recovery will be available when Seller Center account services are connected."},
  register: { 
    title: "Create a seller account", 
    text: "Seller registration is the next step. This page is currently a preview of the Seller Center sign-in experience."},
  verification: { 
    title: "Email verification required?", 
    text: "Once account services are connected, you will be able to request a new verification link for your business email here."},
  support: { 
    title: "Contact Support", 
    text: "Seller support is not connected yet. Account access and restriction requests will be handled here once support is available."},
  terms: {
    title: "Seller Terms", 
    text: "The SIDRA Seller Terms will be available here before seller registration opens."},
  privacy: { 
    title: "Privacy Policy", 
    text: "The SIDRA Privacy Policy will be available here before account services are activated."},
};
type InformationKey = keyof typeof information;

export function SellerLogin() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const submissionLock = useRef(false);
  const [activeInfo, setActiveInfo] = useState<InformationKey>("support");
  const dialog = useRef<HTMLDialogElement>(null);

  function openInfo(key: InformationKey) {
    setActiveInfo(key);
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    submissionLock.current = true;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/seller/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password"), remember: form.get("remember") === "on" }) });
      if (!response.ok) {
        setMessage(response.status === 401 || response.status === 403 ? "Email or password was not accepted." : "Sign-in could not be completed. Please try again later.");
        submissionLock.current = false;
        return;
      }
      router.replace(safeSellerReturnPath(new URLSearchParams(window.location.search).get("returnTo")));
      router.refresh();
    } catch { setMessage("Seller service could not be reached. Please try again later."); submissionLock.current = false; }
    finally { setPending(false); }
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <section className={styles.hero} aria-labelledby="seller-welcome">
          <div className={styles.heroArtwork}>
            <Image src={hero} alt="Gold and diamond rings displayed on warm natural stone" fill preload unoptimized
              sizes="(min-width: 1288px) 660px, (min-width: 1024px) 54vw, (min-width: 732px) 692px, 100vw"
              className={styles.heroImage}/>
          </div>
          <div className={styles.heroShade} />
          <Link href="/" className={styles.logo} aria-label="SIDRA home">
          SIDRA<span>SELLER CENTER</span>
          </Link>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Sell to a brighter<br className={styles.desktopBreak}/>tomorrow</p>
            <h1 id="seller-welcome">Grow Your Jewellery Business with SIDRA</h1>
            <p className={styles.intro}>Reach new customers, manage your store, and be part of a trusted global marketplace for fine jewellery.</p>
            <ul className={styles.features}>
              {[
                { icon: "diamond", title: "Trusted Marketplace", text: "Connect with verified buyers worldwide" },
                { icon: "store", title: "Simple Store Management", text: "Easily list, manage and grow your products" },
                { icon: "chart", title: "More Opportunities", text: "A secure and professional platform for jewellery businesses" },
              ].map((feature) => <li key={feature.title}><span className={styles.featureIcon}><Icon name={feature.icon} /></span><div><h2>{feature.title}</h2><p>{feature.text}</p></div></li>)}
            </ul>
          </div>
          <p className={styles.signature}>More<br />Beautiful<br />Stories<br /><span>Together</span></p>
        </section>
        <section className={styles.formPanel} aria-labelledby="login-title">
          <div className={styles.formContent}>
            <header className={styles.formHeader}>
              <h2 id="login-title">Welcome Back</h2>
              <p>Sign in to your SIDRA Seller Center</p>
              <span>Manage your store, products, orders and more.</span>
            </header>
            <form onSubmit={submit} className={styles.form}>
              <div className={styles.field}>
                <label htmlFor="business-email">Business Email <span>*</span></label>
                <div className={styles.inputWrap}><Icon name="mail" /><input id="business-email" name="email" type="email" autoComplete="username" placeholder="name@yourcompany.com" required /></div>
              </div>
              <div className={styles.field}>
                <label htmlFor="seller-password">Password <span>*</span></label>
                <div className={styles.inputWrap}><Icon name="lock" /><input id="seller-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required /><button className={styles.passwordToggle} type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "hidden" : "eye"} /></button></div>
              </div>
              <div className={styles.formOptions}><label><input name="remember" type="checkbox" defaultChecked />Remember this device</label><Link href="/admin/account-recovery">Forgot password?</Link></div>
              {message && <p role="alert" className={styles.error}><Icon name="alert" />{message}</p>}
              <button type="submit" className={styles.signIn} disabled={pending}>{pending ? "Signing in..." : "Sign In"} <Icon name="arrow" /></button>
            </form>
            <div className={styles.divider}><span>or</span></div>
            <Link href="/admin/register" className={styles.createAccount}><Icon name="user" />Create a seller account</Link>
            <div className={styles.notices}>
              <div className={styles.secure}><Icon name="shield" /><div><h3>Seller access</h3><p>Sign-in confirms access to this account. Business verification and seller approval are separate steps.</p></div></div>
              <Link href="/admin/email-verification" className={styles.noticeButton}><span className={styles.mailIcon}><Icon name="mail" /></span><span><strong>Email verification help</strong><span>Verification requests are not connected yet.</span></span><Icon name="chevron" /></Link>
              <button type="button" className={`${styles.noticeButton} ${styles.restricted}`} onClick={() => openInfo("support")}><Icon name="warning" /><span><strong>Account temporarily restricted?</strong><span>If you believe this is a mistake, contact our support team.</span></span><Icon name="chevron" /></button>
            </div>
            <div className={styles.support}>Need help? <button type="button" onClick={() => openInfo("support")}>Contact Support <Icon name="arrow" /></button></div>
            <p className={styles.legal}>By signing in, you agree to our <button type="button" onClick={() => openInfo("terms")}>Seller Terms</button> and <button type="button" onClick={() => openInfo("privacy")}>Privacy Policy.</button></p>
          </div>
        </section>
      </div>
      <dialog ref={dialog} className={styles.dialog} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }} aria-labelledby="login-info-title">
        <h2 id="login-info-title">{information[activeInfo].title}</h2>
        <p>{information[activeInfo].text}</p>
        <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </main>
  );
}
