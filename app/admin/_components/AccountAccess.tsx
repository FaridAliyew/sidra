"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import rings from "@/app/images/brands/hero.png";
import styles from "./AccountAccess.module.css";

type Kind = "recovery" | "verification";
type SymbolName = "mail" | "sent" | "lock" | "check" | "clock" | "shield" | "document" | "help" | "globe" | "menu" | "eye" | "arrow" | "user";

function Symbol({ name }: { name: SymbolName }) {
  const paths: Record<SymbolName, ReactNode> = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    sent: <><path d="m3 10 9-7 9 7v10H3V10Zm0 0 9 7 9-7M3 20l6-5m12 5-6-5" /><circle cx="19" cy="19" r="4" fill="currentColor" /><path d="m17 19 1.5 1.5 2-2.5" stroke="white" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></>,
    check: <path d="m5 12 5 5L20 7" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 3" /></>,
    shield: <><path d="m12 2 8 3v6c0 6-8 11-8 11S4 17 4 11V5l8-3Z" /><path d="m8 11 3 3 5-6" /></>,
    document: <><path d="M6 2h8l5 5v15H6V2Zm8 0v6h5M9 12h7m-7 4h7" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3v.1" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18M5 7h14M5 17h14" /></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    user: <><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const recoverySteps = ["Forgot Password", "Reset Link Sent", "Set New Password", "Success", "Link Expired / Invalid"];
const verificationSteps = ["Check Your Email", "Link Expired", "Resend Link", "Email Verified"];
const security = [
  { icon: "lock", title: "Generic Responses", text: "We do not confirm whether an account exists with the provided email address." },
  { icon: "shield", title: "Time-Limited Tokens", text: "Password reset links expire after 1 hour and email verification links expire after 24 hours." },
  { icon: "document", title: "Single-Use Links", text: "Each link can only be used once. If you request a new link, the previous link will be invalid." },
  { icon: "clock", title: "Rate Limiting", text: "To prevent abuse, there is a limit on how many reset or verification links can be requested." },
  { icon: "shield", title: "Account Activation", text: "Your account will not be activated until you verify your business email." },
] satisfies { icon: SymbolName; title: string; text: string }[];

function Note({ children, warm = false }: { children: ReactNode; warm?: boolean }) {
  return <div className={`${styles.note} ${warm ? styles.warm : ""}`}><span aria-hidden="true">ⓘ</span><div>{children}</div></div>;
}

function StateIcon({ name, tone = "gold" }: { name: SymbolName; tone?: "gold" | "green" | "red" }) {
  return <div className={`${styles.stateIcon} ${styles[tone]}`}><Symbol name={name} /></div>;
}

export function AccountAccess({ kind }: { kind: Kind }) {
  const verification = kind === "verification";
  const steps = verification ? verificationSteps : recoverySteps;
  const [active, setActive] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialogKind, setDialogKind] = useState<"help" | "email">("help");
  const dialog = useRef<HTMLDialogElement>(null);
  const rules = [
    { label: "At least 8 characters", valid: password.length >= 8 },
    { label: "Includes uppercase and lowercase letters", valid: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "Includes a number", valid: /\d/.test(password) },
    { label: "Includes a special character (e.g. !@#$%)", valid: /[^A-Za-z0-9\s]/.test(password) },
  ];

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function openDialog(value: "help" | "email") {
    setDialogKind(value);
    dialog.current?.showModal();
  }

  function requestLink(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setActive(verification ? 2 : 1);
    if (verification) setCooldown(60);
    setFeedback("No email has been sent. Account services are not connected yet.");
  }

  function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rules.every((rule) => rule.valid)) {
      setFeedback("Please meet all four password requirements.");
      return;
    }
    if (password !== confirmation) {
      setFeedback("The passwords do not match.");
      return;
    }
    setActive(3);
    setPassword("");
    setConfirmation("");
    setFeedback("No account password has been changed. Account services are not connected yet.");
  }

  const backLink = <Link className={styles.textLink} href="/admin">Back to Sign In</Link>;
  const signIn = <Link className={styles.primary} href="/admin">Go to Sign In</Link>;

  function recoveryContent(index: number) {
    if (index === 0) return <>
      <p>Enter your business email and we&apos;ll send you a password reset link.</p>
      <StateIcon name="mail" />
      <form onSubmit={requestLink} className={styles.form}>
        <label htmlFor="recovery-email">Business Email</label>
        <input id="recovery-email" name="email" type="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <button className={styles.primary} type="submit">Send Reset Link</button>
      </form>{backLink}
    </>;
    if (index === 1) return <>
      <p>If an account with this email exists, we have sent a password reset link. Please check your inbox.</p>
      <StateIcon name="sent" />
      <Note>For security reasons, we do not confirm whether an account exists with this email address.</Note>
      <div className={styles.bottom}><Link className={styles.secondary} href="/admin">Back to Sign In</Link></div>
    </>;
    if (index === 2) return <>
      <p>Create a new secure password for your account.</p>
      <StateIcon name="lock" />
      <form onSubmit={resetPassword} className={`${styles.form} ${styles.passwordForm}`}>
        <label htmlFor="new-password">New Password</label>
        <div className={styles.passwordInput}><input id="new-password" type={visible ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /><button type="button" aria-label={visible ? "Hide passwords" : "Show passwords"} aria-pressed={visible} onClick={() => setVisible(!visible)}><Symbol name="eye" /></button></div>
        <label htmlFor="confirm-password">Confirm New Password</label>
        <div className={styles.passwordInput}><input id="confirm-password" type={visible ? "text" : "password"} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength={8} required aria-describedby="password-rules" /><button type="button" aria-label={visible ? "Hide passwords" : "Show passwords"} aria-pressed={visible} onClick={() => setVisible(!visible)}><Symbol name="eye" /></button></div>
        <ul id="password-rules" className={styles.rules}>{rules.map((rule) => <li key={rule.label} data-valid={rule.valid}><span aria-hidden="true">{rule.valid ? "✓" : "○"}</span>{rule.label}</li>)}</ul>
        <button type="submit" className={styles.primary}>Reset Password</button>
      </form>
    </>;
    if (index === 3) return <>
      <p>Your password has been successfully reset.</p>
      <StateIcon name="check" tone="green" />
      <Note warm>You can now sign in to your seller account with your new password.</Note>
      <div className={styles.bottom}>{signIn}</div>
    </>;
    return <>
      <p>This link is invalid or has expired.</p>
      <StateIcon name="clock" tone="red" />
      <Note><p>Reset links are single-use and expire after 1 hour for security.</p><p>If you requested multiple links, only the latest one is valid.</p></Note>
      <div className={styles.bottom}><button type="button" className={styles.primary} onClick={() => { setActive(0); setFeedback(""); }}>Request New Link</button>{backLink}</div>
    </>;
  }

  function verificationContent(index: number) {
    if (index === 0) return <>
      <p>We have sent a verification link to your business email.</p>
      <StateIcon name="mail" />
      <Note warm>Please check your inbox and click the link to verify your email.</Note>
      <div className={styles.bottom}><button type="button" className={styles.secondary} onClick={() => openDialog("email")}>Open Email App</button><button type="button" className={styles.textLink} disabled={cooldown > 0} onClick={() => requestLink()}>Resend Verification Link</button>{backLink}</div>
    </>;
    if (index === 1) return <>
      <p>This verification link has expired.</p>
      <StateIcon name="clock" tone="red" />
      <Note><p>Verification links are valid for 24 hours.</p><p>If you requested multiple links, only the latest one is valid.</p></Note>
      <div className={styles.bottom}><button className={styles.primary} type="button" disabled={cooldown > 0} onClick={() => requestLink()}>Resend Verification Link</button>{backLink}</div>
    </>;
    if (index === 2) return <>
      <p>We will send a new verification link to your business email.</p>
      <StateIcon name="mail" />
      <Note>For security reasons, we do not confirm whether an account exists with this email address.</Note>
      <div className={styles.bottom}><button type="button" className={styles.primary} disabled={cooldown > 0} onClick={() => requestLink()}>{cooldown > 0 ? `Resend in ${cooldown} seconds` : "Resend Verification Link"}</button><p className={styles.hint}>You can request a new link in 60 seconds. To prevent abuse, resend requests are rate-limited.</p>{backLink}</div>
    </>;
    return <>
      <p>Your email has been successfully verified.</p>
      <StateIcon name="check" tone="green" />
      <Note warm>Your seller account is now active. You can sign in and start listing your products.</Note>
      <div className={styles.bottom}>{signIn}</div>
    </>;
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <button type="button" className={styles.menuButton} aria-label="Seller account menu" aria-expanded={menuOpen} aria-controls="account-menu" onClick={() => setMenuOpen(!menuOpen)}><Symbol name="menu" /></button>
          <Link href="/admin" className={styles.logo}>SIDRA<span>SELLER CENTER</span></Link>
          <div className={styles.headerActions}><span className={styles.language}><Symbol name="globe" />English</span><button type="button" className={styles.help} onClick={() => openDialog("help")}><Symbol name="help" /><span>Help</span></button><Link href="/admin" className={styles.backButton}><Symbol name="user" /><span>Back to Sign In</span></Link></div>
        </header>
        {menuOpen && <nav id="account-menu" className={styles.menu} aria-label="Seller account"><Link href="/admin" onClick={() => setMenuOpen(false)}>Sign In</Link><Link href="/admin/account-recovery" onClick={() => setMenuOpen(false)}>Account Recovery</Link><Link href="/admin/email-verification" onClick={() => setMenuOpen(false)}>Email Verification</Link><Link href="/admin/register" onClick={() => setMenuOpen(false)}>Create Seller Account</Link><Link href="/admin/onboarding/business-information" onClick={() => setMenuOpen(false)}>Business Information</Link><Link href="/admin/onboarding/identity-verification" onClick={() => setMenuOpen(false)}>Identity Verification</Link><Link href="/admin/onboarding/payout-account" onClick={() => setMenuOpen(false)}>Payout Account</Link><Link href="/admin/onboarding/jewellery-documents" onClick={() => setMenuOpen(false)}>Jewellery Documents</Link><Link href="/admin/onboarding/shipping-returns" onClick={() => setMenuOpen(false)}>Shipping &amp; Returns</Link><Link href="/admin/onboarding/store-setup" onClick={() => setMenuOpen(false)}>Store Setup</Link><Link href="/admin/onboarding/review-submit" onClick={() => setMenuOpen(false)}>Review &amp; Submit</Link><Link href="/admin/onboarding/application-status" onClick={() => setMenuOpen(false)}>Application Status</Link><Link href="/admin/dashboard" onClick={() => setMenuOpen(false)}>Overview</Link></nav>}
        <section className={styles.banner}>
          <div className={styles.bannerArt}><Image src={rings} alt="Diamond ring on natural stone" fill preload unoptimized sizes="(max-width: 767px) 50vw, 480px" /></div>
          <div className={styles.bannerCopy}><h1>{verification ? "Email Verification" : "Account Recovery"}</h1><p>{verification ? "Verify your business email to activate your seller account." : "Reset your password and regain access to your seller account."}</p></div>
          <p className={styles.signature}>{verification ? <>One More Step<br />To Start<br />Your Jewellery<br />Business</> : <>Secure<br />Your Account<br />Continue<br />Your Success</>}</p>
        </section>
        {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
        <section className={`${styles.steps} ${verification ? styles.fourSteps : ""}`} aria-label={verification ? "Email verification states" : "Account recovery states"}>
          {steps.map((title, index) => <article key={title} className={styles.step} data-active={index === active} aria-labelledby={`step-${index}`}>
            <h2 id={`step-${index}`}><span>{index + 1}</span>{title}</h2>
            {verification ? verificationContent(index) : recoveryContent(index)}
          </article>)}
        </section>
        <nav className={styles.stepControls} aria-label="Preview stages">
          <button type="button" disabled={active === 0} onClick={() => setActive(active - 1)} aria-label="Previous stage">←</button>
          <div>{steps.map((title, index) => <button type="button" key={title} aria-label={`Show ${title}`} aria-current={index === active ? "step" : undefined} onClick={() => { setActive(index); setFeedback(""); }}><span /></button>)}</div>
          <button type="button" disabled={active === steps.length - 1} onClick={() => setActive(active + 1)} aria-label="Next stage">→</button>
        </nav>
      </div>
      {verification && <footer className={styles.security}>
        <div className={styles.securityIntro}><h2>Security &amp;<br />Privacy</h2><p>Your security is our priority. We follow industry best practices to keep your account safe.</p></div>
        {security.map((item) => <div className={styles.securityItem} key={item.title}><span><Symbol name={item.icon} /></span><div><h3>{item.title}</h3><p>{item.text}</p></div></div>)}
        <div className={styles.securityItem}><span><Symbol name="help" /></span><div><h3>Need Help?</h3><p>If you&apos;re experiencing issues, contact our support team.</p><button type="button" className={styles.secondary} onClick={() => openDialog("help")}>Contact Support</button></div></div>
      </footer>}
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="access-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <h2 id="access-dialog-title">{dialogKind === "email" ? "Open your email" : "Seller Support"}</h2>
        {dialogKind === "email" ? <><p>Choose your email provider to check your inbox.</p><a href="https://mail.google.com/" target="_blank" rel="noopener noreferrer">Gmail ↗</a><a href="https://outlook.live.com/mail/" target="_blank" rel="noopener noreferrer">Outlook ↗</a></> : <p>Seller support will be available when account services are connected.</p>}
        <button type="button" className={styles.primary} onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </main>
  );
}