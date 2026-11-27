"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon, FacebookIcon, InstagramIcon, LinkedInIcon, ShieldCheckIcon, YouTubeIcon } from "@/components/Icons";
import { ApplicationProgress, SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { DRAFT_KEY, PREFILL_KEY, parseBusinessDraft, phoneCountries } from "./business-information-model";
import { IDENTITY_READY_KEY } from "./payout-account-model";
import { PAYOUT_READY_KEY } from "./jewellery-documents-model";
import { DOCUMENTS_READY_KEY } from "./shipping-returns-model";
import { PhoneCountrySelect } from "./PhoneCountrySelect";
import { StoryContent, StoreStoryEditor } from "./StoreStoryEditor";
import { storeProductImages } from "./store-product-images";
import { parseStoreDraft, safeWebURL, SHIPPING_READY_KEY, STORE_DRAFT_KEY, storeCollections, storeIssues, storeProducts, storyText, validSocialURL, validateStoreImage, type StoreData } from "./store-setup-model";
import common from "./IdentityVerification.module.css";
import styles from "./StoreSetup.module.css";
import { STORE_READY_KEY } from "./review-submit-model";
import { useAdminApiResource } from "./admin-api-data";
import { workspaceRequest } from "@/lib/seller-workspace/client";

type StoreAsset = { file: File; url: string; width: number; height: number };
type ServerStore = { slug?: string; logoUrl?: string; bannerUrl?: string; story?: string };
const socialPlatforms = [
  { id: "instagram", title: "Instagram", icon: <InstagramIcon />, placeholder: "https://instagram.com/yourbrand" },
  { id: "facebook", title: "Facebook", icon: <FacebookIcon />, placeholder: "https://facebook.com/yourbrand" },
  { id: "youtube", title: "YouTube", icon: <YouTubeIcon />, placeholder: "https://youtube.com/@yourbrand" },
  { id: "linkedin", title: "LinkedIn", icon: <LinkedInIcon />, placeholder: "https://linkedin.com/company/yourbrand" },
] as const;

function UploadIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 15v6h16v-6M12 17V3m-5 5 5-5 5 5" /></svg>;
}

function PinIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>;
}

function productImage(id: string) {
  return storeProductImages[id as keyof typeof storeProductImages] || storeProductImages["solitaire-ring"];
}

function collectionProduct(name: string) {
  return storeProducts.find((product) => product.category === name) || storeProducts[0];
}

function Storefront({ data, logo, banner, full = false }: { data: StoreData; logo: StoreAsset | null; banner: StoreAsset | null; full?: boolean }) {
  const products = data.products.map((id) => storeProducts.find((product) => product.id === id)!).filter(Boolean);
  return <div className={styles.storefront} data-full={full}>
    <div className={styles.storefrontBanner}>{banner ? <Image src={banner.url} alt={`${data.name || "Store"} banner`} fill unoptimized sizes={full ? "800px" : "280px"} /> : <span>Store banner</span>}<div className={styles.storefrontLogo}>{logo ? <Image src={logo.url} alt={`${data.name || "Store"} logo`} fill unoptimized sizes="90px" /> : <span>{data.name.slice(0, 2).toUpperCase() || "S"}</span>}</div></div>
    {data.announcement && <p className={styles.previewAnnouncement}>{data.announcement}</p>}
    <div className={styles.storefrontBody}><h3>{data.name || "Your Store Name"}</h3><p>{data.tagline || "Your store tagline"}</p><div className={styles.previewLocation}>{data.location && <span><PinIcon />{data.location}</span>}<span>{data.collections.length} collections</span></div>{products.length ? <div className={styles.previewProducts}>{products.map((product) => <div key={product.id}><Image src={productImage(product.id)} alt={product.name} width={180} height={160} sizes={full ? "180px" : "80px"} />{full && <p>{product.name}</p>}</div>)}</div> : <p className={styles.previewEmpty}>Featured products will appear here.</p>}
      {full && <><section className={styles.previewStory}><h4>Our Story</h4><StoryContent blocks={data.story} /></section>{data.collections.length > 0 && <section><h4>Featured Collections</h4><div className={styles.previewCollections}>{data.collections.map((name) => <div key={name}><Image src={productImage(collectionProduct(name).id)} alt={name} width={180} height={150} />{name}</div>)}</div></section>}<div className={styles.previewContact}>{data.email && <a href={`mailto:${data.email}`}>{data.email}</a>}{data.website && safeWebURL(data.website) && <a href={data.website} target="_blank" rel="noopener noreferrer">Visit Website ↗</a>}{socialPlatforms.filter((platform) => data.social[platform.id] && validSocialURL(platform.id, data.social[platform.id])).map((platform) => <a key={platform.id} href={data.social[platform.id]} target="_blank" rel="noopener noreferrer" aria-label={platform.title}>{platform.icon}</a>)}</div></>}
    </div>
  </div>;
}

