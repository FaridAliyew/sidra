"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowRightIcon, BagIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon,
  CreditCardIcon, GlobeIcon, GridIcon, HelpCircleIcon, HomeIcon, MenuIcon,
  ReturnBoxIcon, SearchIcon, ShieldCheckIcon, TruckIcon,
} from "@/components/Icons";
import rings from "@/app/images/brands/hero.png";
import { SettingsNavigation } from "./SettingsNavigation";
import styles from "./IdentityVerification.module.css";
import { useSellerProfile } from "./SellerSessionBoundary";
import { SellerApiAvailabilityNotice } from "./SellerApiAvailabilityNotice";

export const onboardingStages = [
  { title: "Business Information", href: "/admin/onboarding/business-information" },
  { title: "Identity Verification", href: "/admin/onboarding/identity-verification" },
  { title: "Payout Account", href: "/admin/onboarding/payout-account" },
  { title: "Jewellery Documents", href: "/admin/onboarding/jewellery-documents" },
  { title: "Shipping & Returns", href: "/admin/onboarding/shipping-returns" },
  { title: "Store Setup", href: "/admin/onboarding/store-setup" },
  { title: "Review & Submit", href: "/admin/onboarding/review-submit" },
];

function NavigationIcon({ kind }: { kind: "messages" | "chart" | "settings" | "bell" | "marketing" }) {
  const paths = {
    messages: <path d="M3 3h18v14H9l-6 5V3Z" />,
    chart: <path d="M3 21h18M5 18v-5h3v5m4 0V7h3v11m4 0V3h3v15" />,
    settings: <><path d="m9 3 1-2h4l1 2 3 1 2 1 2 4-1 2v3l1 2-2 4-3 1-2 1h-4l-1-2-3-1-2-1-2-4 1-2V9L2 7l2-4 3 1 2-1Z" /><circle cx="12" cy="12" r="4" /></>,
    bell: <path d="M4 17h16l-2-3V8a6 6 0 0 0-12 0v6l-2 3Zm5 3a3 3 0 0 0 6 0" />,
    marketing: <path d="M3 9h5l13-6v18L8 15H3V9Zm5 6 2 7H6l-2-7m4-6v6" />,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

const navigation = [
  { title: "Overview", icon: <HomeIcon />, href: "/admin/dashboard" },
  { title: "Products", icon: <BagIcon />, href: "/admin/products" },
  { title: "Collections", icon: <GridIcon /> },
  { title: "Inventory", icon: <BagIcon />, href: "/admin/inventory" },
  { title: "Orders", icon: <BagIcon />, href: "/admin/orders" },
  { title: "Returns", icon: <ReturnBoxIcon />, href: "/admin/returns" },
  { title: "Messages", icon: <NavigationIcon kind="messages" /> },
  { title: "Marketing", icon: <NavigationIcon kind="marketing" /> },
  { title: "Analytics", icon: <NavigationIcon kind="chart" /> },
  { title: "Finance", icon: <CreditCardIcon />, href: "/admin/finance" },
  { title: "Storefront", icon: <TruckIcon />, href: "/" },
  { title: "Account Health", icon: <ShieldCheckIcon /> },
  { title: "Support", icon: <HelpCircleIcon />, href: "/admin/support" },
  { title: "Settings", icon: <NavigationIcon kind="settings" />, href: "/admin/settings" },
];

const reviewNavigation = [
  { title: "Home", icon: <HomeIcon />, href: "/admin" },
  { title: "Products", icon: <BagIcon />, href: "/admin/products" },
  { title: "Inventory", icon: <BagIcon />, href: "/admin/inventory" },
  { title: "Orders", icon: <BagIcon />, href: "/admin/orders" },
  { title: "Returns", icon: <ReturnBoxIcon />, href: "/admin/returns" },
  { title: "Payouts", icon: <CreditCardIcon />, href: "/admin/finance" },
  { title: "Store Setup", icon: <GridIcon />, href: "/admin/onboarding/store-setup" },
  { title: "Shipping", icon: <TruckIcon />, href: "/admin/onboarding/shipping-returns" },
  { title: "Support", icon: <HelpCircleIcon />, href: "/admin/support" },
  { title: "Settings", icon: <NavigationIcon kind="settings" />, href: "/admin/settings" },
];

const shortStages = ["Business", "Identity", "Payout", "Documents", "Shipping", "Store", "Review"];
const searchablePages = [{ title: "System States & Recovery", href: "/admin/settings/system-states" }, { title: "Support & Official Notices", href: "/admin/support" }, { title: "Seller Agreement & Fees", href: "/admin/settings/agreement" }, { title: "Settings & Security", href: "/admin/settings" }, { title: "Store / Brand Profile", href: "/admin/store-profile" }, { title: "Finance & Payouts", href: "/admin/finance" }, { title: "Returns & Refunds", href: "/admin/returns" }, { title: "Orders", href: "/admin/orders" }, { title: "Overview", href: "/admin/dashboard" }, { title: "Products", href: "/admin/products" }, { title: "Add Product", href: "/admin/products/new" }, { title: "Jewellery Details", href: "/admin/products/new/jewellery-details" }, { title: "Product Compliance & Safety", href: "/admin/products/new/compliance-safety" }, { title: "Product Media", href: "/admin/products/new/media" }, { title: "Variants & Inventory", href: "/admin/products/new/variants-inventory" }, { title: "Pricing & Discount", href: "/admin/products/new/pricing-discount" }, { title: "Product Review & Submit", href: "/admin/products/new/review-submit" }, { title: "Inventory Management", href: "/admin/inventory" }, ...onboardingStages, { title: "Seller Application Status", href: "/admin/onboarding/application-status" }];

export function ApplicationProgress({ current, completed }: { current: number; completed: number[] }) {
  return <section>
    <h3>Application Progress</h3>
    <p className={styles.progressText}>{current} / 7 stages</p>
    <div className={styles.progressSegments} aria-label={`Current stage: ${current} of 7`}>{onboardingStages.map((stage, index) => <span key={stage.title} data-current={index < current} />)}</div>
    <ol className={styles.progressList}>{onboardingStages.map((stage, index) => <li key={stage.title} data-current={index + 1 === current}><span>{completed.includes(index + 1) ? <CheckIcon /> : index + 1}</span>{stage.href ? <Link href={stage.href} aria-current={index + 1 === current ? "step" : undefined}>{stage.title}</Link> : <span>{stage.title}</span>}</li>)}</ol>
  </section>;
}

export function SellerOnboardingFrame({ current, completed, children, review = false, headerContent, dashboard = false, messageCount = 0, onNavigate, footerContent, activeSection = "Overview", promotionTitle, promotionDescription, sidebarExtra, settingsSubnav }: { current: number; completed: number[]; businessName: string; children: ReactNode; review?: boolean; headerContent?: ReactNode; dashboard?: boolean; messageCount?: number; onNavigate?: (section: string) => void; footerContent?: ReactNode; activeSection?: string; promotionTitle?: ReactNode; promotionDescription?: string; sidebarExtra?: ReactNode; settingsSubnav?: ReactNode }) {
  const router = useRouter();
  const sellerProfile = useSellerProfile();
  const displayName = sellerProfile?.brandName || sellerProfile?.fullName || "Your Business";
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  function openInfo(title: string, text: string) {
    setInfo({ title, text });
    dialog.current?.showModal();
  }
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const response = await fetch("/api/seller/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      router.replace("/admin");
      router.refresh();
    } catch { openInfo("Sign out", "Could not sign out. Please try again."); setSigningOut(false); }
  }
  const settingsMenu = settingsSubnav ?? (dashboard && activeSection === "Settings" ? <SettingsNavigation current="security" onInfo={openInfo} /> : null);
  return <div className={styles.page} data-review={review} data-application={Boolean(headerContent)} data-dashboard={dashboard}>
    <aside className={styles.sidebar} data-open={menuOpen} id="onboarding-navigation">
      <Link href="/" className={styles.logo}>SIDRA<span>{review ? "SELLER CENTER" : "JEWELLERY LIVES FURTHER"}</span></Link>
      {!review && <h2>Seller Center</h2>}
      <nav aria-label="Seller Center">{(review ? reviewNavigation.map((item) => item.title === "Store Setup" && activeSection === "Store / Brand Profile" ? { ...item, title: "Store / Brand Profile", href: "/admin/store-profile" } : item) : dashboard && activeSection === "Overview" ? navigation.filter((item) => item.title !== "Collections") : navigation).map((item) => item.href ? <Link key={item.title} href={dashboard && item.title === "Home" ? "/admin/dashboard" : dashboard && item.title === "Store Setup" ? "/admin/store-profile" : item.href} data-active={(review && !dashboard && item.title === "Store Setup") || (dashboard && item.title === activeSection)} aria-current={dashboard && item.title === activeSection ? "page" : undefined} onClick={() => setMenuOpen(false)}>{item.icon}{item.title}</Link> : <button type="button" disabled={!dashboard} title={dashboard ? item.title : "This section is not available yet"} key={item.title} onClick={() => { onNavigate?.(item.title); setMenuOpen(false); }}>{item.icon}{item.title}{dashboard && item.title === "Messages" && messageCount > 0 && <span className={styles.dashboardMessageCount}>{messageCount}</span>}</button>)}</nav>
      {settingsMenu && <div className={styles.settingsSubnav} onClick={(event) => { if ((event.target as HTMLElement).closest("a")) setMenuOpen(false); }}>{settingsMenu}</div>}
      {sidebarExtra && <div className={styles.sidebarExtra}>{sidebarExtra}</div>}
      <div className={styles.promotion}><Image src={rings} alt="Gold diamond ring on natural stone" fill unoptimized sizes="190px" /><div><h3>{promotionTitle ?? (review && dashboard ? <>Premium Tools for<br />Jewellery Sellers</> : review ? <>Build a<br />Trusted Brand</> : <>Brighter<br />Together</>)}</h3><p>{promotionDescription ?? (review && dashboard ? "List with confidence. Reach global buyers." : review ? "Reach jewellery lovers across Türkiye and beyond." : "A more sustainable jewellery future.")}</p><Link href="/">{review ? "Explore Sidra" : "Our Impact"}<ArrowRightIcon /></Link></div></div>
      <Link href="/" className={`${styles.logo} ${styles.bottomLogo}`}>SIDRA<span>JEWELLERY LIVES FURTHER</span></Link>
    </aside>
    {menuOpen && <button className={styles.menuBackdrop} type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className={styles.workspace}>
      <header className={styles.header}>
        <button type="button" className={styles.menuButton} aria-label="Seller Center menu" aria-expanded={menuOpen} aria-controls="onboarding-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <CloseIcon /> : <MenuIcon />}</button>
        <Link href="/" className={styles.mobileLogo}>SIDRA{review && <span className={styles.reviewMobileTagline}>SELLER CENTER</span>}</Link>
        <div className={styles.search}><SearchIcon /><input aria-label="Search Seller Center pages" placeholder="Search products, orders, customers, or help..." value={query} onChange={(event) => setQuery(event.target.value)} />{query && <div className={styles.searchResults}>{searchablePages.filter((stage) => stage.href && stage.title.toLowerCase().includes(query.toLowerCase())).map((stage) => <Link key={stage.title} href={stage.href!} onClick={() => setQuery("")}>{stage.title}<ChevronRightIcon /></Link>)}{!searchablePages.some((stage) => stage.href && stage.title.toLowerCase().includes(query.toLowerCase())) && <p>No matching pages.</p>}</div>}</div>
        <div className={styles.headerActions}>{review && <label className={styles.reviewLanguage}><GlobeIcon /><select aria-label="Seller Center language" defaultValue="en"><option value="en">English</option></select></label>}<button type="button" className={styles.helpButton} onClick={() => dashboard ? router.push("/admin/support") : openInfo("Seller Onboarding Help", "Complete each stage using accurate business, identity and bank details. You can save a draft and return to a previous stage using the progress links.")}><HelpCircleIcon /><span>Help</span></button><button type="button" className={styles.bell} aria-label="Notifications" onClick={() => dashboard ? router.push("/admin/support?section=notices") : openInfo("Notifications", "There are no new notifications.")}><NavigationIcon kind="bell" /></button><div className={styles.account}><button type="button" aria-label="Seller account" aria-expanded={accountOpen} aria-controls="onboarding-account-menu" onClick={() => setAccountOpen(!accountOpen)}><span className={styles.avatar}>{displayName.slice(0, 2).toUpperCase()}</span><span>{displayName}<small>Seller account</small></span><ChevronDownIcon /></button>{accountOpen && <nav id="onboarding-account-menu" aria-label="Seller account"><Link href="/admin/dashboard">Overview</Link><Link href="/admin/onboarding/business-information">Business Information</Link><Link href="/admin/onboarding/application-status">Application Status</Link><button type="button" onClick={signOut} disabled={signingOut}>{signingOut ? "Signing out..." : "Sign Out"}</button></nav>}</div><Link href="/" className={styles.viewStore}>View Store<ArrowRightIcon /></Link></div>
      </header>
      <main className={styles.main}>
        {headerContent ?? <>
        <div className={styles.banner}><Image src={rings} alt="" fill preload unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><div className={styles.bannerCopy}><div className={styles.breadcrumb}><Link href={review ? "/admin/onboarding/store-setup" : "/admin/onboarding/business-information"}>{review ? "Store Setup" : "\u2190 Seller Center"}</Link><ChevronRightIcon /><span>Seller Onboarding</span>{review && <><ChevronRightIcon /><span>Review &amp; Submit</span></>}</div><h1>{review ? "Review & Submit" : "Seller Onboarding"}</h1><p>{review ? "Please review your information before submitting your seller application." : <>Complete your seller profile to start selling on Sidra.<br />Provide accurate information to build trust with our customers.</>}</p></div><p className={styles.signature}>More<br />Beautiful<br />Stories<br />Together</p></div>
        <nav className={styles.stages} aria-label="Seller onboarding progress"><ol>{onboardingStages.map((stage, index) => <li key={stage.title} data-current={index + 1 === current} data-complete={completed.includes(index + 1)}><span>{!review && completed.includes(index + 1) ? <CheckIcon /> : index + 1}</span>{stage.href ? <Link href={stage.href} aria-current={index + 1 === current ? "step" : undefined}><span className={styles.fullStageTitle}>{stage.title}</span>{review && <span className={styles.shortStageTitle}>{shortStages[index]}</span>}</Link> : <p>{stage.title}</p>}</li>)}</ol></nav>
        </>}
        <SellerApiAvailabilityNotice />
        {children}
      </main>
    </div>
    {footerContent && <div className={styles.fullWidthFooter}>{footerContent}</div>}
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="onboarding-info-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><h2 id="onboarding-info-title">{info.title}</h2><p>{info.text}</p><button type="button" className={styles.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </div>;
}
