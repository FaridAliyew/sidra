"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  ArrowRightIcon, BagIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon,
  CreditCardIcon, DiamondIcon, GlobeIcon, HomeIcon, MenuIcon, ReturnBoxIcon,
  SearchIcon, ShieldCheckIcon, TruckIcon, UserIcon,
} from "@/components/Icons";
import rings from "@/app/images/brands/hero.png";
import { PhoneCountrySelect } from "./PhoneCountrySelect";
import { useSellerProfile } from "./SellerSessionBoundary";
import { activities, DRAFT_KEY, PREFILL_KEY, hasDuplicateBranchIds, parseBusinessDraft, phoneCountries, type Branch, type BusinessData } from "./business-information-model";
import styles from "./BusinessInformation.module.css";
import { SellerApiAvailabilityNotice } from "./SellerApiAvailabilityNotice";
import { useAdminApiResource } from "./admin-api-data";
import { workspaceRequest, WorkspaceClientError } from "@/lib/seller-workspace/client";
import { saveBusinessContactProfile } from "@/lib/seller-workspace/legacy-brand-contact";

type LegalData = {
  legalName?: string; tradeName?: string; registeredAddress?: string; representativeName?: string;
  mersis?: string; kepAddress?: string;
  voen?: string; representativeFin?: string; jurisdiction?: string; organizationType?: string;
  countryCode?: string; vkn?: string; verifiedEmail?: string; verifiedPhone?: string;
  localRegistrationId?: string; localTaxId?: string;
};

function DetailIcon({ name }: { name: "store" | "tag" | "mail" | "pin" | "settings" | "bell" | "edit" }) {
  const paths = {
    store: <><path d="M4 10v11h16V10M3 7l2-4h14l2 4v3a3 3 0 0 1-4 0 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-4 0V7Zm0 0h18M9 21v-7h6v7" /></>,
    tag: <><path d="M3 3h8l10 10-8 8L3 11V3Z" /><circle cx="7" cy="7" r="1" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    pin: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>,
    settings: <><path d="m9 3 1-2h4l1 2 3 1 2 1 2 4-1 2v3l1 2-2 4-3 1-2 1h-4l-1-2-3-1-2-1-2-4 1-2V9L2 7l2-4 3 1 2-1Z" /><circle cx="12" cy="12" r="4" /></>,
    bell: <><path d="M4 17h16l-2-3V8a6 6 0 0 0-12 0v6l-2 3Zm5 3a3 3 0 0 0 6 0" /></>,
    edit: <><path d="m14 4 6 6M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14v6ZM3 7v15h15" /></>,
  };
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const routes = [
  { title: "Home", href: "/admin", icon: <HomeIcon /> },
  { title: "Products", icon: <BagIcon /> },
  { title: "Inventory", icon: <BagIcon /> },
  { title: "Orders", icon: <BagIcon /> },
  { title: "Returns", icon: <ReturnBoxIcon /> },
  { title: "Payouts", icon: <CreditCardIcon /> },
  { title: "Store Setup", href: "/admin/onboarding/business-information", icon: <DetailIcon name="store" /> },
  { title: "Shipping", icon: <TruckIcon /> },
  { title: "Settings", icon: <DetailIcon name="settings" /> },
];

const stages = ["Business Information", "Identity Verification", "Payout Account", "Shipping & Returns", "Review & Submit"];

function subscribeDraft(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidra-business-draft", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sidra-business-draft", callback);
  };
}

function getDraftSnapshot() {
  try {
    return window.localStorage.getItem(DRAFT_KEY) || window.sessionStorage.getItem(PREFILL_KEY) || "";
  } catch {
    return "";
  }
}

function Field({ id, title, optional, icon, value, onChange, type = "text", placeholder, pattern, hint, required = true, trailing, className = "" }: {
  id: string; title: string; optional?: boolean; icon: ReactNode; value: string;
  onChange: (value: string) => void; type?: string; placeholder?: string;
  pattern?: string; hint?: string; required?: boolean; trailing?: ReactNode; className?: string;
}) {
  return <div className={`${styles.field} ${className}`}>
    <label htmlFor={id}>{title} {optional ? <span>(Optional)</span> : required && <b>*</b>}</label>
    <div className={styles.inputWrap}>{icon}<input id={id} name={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} pattern={pattern} title={hint} required={required && !optional} />{trailing}</div>
  </div>;
}