function subscribeDraft(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidra-store-draft", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sidra-store-draft", callback);
  };
}

function readSnapshot() {
  try {
    return JSON.stringify({
      store: sessionStorage.getItem(STORE_DRAFT_KEY) || "",
      business: localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(PREFILL_KEY) || "",
      identityReady: sessionStorage.getItem(IDENTITY_READY_KEY) === "true",
      payoutReady: sessionStorage.getItem(PAYOUT_READY_KEY) === "true",
      documentsReady: sessionStorage.getItem(DOCUMENTS_READY_KEY) === "true",
      shippingReady: sessionStorage.getItem(SHIPPING_READY_KEY) === "true",
    });
  } catch { return ""; }
}

export function StoreSetup() {
  const router = useRouter();
  const storeResource = useAdminApiResource<ServerStore>("store");
  const submissionLock = useRef(false);
  const [edits, setEdits] = useState<{ value: StoreData; editorKey: string } | null>(null);
  const snapshot = useSyncExternalStore(subscribeDraft, readSnapshot, () => "");
  const initial = useMemo(() => {
    let saved = { store: "", business: "", identityReady: false, payoutReady: false, documentsReady: false, shippingReady: false };
    try { if (snapshot) saved = JSON.parse(snapshot); } catch { /* Use an empty store form. */ }
    const business = parseBusinessDraft(saved.business);
    const store = parseStoreDraft(saved.store);
    if (!saved.store) { store.name = business.tradeName || business.legalName; store.email = business.email; store.phone = business.phone; store.phoneCountry = business.country; }
    const serverStory = !saved.store && !edits && typeof storeResource.data?.story === "string" ? storeResource.data.story : null;
    if (serverStory !== null) store.story = [{ type: "paragraph", spans: [{ text: serverStory }] }];
    const editorKey = edits?.editorKey ?? (serverStory !== null ? JSON.stringify(["server-story", serverStory]) : saved.store);
    return { store, business, editorKey, identityReady: saved.identityReady, payoutReady: saved.payoutReady, documentsReady: saved.documentsReady, shippingReady: saved.shippingReady };
  }, [snapshot, storeResource.data, edits]);
  const data = edits?.value ?? initial.store;
  const [logo, setLogo] = useState<StoreAsset | null>(null);
  const [banner, setBanner] = useState<StoreAsset | null>(null);
  const [assetErrors, setAssetErrors] = useState({ logo: "", banner: "" });
  const [reading, setReading] = useState({ logo: false, banner: false });
  const [message, setFeedback] = useState("");
  const feedback = message || storeResource.error;
  const [info, setInfo] = useState({ title: "", text: "" });
  const [picker, setPicker] = useState<"products" | "collections">("products");
  const [pickerValues, setPickerValues] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const logoInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pickerDialog = useRef<HTMLDialogElement>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const urls = useRef(new Set<string>());
  const requests = useRef({ logo: 0, banner: 0 });
  const mounted = useRef(true);
  const businessName = data.name || initial.business.tradeName || initial.business.legalName || "Your Business";
  const country = phoneCountries.find((item) => item.code === data.phoneCountry)!;
  const completed = [...(initial.business.legalName && initial.business.address && initial.business.mersis ? [1] : []), ...(initial.identityReady ? [2] : []), ...(initial.payoutReady ? [3] : []), ...(initial.documentsReady ? [4] : []), ...(initial.shippingReady ? [5] : [])];
  const issues = storeIssues(data, Boolean(logo), Boolean(banner));
  const socialReady = socialPlatforms.some((platform) => data.social[platform.id] && validSocialURL(platform.id, data.social[platform.id]));
  const checklist = [
    { title: "Store logo uploaded", ready: Boolean(logo) }, { title: "Store banner uploaded", ready: Boolean(banner) },
    { title: "Store name & tagline added", ready: Boolean(data.name.trim() && data.tagline.trim()) },
    { title: "About story added", ready: Boolean(storyText(data.story).trim()) },
    { title: "Shop announcement added", ready: Boolean(data.announcement.trim()) }, { title: "Add social media links", ready: socialReady },
  ];
  const readiness = [
    { title: "Logo", ready: Boolean(logo) }, { title: "Banner", ready: Boolean(banner) },
    { title: "About story", ready: Boolean(storyText(data.story).trim()) },
    { title: "Contact info", ready: !issues.some((issue) => issue.includes("email") || issue.includes("phone")) },
    { title: "Featured products", ready: data.products.length > 0 }, { title: "Social links", ready: socialReady },
  ];
  const percentage = Math.round(readiness.filter((item) => item.ready).length / readiness.length * 100);
  const attention = [...issues, ...(!socialReady ? ["Add at least one social media link to improve trust and visibility."] : [])];

  useEffect(() => {
    mounted.current = true;
    const assets = urls.current;
    return () => { mounted.current = false; assets.forEach((url) => URL.revokeObjectURL(url)); assets.clear(); };
  }, []);

  function update<K extends keyof StoreData>(field: K, value: StoreData[K]) { setEdits({ value: { ...data, [field]: value }, editorKey: initial.editorKey }); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }

  async function chooseImage(kind: "logo" | "banner", file?: File) {
    if (!file) return;
    const request = ++requests.current[kind];
    const error = validateStoreImage(file, kind);
    setAssetErrors((current) => ({ ...current, [kind]: error }));
    if (error) { setReading((current) => ({ ...current, [kind]: false })); return; }
    setReading((current) => ({ ...current, [kind]: true }));
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    try {
      const image = new window.Image(); image.src = url; await image.decode();
      if (!mounted.current || requests.current[kind] !== request) { URL.revokeObjectURL(url); urls.current.delete(url); return; }
      const asset = { file, url, width: image.naturalWidth, height: image.naturalHeight };
      const previous = kind === "logo" ? logo : banner;
      if (previous) { URL.revokeObjectURL(previous.url); urls.current.delete(previous.url); }
      if (kind === "logo") setLogo(asset); else setBanner(asset);
      setFeedback("");
    } catch {
      URL.revokeObjectURL(url); urls.current.delete(url);
      if (mounted.current && requests.current[kind] === request) setAssetErrors((current) => ({ ...current, [kind]: "This image could not be opened. Choose a valid JPG or PNG image." }));
    } finally {
      if (mounted.current && requests.current[kind] === request) setReading((current) => ({ ...current, [kind]: false }));
    }
  }

  function removeImage(kind: "logo" | "banner") {
    try { sessionStorage.removeItem(STORE_READY_KEY); } catch { /* The current form still validates its assets. */ }
    requests.current[kind] += 1;
    const asset = kind === "logo" ? logo : banner;
    if (asset) { URL.revokeObjectURL(asset.url); urls.current.delete(asset.url); }
    if (kind === "logo") setLogo(null); else setBanner(null);
    setReading((current) => ({ ...current, [kind]: false }));
    setAssetErrors((current) => ({ ...current, [kind]: "" }));
  }

  function openPicker(kind: "products" | "collections") { setPicker(kind); setPickerValues([...data[kind]]); setQuery(""); pickerDialog.current?.showModal(); }
  function togglePicked(value: string, checked: boolean) { setPickerValues((current) => checked ? [...current, value].slice(0, picker === "products" ? 6 : 3) : current.filter((item) => item !== value)); }

  function saveDraft() {
    try {
      sessionStorage.setItem(STORE_DRAFT_KEY, JSON.stringify(data)); window.dispatchEvent(new Event("sidra-store-draft"));
      setFeedback("Store details saved for this browser session. Please reselect your logo and banner if you reload or leave this page."); return true;
    } catch { setFeedback("Your draft could not be saved. Please allow browser storage and try again."); return false; }
  }

  async function continueToReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    if (issues.length) { setFeedback(issues.join(" ")); return; }
    if (!saveDraft()) return;
    const current = storeResource.data;
    if (!current || typeof current.slug !== "string" || !current.slug.trim()) {
      setFeedback("Your local draft is saved. " + (storeResource.error || "The service has not provided the existing store slug required to save the story."));
      return;
    }
    submissionLock.current = true;
    let saveAccepted = false;
    try {
      const payload = {
        slug: current.slug, story: storyText(data.story),
        ...(typeof current.logoUrl === "string" ? { logoUrl: current.logoUrl } : {}),
        ...(typeof current.bannerUrl === "string" ? { bannerUrl: current.bannerUrl } : {}),
      };
      await workspaceRequest("saveStore", {}, payload);
      saveAccepted = true;
      const confirmed = await workspaceRequest<ServerStore>("store");
      if (confirmed.slug !== payload.slug || confirmed.story !== payload.story ||
        (payload.logoUrl !== undefined && confirmed.logoUrl !== payload.logoUrl) ||
        (payload.bannerUrl !== undefined && confirmed.bannerUrl !== payload.bannerUrl)) {
        throw new Error("Reload the store details before trying again.");
      }
      try {
        sessionStorage.setItem(STORE_READY_KEY, JSON.stringify(data));
        router.push("/admin/onboarding/review-submit");
      } catch { setFeedback("The review page could not be opened. Please allow browser storage and try again."); }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "The store service result could not be confirmed.";
      setFeedback((saveAccepted ? "The store save was accepted, but persistence could not be confirmed. " : "Your local draft is saved. ") + detail);
    } finally {
      submissionLock.current = false;
    }
  }

  return <SellerOnboardingFrame current={6} completed={completed} businessName={businessName}>
    <div className={common.columns}>
      <form className={`${common.form} ${styles.form}`} onSubmit={continueToReview}>
        <header className={styles.title}><h2>Store Setup</h2><p className={common.description}>Create your store identity and showcase your brand to attract more buyers on Sidra.</p></header>
        <div className={styles.brandAssets}>
          <section className={styles.logoCard}><h3>Store Logo <b>*</b> <button type="button" aria-label="About store logo" onClick={() => openInfo("Store Logo", "Use a square JPG or PNG image, ideally 500 × 500 pixels or larger, up to 5 MB. Your original image will be used in storefront previews.")}>ⓘ</button></h3><p>Upload a square logo for your store.<br />Recommended size: 500 × 500 px<br />(JPG, PNG, max 5 MB).</p><div className={styles.logoUpload}>{logo ? <><Image src={logo.url} alt="Your store logo" fill unoptimized sizes="160px" /><button type="button" aria-label="Remove store logo" onClick={() => removeImage("logo")}><CloseIcon /></button></> : <span>{data.name.slice(0, 2).toUpperCase() || "LOGO"}</span>}</div><input ref={logoInput} type="file" accept="image/jpeg,image/png" className={styles.fileInput} aria-label="Upload store logo" onChange={(event) => { void chooseImage("logo", event.target.files?.[0]); event.target.value = ""; }} /><button type="button" className={common.outlineButton} disabled={reading.logo} onClick={() => logoInput.current?.click()}><UploadIcon />{reading.logo ? "Reading image…" : logo ? "Change Logo" : "Upload Logo"}</button>{assetErrors.logo && <p className={styles.error} role="alert">{assetErrors.logo}</p>}{logo && <small className={styles.assetDimensions}>{logo.width} × {logo.height} px{logo.width !== logo.height ? " · Square images are recommended" : ""}</small>}</section>
          <section className={styles.bannerCard}><h3>Store Banner <b>*</b> <button type="button" aria-label="About store banner" onClick={() => openInfo("Store Banner", "Upload a wide JPG or PNG image up to 10 MB. Recommended dimensions are 1920 × 600 pixels. Keep important details away from the edges so they remain visible on mobile.")}>ⓘ</button></h3><p>Upload a banner image for your store.<br />Recommended size: 1920 × 600 px<br />(JPG, PNG, max 10 MB).</p><div className={styles.bannerLayouts}><div className={styles.bannerMain}><div className={styles.bannerUpload}>{banner ? <><Image src={banner.url} alt="Your store banner" fill unoptimized sizes="400px" /><button type="button" aria-label="Remove store banner" onClick={() => removeImage("banner")}><CloseIcon /></button></> : <span>Your store banner</span>}</div><input ref={bannerInput} type="file" accept="image/jpeg,image/png" className={styles.fileInput} aria-label="Upload store banner" onChange={(event) => { void chooseImage("banner", event.target.files?.[0]); event.target.value = ""; }} /><button type="button" className={common.outlineButton} disabled={reading.banner} onClick={() => bannerInput.current?.click()}><UploadIcon />{reading.banner ? "Reading image…" : banner ? "Change Banner" : "Upload Banner"}</button></div><div className={styles.devicePreviews}>{["desktop", "mobile"].map((device) => <div key={device} data-device={device}><small>{device === "desktop" ? "Desktop" : "Mobile"} Preview</small><div className={styles.deviceMock}><div>{banner && <Image src={banner.url} alt="" fill unoptimized sizes="100px" />}</div><strong>{data.name || "Store"}</strong><span>{data.tagline || "Your tagline"}</span><div className={styles.deviceProducts}>{data.products.slice(0, 3).map((id) => <Image key={id} src={productImage(id)} alt="" width={30} height={30} />)}</div></div></div>)}</div></div>{assetErrors.banner && <p className={styles.error} role="alert">{assetErrors.banner}</p>}{banner && <small className={styles.assetDimensions}>{banner.width} × {banner.height} px</small>}</section>
        </div>
        <div className={styles.nameFields}><div className={common.field}><label htmlFor="store-name">Store Name <b>*</b></label><input id="store-name" name="storeName" value={data.name} onChange={(event) => update("name", event.target.value)} placeholder="Your store name" maxLength={80} pattern={String.raw`.*\S.*`} required /></div><div className={common.field}><label htmlFor="store-tagline">Store Tagline <b>*</b><span className={styles.counter}>{data.tagline.length}/60</span></label><input id="store-tagline" name="tagline" value={data.tagline} onChange={(event) => update("tagline", event.target.value)} placeholder="Fine jewellery for meaningful moments" maxLength={60} pattern={String.raw`.*\S.*`} required /></div></div>
        <section className={styles.storySection}><h3 id="store-story-label">About Your Store / Brand Story <b>*</b></h3><StoreStoryEditor key={initial.editorKey} value={data.story} onChange={(value) => update("story", value)} /><p className={styles.characterCount}>{storyText(data.story).length}/1000</p></section>
        <div className={styles.featureSections}><section><h3>Featured Products <span>(Optional)</span></h3><p className={common.description}>Select up to 6 products to feature on your store page.</p><div className={styles.featuredItems}>{data.products.map((id) => <div className={styles.productThumb} key={id}><Image src={productImage(id)} alt={storeProducts.find((product) => product.id === id)?.name || "Product"} fill sizes="90px" /><button type="button" aria-label={`Remove ${storeProducts.find((product) => product.id === id)?.name}`} onClick={() => update("products", data.products.filter((item) => item !== id))}><CloseIcon /></button></div>)}<button type="button" className={styles.addTile} onClick={() => openPicker("products")}><span>+</span>{data.products.length ? "Edit" : "Add"}<br />Products</button></div></section><section><h3>Featured Collections <span>(Optional)</span></h3><p className={common.description}>Choose collections to highlight on your store page.</p><div className={styles.featuredItems}>{data.collections.map((name) => <div className={styles.collectionThumb} key={name}><div><Image src={productImage(collectionProduct(name).id)} alt={name} fill sizes="90px" /><button type="button" aria-label={`Remove ${name} collection`} onClick={() => update("collections", data.collections.filter((item) => item !== name))}><CloseIcon /></button></div><strong>{name}</strong><small>{storeProducts.filter((product) => product.category === name).length} products</small></div>)}<button type="button" className={styles.addTile} onClick={() => openPicker("collections")}><span>+</span>{data.collections.length ? "Edit" : "Add"}<br />Collections</button></div></section></div>
        <section><h3>Shop Announcement <span className={styles.optional}>(Optional)</span> <button type="button" className={styles.infoButton} aria-label="About shop announcements" onClick={() => openInfo("Shop Announcement", "Write a short message for the top of your store page, such as a collection launch or shipping offer. Keep it within 200 characters.")}>ⓘ</button></h3><p className={common.description}>Show a short message to buyers at the top of your store page.</p><textarea className={styles.announcement} name="announcement" aria-label="Shop announcement" value={data.announcement} onChange={(event) => update("announcement", event.target.value)} placeholder="Discover our new collection — timeless pieces for your special moments." maxLength={200} rows={2} /><p className={styles.characterCount}>{data.announcement.length}/200</p></section>
        <div className={styles.contactSections}><section><h3>Contact Information</h3><p className={common.description}>This information will be visible on your store page.</p><div className={styles.contactFields}><div className={common.field}><label htmlFor="store-email">Business Email <b>*</b></label><input id="store-email" name="email" type="email" autoComplete="email" value={data.email} onChange={(event) => update("email", event.target.value)} placeholder="info@yourbrand.com" required /></div><div className={common.field}><label htmlFor="store-phone">Business Phone <b>*</b></label><div className={styles.phoneField}><PhoneCountrySelect countries={phoneCountries} value={data.phoneCountry} onChange={(value) => update("phoneCountry", value)} /><input id="store-phone" name="phone" type="tel" autoComplete="tel-national" value={data.phone} onChange={(event) => update("phone", event.target.value)} placeholder={country.placeholder} pattern={`(?:[0-9]\\s*){${country.length}}`} title={`Enter ${country.length} digits without the country code.`} required /></div></div><div className={common.field}><label htmlFor="store-website">Website <span>(Optional)</span></label><input id="store-website" name="website" type="url" value={data.website} onChange={(event) => update("website", event.target.value)} placeholder="https://yourbrand.com" /></div></div></section><section><h3>Location <span className={styles.optional}>(Optional)</span></h3><p className={common.description}>Show your store location to build trust with buyers.</p><div className={styles.locationField}><PinIcon /><input aria-label="Store location" name="location" value={data.location} onChange={(event) => update("location", event.target.value)} placeholder="İstanbul, Türkiye" maxLength={160} /></div></section></div>
        <section><h3>Social Media Links <span className={styles.optional}>(Optional)</span></h3><p className={common.description}>Add your social media profiles to help buyers connect with your brand.</p><div className={styles.socialFields}>{socialPlatforms.map((platform) => <div key={platform.id}><label htmlFor={`store-${platform.id}`} className={styles.socialIcon} data-platform={platform.id} aria-label={platform.title}>{platform.icon}</label><div><input id={`store-${platform.id}`} type="url" value={data.social[platform.id]} onChange={(event) => update("social", { ...data.social, [platform.id]: event.target.value })} placeholder={platform.placeholder} aria-label={`${platform.title} profile URL`} aria-invalid={!validSocialURL(platform.id, data.social[platform.id])} />{!validSocialURL(platform.id, data.social[platform.id]) && <p className={styles.error}>Use a valid {platform.title} profile address.</p>}</div></div>)}</div></section>
        {feedback && <p className={common.feedback} role="status">{feedback}</p>}
        <footer className={common.formActions}><Link href="/admin/onboarding/shipping-returns" className={common.outlineButton}>← Back</Link><div><button type="button" className={common.outlineButton} onClick={saveDraft}>Save Draft</button><button type="submit" className={common.continueButton}>Continue to Review &amp; Submit<ArrowRightIcon /></button></div></footer>
      </form>
      <aside className={common.rightRail} aria-label="Store setup information"><ApplicationProgress current={6} completed={completed} />
        <section><h3>Storefront Readiness</h3><div className={styles.readiness}><div className={styles.readinessDonut} style={{ background: `conic-gradient(#05a780 ${percentage * 3.6}deg, #e8ebee 0deg)` }} role="img" aria-label={`${percentage}% storefront ready`}><div><strong>{percentage}%</strong><small>Ready</small></div></div><ul>{readiness.map((item) => <li key={item.title} data-ready={item.ready}><span />{item.title}</li>)}</ul></div></section>
        <section><div className={styles.railHeading}><h3>Brand Assets Checklist</h3><span>{checklist.filter((item) => item.ready).length}/6</span></div><ul className={styles.checklist}>{checklist.map((item) => <li key={item.title} data-ready={item.ready}><span>{item.ready ? <CheckIcon /> : "○"}</span>{item.title}</li>)}</ul></section>
        <section><div className={styles.railHeading}><h3>Needs Attention</h3>{attention.length > 0 && <span className={styles.attentionCount}>{attention.length}</span>}</div><div className={styles.attention}><InstagramIcon /><p>{attention[0] || "Your store details and brand assets are ready for review."}</p></div></section>
        <section><div className={styles.railHeading}><h3>Storefront Preview</h3><button type="button" onClick={() => { setPreviewDevice("desktop"); previewDialog.current?.showModal(); }}>View Full →</button></div><Storefront data={data} logo={logo} banner={banner} /></section>
        <section className={common.security}><ShieldCheckIcon /><div><h3>Tips for a Strong Storefront</h3><ul className={styles.tips}>{["Use high-quality, consistent images", "Tell your unique brand story", "Highlight your best products", "Keep your information up to date", "Add social media links"].map((tip) => <li key={tip}>{tip}</li>)}</ul></div><button type="button" className={common.outlineButton} onClick={() => openInfo("A Strong Storefront", "Use a clear square logo and a wide banner. Share your craftsmanship and values, highlight a few products and collections, and add contact information that buyers can use to reach your business.")}>Learn More<ArrowRightIcon /></button></section>
        <section className={common.support}><ShieldCheckIcon /><div><h3>Need Help?</h3><p>Our team is here to help you set up your store. Get support any time.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Contact Support", "Seller support is not connected yet. Save your store draft and return to this page later.")}>Contact Support<ArrowRightIcon /></button></section>
      </aside>
    </div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="store-info-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><h2 id="store-info-title">{info.title}</h2><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
    <dialog ref={pickerDialog} className={`${common.dialog} ${styles.pickerDialog}`} aria-labelledby="store-picker-title" onClick={(event) => { if (event.target === event.currentTarget) pickerDialog.current?.close(); }}><h2 id="store-picker-title">Featured {picker === "products" ? "Products" : "Collections"}</h2><p>Select up to {picker === "products" ? "6 products from the current catalogue" : "3 collections"} to highlight on your store.</p><input className={styles.pickerSearch} type="search" aria-label={`Search ${picker}`} placeholder={`Search ${picker}...`} value={query} onChange={(event) => setQuery(event.target.value)} /><div className={styles.pickerGrid}>{(picker === "products" ? storeProducts.map((product) => ({ id: product.id, title: product.name, image: productImage(product.id), caption: product.category })) : storeCollections.map((name) => ({ id: name, title: name, image: productImage(collectionProduct(name).id), caption: `${storeProducts.filter((product) => product.category === name).length} products` }))).filter((item) => item.title.toLowerCase().includes(query.toLowerCase())).map((item) => <label key={item.id} data-selected={pickerValues.includes(item.id)}><input type="checkbox" checked={pickerValues.includes(item.id)} disabled={!pickerValues.includes(item.id) && pickerValues.length >= (picker === "products" ? 6 : 3)} onChange={(event) => togglePicked(item.id, event.target.checked)} /><Image src={item.image} alt={item.title} width={180} height={150} sizes="180px" /><strong>{item.title}</strong><span>{item.caption}</span></label>)}</div><div className={styles.pickerActions}><span>{pickerValues.length}/{picker === "products" ? 6 : 3} selected</span><button type="button" className={common.outlineButton} onClick={() => pickerDialog.current?.close()}>Cancel</button><button type="button" className={common.continueButton} onClick={() => { update(picker, pickerValues); pickerDialog.current?.close(); }}>Save Selection</button></div></dialog>
    <dialog ref={previewDialog} className={`${common.dialog} ${styles.previewDialog}`} aria-labelledby="store-preview-title" onClick={(event) => { if (event.target === event.currentTarget) previewDialog.current?.close(); }}><div className={styles.previewHeader}><h2 id="store-preview-title">Storefront Preview</h2><button type="button" aria-label="Close storefront preview" onClick={() => previewDialog.current?.close()}><CloseIcon /></button></div><div className={styles.previewTabs}><button type="button" aria-pressed={previewDevice === "desktop"} onClick={() => setPreviewDevice("desktop")}>Desktop</button><button type="button" aria-pressed={previewDevice === "mobile"} onClick={() => setPreviewDevice("mobile")}>Mobile</button></div><div className={styles.fullPreview} data-device={previewDevice}><Storefront data={data} logo={logo} banner={banner} full /></div></dialog>
  </SellerOnboardingFrame>;
}
