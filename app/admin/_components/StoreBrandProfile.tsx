"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, ChevronDownIcon, CloseIcon, FacebookIcon, InstagramIcon, LinkedInIcon, ShieldCheckIcon, YouTubeIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { CommercialActivity } from "./CommercialActivity";
import type { CommercialActivity as CommercialActivityId } from "./commercial-activity-model";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { SellerApiProfilePanel } from "./SellerApiProfilePanel";
import { DRAFT_KEY } from "./business-information-model";
import { STORE_DRAFT_KEY, validateStoreImage } from "./store-setup-model";
import { profileCategories, profileSocialIssue, socialPlatforms, STORE_PROFILE_KEY, storeProfileIssues, type StoreProfile } from "./store-brand-profile-model";
import { loadShipmentFiles, saveShipmentFiles, type ShipmentFile } from "./prepare-shipment-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import d from "./OrderDetails.module.css";
import styles from "./StoreBrandProfile.module.css";
import { useAdminApiResource } from "./admin-api-data";
import { useSellerProfile } from "./SellerSessionBoundary";
import { readLegacyBrandContact, saveBrandProfile, type LegacyBrandContact } from "@/lib/seller-workspace/legacy-brand-contact";
import { buildStoreBrandInitial, publicBuyerRows, serverBrandImage, type BrandOwnerData, type BrandLegalData, type BrandStoreData, type BrandPublicData } from "./store-brand-profile-api";