export function BusinessInformation() {
  const router = useRouter();
  const legalResource = useAdminApiResource<LegalData>("legal");
  const submissionLock = useRef(false);
  const sellerProfile = useSellerProfile();
  const accountName = sellerProfile?.brandName || sellerProfile?.fullName || "Your Business";
  const rawDraft = useSyncExternalStore(subscribeDraft, getDraftSnapshot, () => "");
  const savedData = useMemo(() => parseBusinessDraft(rawDraft), [rawDraft]);
  const [edits, setEdits] = useState<BusinessData | null>(null);
  const data = edits ?? (rawDraft ? savedData : {
    ...savedData,
    ...(typeof legalResource.data?.legalName === "string" ? { legalName: legalResource.data.legalName } : {}),
    ...(typeof legalResource.data?.tradeName === "string" ? { tradeName: legalResource.data.tradeName } : {}),
    ...(typeof legalResource.data?.mersis === "string" ? { mersis: legalResource.data.mersis } : {}),
    ...(typeof legalResource.data?.registeredAddress === "string" ? { address: legalResource.data.registeredAddress } : {}),
    ...(typeof legalResource.data?.representativeName === "string" ? { representative: legalResource.data.representativeName } : {}),
    ...(typeof legalResource.data?.kepAddress === "string" ? { kep: legalResource.data.kepAddress } : {}),
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [message, setStatus] = useState("");
  const status = message || legalResource.error;
  const [signingOut, setSigningOut] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState("main");
  const [stageOffset, setStageOffset] = useState(0);
  const currentActivity = activities.find((item) => item.id === data.activity)!;
  const country = phoneCountries.find((item) => item.code === data.country)!;
  const branch = data.branches.find((item) => item.key === selectedBranch) ?? data.branches[0];

  function update<K extends keyof BusinessData>(key: K, value: BusinessData[K]) {
    setEdits({ ...data, [key]: value });
    setStatus("");
  }

  function updateBranch(key: string, field: keyof Branch, value: string) {
    update("branches", data.branches.map((item) => item.key === key ? { ...item, [field]: value } : item));
  }

  function saveDraft() {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
      window.dispatchEvent(new Event("sidra-business-draft"));
      setStatus("Draft saved in this browser.");
      return true;
    } catch {
      setStatus("The draft could not be saved. Please allow browser storage and try again.");
      return false;
    }
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const response = await fetch("/api/seller/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      router.replace("/admin");
      router.refresh();
    } catch { setStatus("Could not sign out. Please try again."); setSigningOut(false); }
  }

  async function continueToVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    if (hasDuplicateBranchIds(data.branches)) {
      setStatus("Please use a different Branch ID for each location.");
      return;
    }
    if (!saveDraft()) return;
    if (!data.tradeName.trim()) {
      setStatus("Your local draft is saved. Store / Trade Name is required by the legal service before continuing.");
      return;
    }
    if (![data.legalName, data.address, data.representative].every((value) => value.trim())) {
      setStatus("Your local draft is saved. Complete the legal business name, registered address and authorized representative before continuing.");
      return;
    }
    if (!legalResource.data && legalResource.status !== 404) {
      setStatus("Your local draft is saved. " + (legalResource.error || "Existing legal details must finish loading before saving."));
      return;
    }
    const actorId = sellerProfile?.id;
    if (!actorId) { setStatus("Your local draft is saved. Verify the current seller account before saving."); return; }
    submissionLock.current = true;
    let saveAccepted = false;
    let contactsConfirmed = false;
    try {
      await saveBusinessContactProfile(actorId, { tradeName: data.tradeName, email: data.email, phone: country.label + data.phone.replace(/\s/g, "") });
      contactsConfirmed = true;
      let current: LegalData = {};
      try { current = await workspaceRequest<LegalData>("legal", {}, undefined, undefined, actorId); }
      catch (error) { if (!(error instanceof WorkspaceClientError) || error.status !== 404) throw error; }
      const contextKeys = ["voen", "representativeFin", "jurisdiction", "organizationType", "countryCode", "vkn", "verifiedEmail", "verifiedPhone", "localRegistrationId", "localTaxId"] as const;
      const context = Object.fromEntries(contextKeys.filter((key) => typeof current[key] === "string").map((key) => [key, current[key]]));
      const fields = {
        legalName: data.legalName.trim(), tradeName: data.tradeName.trim(), registeredAddress: data.address.trim(),
        representativeName: data.representative.trim(), mersis: data.mersis.trim(), kepAddress: data.kep.trim(),
      };
      await workspaceRequest("saveLegal", {}, { ...context, ...fields }, undefined, actorId);
      saveAccepted = true;
      const confirmed = await workspaceRequest<LegalData>("legal", {}, undefined, undefined, actorId);
      if ((Object.keys(fields) as (keyof typeof fields)[]).some((key) => confirmed[key] !== fields[key])) throw new Error("Reload the legal details before trying again.");
      router.push("/admin/onboarding/identity-verification");
    } catch (error) {
      const detail = error instanceof Error ? error.message : "The legal service result could not be confirmed.";
      setStatus((contactsConfirmed ? "Business contacts were confirmed by the profile service. " : "") + (saveAccepted ? "The legal save was accepted, but persistence could not be confirmed. " : "Your local draft is saved. ") + detail);
    } finally {
      submissionLock.current = false;
    }
  }

  const businessFields = <>
    <Field id="legal-name" title="Legal Business Name" icon={<DetailIcon name="store" />} value={data.legalName} onChange={(value) => update("legalName", value)} placeholder="e.g. Lumea Kuyumculuk Ticaret Limited Şirketi" pattern={String.raw`.*\S.*`} />
    <Field id="trade-name" title="Store / Trade Name" optional icon={<DetailIcon name="store" />} value={data.tradeName} onChange={(value) => update("tradeName", value)} placeholder="e.g. Lumea Jewellery" className={styles.extraField} />
    <Field id="mersis" title="MERSİS Number" icon={<DetailIcon name="tag" />} value={data.mersis} onChange={(value) => update("mersis", value)} placeholder="e.g. 1234567890123456" pattern="[0-9]{16}" hint="Enter the 16-digit MERSİS number." />
    <Field id="business-email" title="Business Email" icon={<DetailIcon name="mail" />} type="email" value={data.email} onChange={(value) => update("email", value)} placeholder="you@yourcompany.com" trailing={<span className={styles.pending}>Not verified</span>} className={styles.extraField} />
    <Field id="business-address" title="Registered Business Address" icon={<DetailIcon name="pin" />} value={data.address} onChange={(value) => update("address", value)} placeholder="e.g. Atatürk Cad. No:12, Beşiktaş / İstanbul" pattern={String.raw`.*\S.*`} />
    <div className={`${styles.field} ${styles.extraField}`}><label htmlFor="business-phone">Phone Number <b>*</b></label><div className={styles.phoneRow}><PhoneCountrySelect countries={phoneCountries} value={data.country} onChange={(value) => update("country", value)} /><div className={styles.phoneInput}><input id="business-phone" name="phone" type="tel" autoComplete="tel-national" placeholder={country.placeholder} value={data.phone} onChange={(event) => update("phone", event.target.value)} pattern={`(?:[0-9]\\s*){${country.length}}`} title={`Enter ${country.length} digits without the country code.`} required /><span className={styles.pending}>Not verified</span></div></div></div>
    <Field id="kep" title="KEP Address" icon={<DetailIcon name="mail" />} type="email" value={data.kep} onChange={(value) => update("kep", value)} placeholder="e.g. lumeakuyumculuk@hs01.kep.tr" />
    <Field id="representative" title="Authorized Representative" icon={<UserIcon />} value={data.representative} onChange={(value) => update("representative", value)} placeholder="e.g. Ahmet Yılmaz" pattern={String.raw`.*\S.*`} className={styles.extraField} />
  </>;

  return <div className={styles.page}>
    <header className={styles.header}>
      <button type="button" className={styles.menuToggle} aria-label="Seller menu" aria-expanded={menuOpen} aria-controls="business-sidebar" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <CloseIcon /> : <MenuIcon />}</button>
      <Link href="/admin" className={styles.logo}>SIDRA<span>SELLER CENTER</span></Link>
      <div className={styles.search}><SearchIcon /><input aria-label="Search seller pages" placeholder="Search products, orders, SKUs..." value={search} onChange={(event) => setSearch(event.target.value)} />{search && <div className={styles.searchResults}>{routes.filter((item) => item.href && item.title.toLowerCase().includes(search.toLowerCase())).map((item) => <Link key={item.title} href={item.href!} onClick={() => setSearch("")}>{item.title}<ChevronRightIcon /></Link>)}{!routes.some((item) => item.href && item.title.toLowerCase().includes(search.toLowerCase())) && <p>No matching pages.</p>}</div>}</div>
      <div className={styles.headerActions}><span className={styles.language}><GlobeIcon />English<ChevronDownIcon /></span><button type="button" className={styles.notifications} aria-label="Notifications" onClick={() => setStatus("You have no notifications.")}><DetailIcon name="bell" /></button><div className={styles.account}><button type="button" aria-label="Seller account" aria-expanded={accountOpen} aria-controls="business-account-menu" onClick={() => setAccountOpen(!accountOpen)}><span className={styles.avatar}>{accountName.charAt(0).toUpperCase()}</span><span className={styles.accountName}>{accountName}</span><ChevronDownIcon /></button>{accountOpen && <nav id="business-account-menu" aria-label="Seller account"><Link href="/admin/store-profile">Seller account profile</Link><button type="button" disabled={signingOut} onClick={signOut}>{signingOut ? "Signing out..." : "Sign Out"}</button></nav>}</div></div>
    </header>
    {menuOpen && <button className={styles.backdrop} type="button" aria-label="Close seller menu" onClick={() => setMenuOpen(false)} />}
    <aside id="business-sidebar" className={styles.sidebar} data-open={menuOpen}>
      <nav aria-label="Seller navigation">{routes.map((item) => item.href ? <Link href={item.href} key={item.title} className={item.title === "Store Setup" ? styles.activeNav : ""} aria-current={item.title === "Store Setup" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{item.icon}{item.title}</Link> : <button type="button" disabled key={item.title} title="This section is not available yet">{item.icon}{item.title}</button>)}</nav>
      <div className={styles.promotion}><Image src={rings} alt="Diamond ring on natural stone" fill unoptimized sizes="200px" /><div><h2>Grow<br />Your Business</h2><p>Premium tools for jewellery sellers on SIDRA.</p></div><Link href="/admin/register" aria-label="Seller account details"><ArrowRightIcon /></Link></div>
    </aside>
    <main className={styles.main}>
      <SellerApiAvailabilityNotice />
      <p role="note">Legal fields use the seller service. KTBS, branches and unsupported fields remain local drafts. The seven seller account fields can be loaded and saved under <Link href="/admin/store-profile">Seller account profile</Link>. MERSİS, KTBS and FIN have different meanings and are not mapped to each other.</p>
      <div className={styles.breadcrumb}><Link href="/admin/register">← Seller Onboarding</Link><ChevronRightIcon /><span>Business Information</span></div>
      <section className={styles.hero}>
        <div className={styles.heroArt}><Image src={rings} alt="" fill preload unoptimized sizes="(max-width: 1023px) 1px, 500px" /></div>
        <h1>Business Information &amp;<br />KTBS Requirement</h1>
        <p>Tell us about your business and provide the required information.<br />This helps us verify your identity and ensure a safe marketplace for everyone.</p>
        <span className={styles.signature}>More<br />Beautiful<br />Stories<br />Together</span>
      </section>
      <nav className={styles.stageNav} aria-label="Seller onboarding stages"><ol>{stages.map((stage, index) => <li key={stage} data-mobile-visible={index >= stageOffset && index < stageOffset + 3} aria-current={index === 0 ? "step" : undefined}><span>{index + 1}</span><p>{stage}</p></li>)}</ol><button type="button" aria-label={stageOffset ? "Show first onboarding stages" : "Show remaining onboarding stages"} onClick={() => setStageOffset(stageOffset ? 0 : 2)}><ChevronRightIcon className={stageOffset ? styles.reverse : ""} /></button></nav>
      <form className={styles.form} onSubmit={continueToVerification} onInvalidCapture={(event) => {
        flushSync(() => setShowMore(true));
        const section = (event.target as HTMLElement).closest("details");
        if (section) section.open = true;
      }}>
        <details className={styles.section} open><summary><span>Business Information<small>Your legal and contact information.</small></span><ChevronDownIcon /></summary><div className={styles.businessGrid} data-expanded={showMore}>{businessFields}</div><button type="button" className={styles.showMore} aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>{showMore ? "Show less" : "Show more"}<ChevronDownIcon /></button></details>
        <details className={styles.section} open><summary><span>Branch / Store Information<small>Add your branch locations. Each branch will be assessed separately for KTBS requirement.</small></span><ChevronDownIcon /></summary><div className={styles.branches}>{data.branches.map((item, index) => <div className={styles.branch} key={item.key}><div className={styles.branchHeading}><span>{index === 0 ? "Main branch" : `Branch ${index + 1}`}</span>{data.branches.length > 1 && <button type="button" aria-label={`Remove branch ${index + 1}`} onClick={() => update("branches", data.branches.filter((existing) => existing.key !== item.key))}>Remove</button>}</div><div className={styles.branchGrid}><Field id={`branch-id-${item.key}`} title="Branch ID" icon={<span aria-hidden="true">#</span>} value={item.id} onChange={(value) => updateBranch(item.key, "id", value)} placeholder="e.g. IST-LUM-01" pattern={String.raw`.*\S.*`} /><Field id={`branch-name-${item.key}`} title="Branch Name" icon={<DetailIcon name="store" />} value={item.name} onChange={(value) => updateBranch(item.key, "name", value)} placeholder="e.g. İstanbul Mağaza" pattern={String.raw`.*\S.*`} /><Field id={`branch-address-${item.key}`} title="Branch Address" icon={<DetailIcon name="pin" />} value={item.address} onChange={(value) => updateBranch(item.key, "address", value)} placeholder="e.g. İstiklal Cad. No:45, Beyoğlu / İstanbul" pattern={String.raw`.*\S.*`} /></div></div>)}<button type="button" className={styles.addBranch} disabled={data.branches.length >= 20} onClick={() => update("branches", [...data.branches, { key: crypto.randomUUID(), id: "", name: "", address: "", ktbsNumber: "" }])}>+ Add Another Branch</button></div></details>
        <section className={`${styles.section} ${styles.commercial}`} aria-labelledby="commercial-title"><h2 id="commercial-title">Commercial Activity</h2><p className={styles.sectionIntro}>Select your main commercial activity. KTBS requirement depends on your actual activity and is assessed per branch.</p><fieldset className={styles.activities}><legend className={styles.srOnly}>Commercial activity</legend>{activities.map((item) => <label key={item.id} data-selected={data.activity === item.id}><input type="radio" name="activity" value={item.id} checked={data.activity === item.id} onChange={() => update("activity", item.id)} /><span className={styles.activityIcon}>{item.icon === "gold" ? <DiamondIcon /> : item.icon === "silver" ? <BagIcon /> : item.icon === "wholesale" ? <DetailIcon name="bell" /> : <ShieldCheckIcon />}</span><span className={styles.activityTitle}>{item.title}</span><span className={styles.requirement}>{item.requirement}</span></label>)}</fieldset><div className={styles.ktbsGrid}><div className={styles.activityNote}><span aria-hidden="true">ⓘ</span><div><h3>KTBS requirement depends on your actual commercial activity:</h3><ul><li>Retail jewellery activity involving processed gold requires a jewellery trade authorization (KTBS).</li><li>Silver-only retail does not require a KTBS.</li><li>Businesses doing only jewellery manufacturing and/or wholesale do not require a KTBS.</li><li>Authorization is business-specific and each branch is assessed separately.</li></ul></div></div><div className={styles.ktbsCard}><div className={styles.ktbsHeading}><h3>KTBS Requirement</h3><span>{currentActivity.requirement.replace("KTBS ", "")}</span></div><label htmlFor="ktbs-branch">Branch</label><select id="ktbs-branch" value={branch.key} onChange={(event) => setSelectedBranch(event.target.value)}>{data.branches.map((item, index) => <option value={item.key} key={item.key}>{item.id || `Branch ${index + 1}`}{item.name ? ` (${item.name})` : ""}</option>)}</select>{data.activity === "gold" && <><label htmlFor="ktbs-number">KTBS Number</label><input id="ktbs-number" value={branch.ktbsNumber} onChange={(event) => updateBranch(branch.key, "ktbsNumber", event.target.value)} placeholder="e.g. KTBS-34-2026-001284" /><span className={styles.verificationSource}>Verification Source: Ticaret Bakanlığı KTBS Sistemi</span></>}<div className={styles.ktbsStatus}><span>Status</span><span>{data.activity === "mixed" ? "Manual review required" : data.activity === "gold" ? "◷ Pending verification" : "Not required"}</span></div><p>If you change your commercial activity or branch information, your KTBS may need to be re-verified.</p></div></div></section>
        {status && <p className={styles.status} role="status">{status}</p>}
        <footer className={styles.formActions}><button type="button" className={styles.save} onClick={saveDraft}>Save Draft</button><button type="submit" className={styles.continue}>Continue to Verification<ArrowRightIcon /></button></footer>
      </form>
    </main>
  </div>;
}