const tabs = ["Brand Information", "Public Legal Information", "Store Settings", "Policies", "Shipping & Returns", "Media", "SEO"];
const shortTabs = ["Brand Info", "Legal Info", "Settings", "Policies", "Shipping", "Media", "SEO"];
const previewTabs = ["About", "Products", "Reviews", "Shipping", "Returns", "Legal Information"];
function subscribe(callback: () => void) { const events = ["storage", "sidra-store-profile-updated", "sidra-store-draft"]; events.forEach((event) => window.addEventListener(event, callback)); return () => events.forEach((event) => window.removeEventListener(event, callback)); }
function screenSubscribe(callback: () => void) { const query = window.matchMedia("(max-width: 1000px)"); query.addEventListener("change", callback); return () => query.removeEventListener("change", callback); }
function snapshot() { try { return JSON.stringify({ profile: sessionStorage.getItem(STORE_PROFILE_KEY) || "", store: sessionStorage.getItem(STORE_DRAFT_KEY) || "", business: localStorage.getItem(DRAFT_KEY) || "" }); } catch { return ""; } }
function Panel({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) { return <section className={styles.panel}><header><h2>{title}</h2>{actions}</header>{children}</section>; }
function SocialIcon({ platform }: { platform: string }) { return platform === "Instagram" ? <InstagramIcon /> : platform === "Facebook" ? <FacebookIcon /> : platform === "YouTube" ? <YouTubeIcon /> : platform === "LinkedIn" ? <LinkedInIcon /> : <span className={styles.pinterest}>p</span>; }

export function StoreBrandProfile() {
  const actor = useSellerProfile();
  const [legacyOwner, setLegacyOwner] = useState<{ actorId: number; data?: LegacyBrandContact; error?: string } | null>(null);
  const [legacyRefresh, setLegacyRefresh] = useState(0);
  const ownerResource = useAdminApiResource<BrandOwnerData>("profile");
  const legalResource = useAdminApiResource<BrandLegalData>("legal");
  const storeResource = useAdminApiResource<BrandStoreData>("store");
  const previewResource = useAdminApiResource<BrandPublicData>("storePreview");
  const submissionLock = useRef(false);
  const legacyContact = ownerResource.status === 404 && legacyOwner?.actorId === actor?.id ? legacyOwner?.data ?? null : null;
  const ownerData = (ownerResource.data?.sellerId === actor?.id ? ownerResource.data : null) ?? legacyContact;
  useEffect(() => {
    const refresh = () => setLegacyRefresh(value => value + 1);
    window.addEventListener("sidra-seller-profile-updated", refresh);
    return () => window.removeEventListener("sidra-seller-profile-updated", refresh);
  }, []);
  useEffect(() => {
    if (!actor?.id || ownerResource.status !== 404) return;
    const actorId = actor.id, controller = new AbortController();
    readLegacyBrandContact(actorId, controller.signal).then(data => {
      if (!controller.signal.aborted) setLegacyOwner({ actorId, data });
    }).catch(error => {
      if (!controller.signal.aborted) setLegacyOwner({ actorId, error: error instanceof Error ? error.message : "Existing business contacts could not be verified." });
    });
    return () => controller.abort();
  }, [actor?.id, ownerResource.status, legacyRefresh]);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const narrow = useSyncExternalStore(screenSubscribe, () => window.matchMedia("(max-width: 1000px)").matches, () => false);
  const initial = useMemo(() => buildStoreBrandInitial(raw, ownerData, legalResource.data), [raw, ownerData, legalResource.data]);
  const [edited, setEdited] = useState<StoreProfile | null>(null);
  const profile = edited || initial.profile;
  const [activityPreview, setActivityPreview] = useState<CommercialActivityId | null>(null);
  const [chosenTab, setChosenTab] = useState<number | null>(null);
  const tab = chosenTab ?? (narrow ? 1 : 0);
  const [previewTab, setPreviewTab] = useState("Legal Information");
  const [legalOpen, setLegalOpen] = useState(true);
  const [buyerLegalOpen, setBuyerLegalOpen] = useState(true);
  const [message, setFeedback] = useState("");
  const feedback = message || [legacyContact ? "Existing business contacts loaded from your legacy business profile. The supported save uses these contacts if the service permits the operation." : ownerResource.error,
    legacyOwner?.actorId === actor?.id && ownerResource.status === 404 ? legacyOwner?.error : "", legalResource.error, storeResource.error, previewResource.error].filter(Boolean).join(" ");
  const [assets, setAssets] = useState<ShipmentFile[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [assetsReady, setAssetsReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("info");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [platform, setPlatform] = useState("Instagram");
  const [socialURL, setSocialURL] = useState("");
  const [socialError, setSocialError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const allocated = useRef<string[]>([]);
  const logo = assets.find((file) => file.kind === "invoice");
  const banner = assets.find((file) => file.kind === "packing");
  const legal = initial.business;
  const legalName = legal.legalName || "Not provided";
  const ktbs = legal.branches[0]?.ktbsNumber || "Not provided";
  const verifiedLabel = "Unverified draft";
  const legalRows = [["Faaliyet Alanı", initial.hasBusiness ? legal.activity : "Not provided"], ["Yetki Belgesi No", ktbs], ["İşletme Adı / Ticaret Unvanı", legalName], ["Şube", legal.branches[0]?.id || "Not provided"], ["Doğrulama Kaynağı", "Verification service not connected"], ["Doğrulama Tarihi", "Not verified"]];
  const buyerRows = publicBuyerRows(previewResource.data);
  const localLogoSource = logo && urls[logo.id] ? urls[logo.id] : "";
  const ownerLogoSource = serverBrandImage(storeResource.data?.logoUrl);
  const publicLogoSource = serverBrandImage(previewResource.data?.logoUrl);
  const bannerSource = (banner && urls[banner.id]) || serverBrandImage(storeResource.data?.bannerUrl);

  useEffect(() => { let active = true; loadShipmentFiles("store:brand-profile").then((files) => { if (!active) return; const map: Record<string, string> = {}; for (const file of files) { const url = URL.createObjectURL(file.blob); allocated.current.push(url); map[file.id] = url; } setAssets(files); setUrls(map); setAssetsReady(true); }).catch(() => { if (active) setFeedback("Image storage could not be opened. Reload to retry; saved images have not been overwritten."); }); const allocatedURLs = allocated.current; return () => { active = false; allocatedURLs.forEach((url) => URL.revokeObjectURL(url)); }; }, []);
  function update(patch: Partial<StoreProfile>) { setEdited({ ...profile, ...patch }); }
  async function save() {
    if (submissionLock.current) return;
    const issues = storeProfileIssues(profile);
    if (issues.length) { setFeedback(issues.join(" ")); return; }
    try {
      sessionStorage.setItem(STORE_PROFILE_KEY, JSON.stringify({ ...profile, disclosure: true }));
      window.dispatchEvent(new Event("sidra-store-profile-updated"));
      setFeedback("Store profile draft saved in this browser. Buyer-facing information has not been published.");
    } catch { setFeedback("The profile could not be saved. Check browser storage and retry."); return; }
    if (!actor?.id) { setFeedback("Your local profile draft is saved. Verify the current seller account before saving to the service."); return; }
    submissionLock.current = true;
    try {
      await saveBrandProfile(actor.id, { name: profile.name, description: profile.description });
      ownerResource.refresh();
      setFeedback("Store name and short description saved and reloaded from the service. Other settings remain local drafts; buyer-store publication has not been confirmed.");
    } catch (error) {
      const detail = error instanceof Error ? error.message : "The profile service result could not be confirmed.";
      setFeedback("Your local profile draft is saved. " + detail);
    } finally { submissionLock.current = false; }
  }
  function openInfo(title: string, text: string) { setMode("info"); setInfo({ title, text }); dialog.current?.showModal(); }
  function addSocial(selected = "Instagram") { setPlatform(selected); setSocialURL(profile.social.find((item) => item.platform === selected)?.url || ""); setSocialError(""); setMode("social"); setInfo({ title: "Social Media Link", text: "" }); dialog.current?.showModal(); }
  function saveSocial() { const issue = profileSocialIssue(platform, socialURL.trim()); if (issue) { setSocialError(issue); return; } update({ social: [...profile.social.filter((item) => item.platform !== platform), { platform, url: socialURL.trim() }] }); dialog.current?.close(); }
  async function upload(file: File | undefined, kind: "logo" | "banner") { if (!file || !assetsReady || busy) return; const issue = validateStoreImage(file, kind); if (issue) { setFeedback(issue); return; } setBusy(true); let bitmap: ImageBitmap | null = null; try { bitmap = await createImageBitmap(file); if (bitmap.width < 100 || bitmap.height < 100) { setFeedback("Choose an image at least 100 × 100 pixels."); return; } const assetKind = kind === "logo" ? "invoice" : "packing"; const next: ShipmentFile = { id: crypto.randomUUID(), kind: assetKind, name: file.name, type: file.type, size: file.size, blob: file }; const updated = [...assets.filter((item) => item.kind !== assetKind), next]; await saveShipmentFiles("store:brand-profile", updated); const url = URL.createObjectURL(file); allocated.current.push(url); setAssets(updated); setUrls((current) => ({ ...current, [next.id]: url })); setFeedback(`${kind === "logo" ? "Logo" : "Banner"} saved on this device for the draft preview.`); } catch { setFeedback("The image could not be read or saved. Choose another JPG or PNG file."); } finally { bitmap?.close(); setBusy(false); } }
  function avatar(size = 75, publicPreview = false) { const source = localLogoSource || (publicPreview ? publicLogoSource : ownerLogoSource); return source ? <Image className={styles.logoImage} src={source} alt={`${profile.name} logo`} width={size} height={size} unoptimized /> : <span className={styles.avatar} style={{ width: size, height: size }}><b>{profile.name.trim().charAt(0) || ""}</b><small>{profile.name.trim().split(" ")[0] || ""}</small></span>; }
  function imageUpload(kind: "logo" | "banner", title: string) { return <label className={styles.upload}>{title}<input type="file" accept="image/jpeg,image/png" disabled={!assetsReady || busy} onChange={(e) => { void upload(e.target.files?.[0], kind); e.target.value = ""; }} /></label>; }
  function buyerPreview(inDialog = false) {
    return <div className={styles.buyer}>
      <header>{avatar(65, true)}<div><h3>{profile.name} <span className={styles.verified} data-verified={false}>{verifiedLabel}</span></h3><p>Local preview &middot; {previewResource.data?.legalDisclosure?.registeredCity || "Region not provided"}</p></div>{!inDialog && <button className={d.secondary} onClick={() => { setPreviewOpen(true); previewDialog.current?.showModal(); }}>View Buyer Store &nearr;</button>}</header>
      <nav aria-label="Buyer preview tabs">{previewTabs.map((title) => <button key={title} aria-pressed={previewTab === title} onClick={() => setPreviewTab(title)}>{title}</button>)}</nav>
      {previewTab === "Legal Information" ? <div className={styles.publicLegal}>
        <button className={styles.publicLegalHeading} aria-expanded={buyerLegalOpen} aria-label="Buyer legal information" onClick={() => setBuyerLegalOpen(!buyerLegalOpen)}><span>Legal Information <small>(Buyer View)</small></span><ChevronDownIcon /></button>
        {buyerLegalOpen && <><dl className={styles.buyerLegal}>{buyerRows.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl><div className={styles.privacyNotice}><svg width="21" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="5" y="10" width="14" height="12" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3" /></svg><p>Registered address and phone are not displayed in this public preview.</p></div></>}
      </div> : previewTab === "About" ? <p className={styles.previewCopy}>{profile.description}</p> : previewTab === "Products" ? <div className={styles.previewProducts}><p>Your catalogue can be managed in Products.</p><Link href="/admin/products">Manage Products &rarr;</Link></div> : previewTab === "Reviews" ? <p className={styles.previewCopy}>No live customer reviews are connected.</p> : previewTab === "Shipping" ? <Link className={styles.previewCopy} href="/admin/onboarding/shipping-returns">Manage shipping settings &rarr;</Link> : <p className={styles.previewCopy}>{profile.policy || "No draft return policy added."}</p>}
    </div>;
  }
  const header = <div className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="" fill unoptimized sizes="(min-width: 1024px) 1100px, 100vw" /><nav><Link href="/admin/dashboard">Seller Center</Link> › <span>Store / Brand Profile</span></nav><h1>Store / Brand Profile</h1><p>Manage your store information, branding and how it appears to customers on SIDRA.</p><button className={d.primary} onClick={() => { setPreviewOpen(true); previewDialog.current?.showModal(); }}>View Buyer Store ↗</button></div>;
  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.profile.name} review dashboard activeSection="Store / Brand Profile" headerContent={header} promotionTitle="Grow Your Brand" promotionDescription="Reach more customers with SIDRA" sidebarExtra={<button className={styles.supportCard} onClick={() => openInfo("Contact Support", "Contact your seller support team for help with your store profile. Support messaging is not connected yet.")}><ShieldCheckIcon /><span><strong>Need Help?</strong><small>Contact Support &rarr;</small></span></button>} onNavigate={(title) => openInfo(title, "This service is not connected yet.")}>
    <div className={styles.page}><SellerApiProfilePanel /><nav className={styles.tabs} aria-label="Store profile sections">{tabs.map((title, index) => <button key={title} aria-pressed={tab === index} onClick={() => setChosenTab(index)}><span>{title}</span><small>{shortTabs[index]}</small></button>)}</nav><p className={d.sampleNote}>Profile and legal data use the seller service where available. Unsupported branding edits remain local drafts.</p>{feedback && <p role="status" className={d.feedback}>{feedback}</p>}
      {tab <= 1 ? <div className={styles.columns}>
        <div className={styles.brandColumn} data-hidden={narrow && tab !== 0}><Panel title="Brand Information"><div className={styles.logoRow}>{avatar()}<div>{imageUpload("logo", "▧ Change Logo")}<small>Recommended 400×400px, PNG or JPG</small></div></div><label className={styles.field}>Store Name <em>*</em><input maxLength={50} value={profile.name} onChange={(e) => update({ name: e.target.value })} /><small>{profile.name.length}/50</small></label><label className={styles.field}>Short Description <em>*</em><textarea rows={4} maxLength={500} value={profile.description} onChange={(e) => update({ description: e.target.value })} /><small>{profile.description.length}/500</small></label><div className={styles.field}>Store Banner<div className={styles.banner}><Image src={bannerSource || hero} alt="Store banner preview" fill unoptimized={Boolean(bannerSource)} sizes="(max-width: 1000px) 100vw, 350px" /><span>Timeless<br />Elegance</span>{imageUpload("banner", "▧ Change Banner")}</div><small>Recommended 1920×640px, PNG or JPG</small></div><label className={styles.field}>Category<select value={profile.category} onChange={(e) => update({ category: e.target.value })}>{profileCategories.map((value) => <option key={value}>{value}</option>)}</select></label><label className={styles.field}>Website (Optional)<input type="url" placeholder="https://your-store.com" maxLength={300} value={profile.website} onChange={(e) => update({ website: e.target.value })} /></label><div className={styles.field}>Social Media Links<div className={styles.socials}>{socialPlatforms.map((name) => <button key={name} aria-label={`Edit ${name} link`} title={name} data-linked={profile.social.some((item) => item.platform === name)} onClick={() => addSocial(name)}><SocialIcon platform={name} /></button>)}<button className={d.secondary} onClick={() => addSocial()}>+ Add Link</button></div></div></Panel></div>
        <div className={styles.rightColumn} data-hidden={narrow && tab !== 1}>
          <CommercialActivity variant="activity" currentActivity={initial.business.activity} selection={activityPreview || initial.business.activity} onSelectionChange={setActivityPreview} sample={!initial.hasBusiness} />
          <Panel title="✿ KTBS draft information" actions={<button className={styles.legalToggle} aria-expanded={legalOpen} aria-controls="profile-legal-records" onClick={() => setLegalOpen(!legalOpen)}><span className={styles.verified} data-verified={false}>{verifiedLabel}</span><ChevronDownIcon /></button>}><div id="profile-legal-records" hidden={!legalOpen}><dl className={styles.legalRows}>{legalRows.map(([title, value], index) => <div key={title}><dt><span>{["♧", "▥", "▣", "♧", "♙", "◷"][index]}</span>{title}</dt><dd>{value}{index === 1 && ktbs !== "Not provided" && <button aria-label="Copy KTBS number" onClick={async () => { try { await navigator.clipboard.writeText(ktbs); setFeedback("KTBS reference copied."); } catch { openInfo("KTBS Reference", ktbs); } }}>▢</button>}</dd></div>)}</dl><div className={styles.locked}><span>♙</span><p>Bu məlumatlar yalnız brauzer qaralamasıdır.<br />KTBS yoxlaması qoşulmayıb.</p><Link href="/admin/onboarding/business-information">Məlumatları aç →</Link></div></div></Panel>
          <CommercialActivity variant="disclosure" currentActivity={initial.business.activity} selection={activityPreview || initial.business.activity} onSelectionChange={setActivityPreview} sample={!initial.hasBusiness} />
          <Panel title="◉ Buyer View Preview">{buyerPreview()}</Panel>
        </div>
      </div> : <Panel title={tabs[tab]}>{tab === 2 ? <div className={styles.settings}><label className={styles.field}>Display Currency<select value={profile.currency} onChange={(e) => update({ currency: e.target.value })}>{["TRY", "EUR", "USD", "AZN", "GBP"].map((value) => <option key={value}>{value}</option>)}</select></label><label><input type="checkbox" checked={profile.vacation} onChange={(e) => update({ vacation: e.target.checked })} /> Vacation mode in draft preview</label></div> : tab === 3 ? <label className={styles.field}>Return Policy Draft<textarea rows={8} maxLength={1000} value={profile.policy} onChange={(e) => update({ policy: e.target.value })} /><small>{profile.policy.length}/1000</small></label> : tab === 4 ? <div className={styles.settings}><p>Manage shipping methods, service regions and return settings.</p><Link className={d.secondary} href="/admin/onboarding/shipping-returns">Open Shipping &amp; Returns →</Link></div> : tab === 5 ? <div className={styles.settings}><div>{imageUpload("logo", "Change Store Logo")}</div><div>{imageUpload("banner", "Change Store Banner")}</div><p>Uploaded images are stored on this device for the draft preview.</p></div> : <div className={styles.settings}><label className={styles.field}>SEO Title<input maxLength={60} value={profile.seoTitle} onChange={(e) => update({ seoTitle: e.target.value })} /><small>{profile.seoTitle.length}/60</small></label><label className={styles.field}>SEO Description<textarea rows={4} maxLength={160} value={profile.seoDescription} onChange={(e) => update({ seoDescription: e.target.value })} /><small>{profile.seoDescription.length}/160</small></label></div>}</Panel>}
      <footer className={styles.actions}><span>{initial.saved ? "Local profile draft available" : "Changes are not published"}</span><button className={d.primary} disabled={busy} onClick={save}>Save Changes <ArrowRightIcon /></button></footer>
      <nav className={styles.bottomNav} aria-label="Seller mobile navigation"><Link href="/admin/dashboard">⌂<small>Home</small></Link><Link href="/admin/products">▣<small>Products</small></Link><Link href="/admin/orders">♧<small>Orders</small></Link><Link href="/admin/finance">▤<small>Payouts</small></Link><button onClick={() => openInfo("Store Profile Sections", "Use the tabs above to edit your brand details, settings, policies, media and SEO.")}>•••<small>More</small></button></nav>
    </div><dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="store-profile-dialog-title"><header><h2 id="store-profile-dialog-title">{info.title}</h2><button aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header>{mode === "social" ? <form onSubmit={(e) => { e.preventDefault(); saveSocial(); }}><label>Platform<select value={platform} onChange={(e) => { setPlatform(e.target.value); setSocialURL(profile.social.find((item) => item.platform === e.target.value)?.url || ""); }}>{socialPlatforms.map((name) => <option key={name}>{name}</option>)}</select></label><label>Profile URL<input required type="url" maxLength={300} value={socialURL} onChange={(e) => setSocialURL(e.target.value)} /></label>{socialError && <p role="alert">{socialError}</p>}<footer><button type="button" className={d.secondary} onClick={() => { update({ social: profile.social.filter((item) => item.platform !== platform) }); dialog.current?.close(); }}>Remove Link</button><button className={d.primary}>Apply to Draft</button></footer></form> : <><p>{info.text}</p><button className={d.primary} onClick={() => dialog.current?.close()}>Close</button></>}</dialog>
    <dialog ref={previewDialog} className={`${common.dialog} ${styles.previewDialog}`} aria-labelledby="buyer-preview-title"><header><h2 id="buyer-preview-title">Buyer Store Preview</h2><button aria-label="Close buyer preview" onClick={() => { setPreviewOpen(false); previewDialog.current?.close(); }}><CloseIcon /></button></header>{previewOpen && <><p className={d.sampleNote}>Local draft preview · Not a published buyer store.</p>{buyerPreview(true)}</>}</dialog>
  </SellerOnboardingFrame>;
}
