"use client";

import Image from "next/image";
import { useSellerProfile } from "./SellerSessionBoundary";
import { saveReviewServerDraft } from "@/lib/seller-workspace/product-review-sync";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon, HelpCircleIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { PRODUCT_BASIC_KEY, parseProductBasic, productTypes } from "./product-basic-model";
import { jewelleryDraftKey, jewelleryReadyKey, parseJewelleryDraft } from "./product-jewellery-model";
import { inventoryKey, parseInventory, variantStock } from "./product-inventory-model";
import { pricingKey, parsePricing, pricingCalculations, pricingIssues, moneyCents } from "./product-pricing-model";
import { loadProductMedia, type ProductMediaAsset } from "./product-media-model";
import { SHIPPING_DRAFT_KEY, parseShippingDraft, rateTypes } from "./shipping-returns-model";
import { DRAFT_KEY, parseBusinessDraft } from "./business-information-model";
import { productReviewKey, parsePublishChoice, productReviewValidation, publishChoiceIssues, type PublishChoice } from "./product-review-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import stepStyle from "./ProductJewelleryDetails.module.css";
import styles from "./ProductReviewSubmit.module.css";

type ReviewMedia = ProductMediaAsset & { url: string };

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-product-basic-updated", "sidra-product-jewellery-updated", "sidra-product-inventory-updated", "sidra-product-pricing-updated", "sidra-product-review-updated"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}

function snapshot() {
  try {
    const basic = sessionStorage.getItem(PRODUCT_BASIC_KEY) || "";
    const { id } = parseProductBasic(basic);
    return JSON.stringify({ basic, details: id ? sessionStorage.getItem(jewelleryDraftKey(id)) || "" : "", detailsProof: id ? sessionStorage.getItem(jewelleryReadyKey(id)) || "" : "", inventory: id ? sessionStorage.getItem(inventoryKey(id)) || "" : "", pricing: id ? sessionStorage.getItem(pricingKey(id)) || "" : "", review: id ? sessionStorage.getItem(productReviewKey(id)) || "" : "", shipping: sessionStorage.getItem(SHIPPING_DRAFT_KEY) || "", business: localStorage.getItem(DRAFT_KEY) || "" });
  } catch { return ""; }
}

function Facts({ values }: { values: [string, string][] }) {
  return <dl className={styles.facts}>{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>;
}

export function ProductReviewSubmit() {
  const actor = useSellerProfile();
  const saving = useRef(false);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const initial = useMemo(() => {
    let saved = { basic: "", details: "", detailsProof: "", inventory: "", pricing: "", review: "", shipping: "", business: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Show missing product sections. */ }
    const basic = parseProductBasic(saved.basic);
    return { basic, details: parseJewelleryDraft(saved.details, basic.id), detailsProof: saved.detailsProof, inventory: parseInventory(saved.inventory, basic.id), pricing: parsePricing(saved.pricing, basic.id), review: parsePublishChoice(saved.review, basic.id), shipping: parseShippingDraft(saved.shipping), shippingSaved: Boolean(saved.shipping), business: parseBusinessDraft(saved.business) };
  }, [raw]);
  const { basic, details, inventory, pricing, shipping } = initial;
  const [media, setMedia] = useState<{ owner: string; loaded: boolean; assets: ReviewMedia[] }>({ owner: "", loaded: false, assets: [] });
  const assets = media.owner === basic.id ? media.assets : [];
  const images = assets.filter((asset) => asset.kind === "image");
  const [mediaId, setMediaId] = useState("");
  const activeMedia = assets.find((asset) => asset.id === mediaId) || images[0];
  const [allVariants, setAllVariants] = useState(false);
  const [edits, setEdits] = useState<PublishChoice | null>(null);
  const choice = edits?.productId === basic.id ? edits : initial.review;
  const [reviewTime] = useState(() => Date.now());
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const mediaDialog = useRef<HTMLDialogElement>(null);
  const validation = productReviewValidation({ ...initial, media: assets, mediaLoaded: media.owner === basic.id && media.loaded });
  const prices = pricingCalculations(pricing);
  const finalReady = validation.ready && !publishChoiceIssues(choice, reviewTime).length;
  const showDiscount = pricing.discountEnabled && !pricingIssues(pricing).length;
  const count = validation.completeCount + (finalReady ? 1 : 0);
  const steps = [...validation.sections.map((section) => section.title), "Review & Submit"];
  const money = (cents: number | null) => cents === null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(cents / 100).replace("TRY", "₺");
  const imageFor = (id: string) => images.find((image) => image.id === id) || images[0];
  const visibleVariants = allVariants ? inventory.variants : inventory.variants.slice(0, 1);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    loadProductMedia(basic.id).then((saved) => {
      if (cancelled) return;
      const restored = saved.map((asset) => { const url = URL.createObjectURL(asset.blob); urls.push(url); return { ...asset, url }; });
      setMedia({ owner: basic.id, loaded: true, assets: restored });
    }).catch(() => { if (!cancelled) { setMedia({ owner: basic.id, loaded: false, assets: [] }); setFeedback("Saved media could not be loaded. Open Media to check your saved files."); } });
    return () => { cancelled = true; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [basic.id]);

  function updateChoice(values: Partial<PublishChoice>) { setEdits({ ...choice, ...values, productId: basic.id }); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function saveLocalDraft() {
    if (!basic.id) { setFeedback("Save Basic Info first, then return to review your product."); return false; }
    try {
      sessionStorage.setItem(productReviewKey(basic.id), JSON.stringify(choice));
      window.dispatchEvent(new Event("sidra-product-review-updated"));
      setFeedback("Review and publish preferences saved in this browser session. Your product remains unpublished.");
      return true;
    } catch { setFeedback("The review draft could not be saved. Allow browser storage and try again."); return false; }
  }
  async function syncServerDraft() {
    if (!actor?.id) throw new Error("The seller session could not be verified. Your local review draft is saved.");
    const result = await saveReviewServerDraft(actor.id, basic, pricing.price, details, inventory);
    const message = "Server listing #" + result.listingId + ": saved " + result.confirmed.join(", ") + ". "
      + (result.gaps.length ? "Some fields remain local: " + result.gaps.join(" ") + " " : "")
      + "Media, certificates, other unmapped basic fields, discounts and shipping settings are not confirmed by this save. The product has not been submitted or published.";
    setFeedback(message);
    return message;
  }
  async function saveDraft() {
    if (saving.current || !saveLocalDraft()) return;
    saving.current = true;
    try { await syncServerDraft(); }
    catch (error) { setFeedback("Review draft saved locally. Server saving was not fully confirmed. " + (error instanceof Error ? error.message : "Check the server record before retrying.")); }
    finally { saving.current = false; }
  }
  async function submit() {
    if (saving.current) return;
    if (choice.mode === "draft") { await saveDraft(); return; }
    if (!validation.ready) { setFeedback(basic.status === "archived" ? "Change this product from Archived to Draft in Basic Info before submitting." : "Complete the missing required information shown above before submitting."); return; }
    const errors = publishChoiceIssues(choice);
    if (errors.length) { setFeedback(errors.join(" ")); return; }
    if (!saveLocalDraft()) return;
    saving.current = true;
    try {
      const message = await syncServerDraft();
      openInfo("Server Draft Saved", message + " Public media upload and the remaining field mappings must be completed before this reviewed product can be submitted. Scheduling has no documented request in the reviewed contract.");
    } catch (error) { setFeedback("Review draft saved locally. Submission did not run. " + (error instanceof Error ? error.message : "Server saving was not confirmed.")); }
    finally { saving.current = false; }
  }
  function reviewCard(index: number, description: string, children: ReactNode) {
    const section = validation.sections[index];
    const complete = !section.issues.length;
    return <section className={styles.reviewCard}><header><span className={styles.statusIcon} data-ready={complete}>{complete ? <CheckIcon /> : "!"}</span><div><h3>{section.title}</h3><p>{description}</p></div><Link href={section.href} className={common.outlineButton}>✎ Edit</Link></header><div className={styles.cardBody}>{children}</div>{!complete && <ul className={styles.missing}>{section.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}</section>;
  }
  function previewMedia(asset: ReviewMedia) { setMediaId(asset.id); mediaDialog.current?.showModal(); }

  const header = <section className={base.hero}><Image src={hero} alt="Diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><Link href="/admin/products">← Back to Products</Link><h1>Add Product</h1><p>Review your product details before publishing.<br />Make sure all information is accurate and complete.</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></section>;
  const footer = <footer className={base.footer}><Link href="/">SIDRA<span>JEWELLERY LIVES FURTHER</span></Link><nav aria-label="Product review footer">{["Help", "Terms", "Privacy", "Contact"].map((title) => <button type="button" key={title} onClick={() => openInfo(title, "Save your review draft before leaving. Seller support and policies will be available before seller services open.")}>{title}</button>)}</nav></footer>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.business.tradeName || "Atelier Nova"} dashboard activeSection="Products" messageCount={4} headerContent={header} footerContent={footer} onNavigate={(title) => openInfo(title, "Save your review draft before leaving. This seller section is being prepared page by page.")}>
    <nav className={stepStyle.steps} aria-label="Add product steps"><ol>{steps.map((title, index) => <li key={title} data-current={index === 5} data-complete={index < 5 && !validation.sections[index].issues.length}>{index < 5 ? <Link href={validation.sections[index].href}><span>{validation.sections[index].issues.length ? index + 1 : <CheckIcon />}</span><span><small>{index + 1}</small>{title}</span></Link> : <button type="button" aria-current="step"><span>6</span><span><small>6</small>{title}</span></button>}</li>)}</ol></nav>
    <div className={`${base.columns} ${styles.columns}`}><div className={styles.main}>
      <section className={base.panel}><h2>Product Information Review</h2><p className={base.description}>Please review all details before publishing. You can go back and edit any section if needed.</p><div className={styles.reviewCards}>
        {reviewCard(0, "Product type, category, name and description", <div className={styles.basicReview}><Image src={images[0]?.url || storeProductImages["solitaire-ring"]} alt={images[0]?.alt || "Example ring"} width={130} height={90} unoptimized={Boolean(images[0])} /><div><h4>{basic.name || "Product Name"}</h4><p>{basic.shortDescription || "No short description saved."}</p></div><Facts values={[["Product Type", productTypes.find((type) => type.id === basic.type)?.title || "—"], ["Category", `${basic.category} → ${basic.subcategory}`], ["Product Status", basic.status === "archived" ? "Archived" : "Draft"]]} /></div>)}
        {reviewCard(1, "Metal, stone, dimensions and certification", <div className={styles.detailsReview}><Image src={images.find((image) => image.view === "Macro / Close-up")?.url || images[0]?.url || storeProductImages["solitaire-ring"]} alt="Product detail" width={115} height={100} unoptimized={Boolean(images[0])} />{basic.type === "physical" || basic.type === "custom" ? <><Facts values={[["Metal", `${details.purity} ${details.metal}`], ["Main Stone", details.gemstone === "None" ? "None" : `${details.origin} ${details.gemstone}`], ["Carat Weight", details.gemstone === "None" ? "—" : details.carats ? `${details.carats} ct` : "—"], ["Shape", details.gemstone === "None" ? "—" : details.shape]]} /><Facts values={[["Color Grade", details.gemstone === "Diamond" ? details.color : "—"], ["Clarity Grade", details.gemstone === "Diamond" ? details.clarity : "—"], ["Band Width", details.width ? `${details.width} mm` : "—"], ["Certification", details.certificate ? `${details.agency} ${details.certificateNumber} (provided)` : "Not provided"]]} /></> : <p className={styles.muted}>Jewellery specifications are not required for this product type. {details.care}</p>}</div>)}
        {reviewCard(2, "Images, videos and 3D models", <><div className={styles.gallery}>{images.slice(0, 5).map((asset) => <button type="button" key={asset.id} onClick={() => previewMedia(asset)} aria-label={`Preview ${asset.name}`}><Image src={asset.url} alt={asset.alt || asset.view} width={120} height={105} unoptimized /></button>)}{assets.length > 5 && <Link href="/admin/products/new/media" className={styles.moreMedia}><strong>+{assets.length - 5}</strong><small>more</small></Link>}{!images.length && <p className={styles.muted}>No saved product images.</p>}</div><p className={styles.muted}>{images.length} images · {assets.filter((asset) => asset.kind === "video").length} videos · {assets.filter((asset) => asset.kind === "model").length} 3D models</p></>)}
        {reviewCard(3, "Product variants, SKU and stock levels", <><div className={styles.tableScroll}><table><thead><tr>{["Variant", "SKU", "Metal / Stone", "Size", "Price", "Stock"].map((title) => <th key={title}>{title}</th>)}</tr></thead><tbody>{visibleVariants.map((variant) => { const image = imageFor(variant.imageId); return <tr key={variant.id}><td><span className={styles.variantCell}><Image src={image?.url || storeProductImages["solitaire-ring"]} alt="" width={35} height={35} unoptimized={Boolean(image)} />{variant.values[0] || "Default"}</span></td><td>{variant.sku}</td><td>{variant.values.slice(1).join(" · ") || `${details.metal} · ${details.gemstone}`}</td><td>{variant.values[0] || "—"}</td><td>{money(variant.price ? moneyCents(variant.price) : prices.price)}</td><td>{inventory.tracking ? variantStock(variant).available : "Not tracked"}</td></tr>; })}{!visibleVariants.length && <tr><td colSpan={6}>No saved variants.</td></tr>}</tbody></table></div>{inventory.variants.length > 1 && <button type="button" className={styles.textButton} onClick={() => setAllVariants(!allVariants)}>{allVariants ? "Show less" : `View all ${inventory.variants.length} variants`} →</button>}</>)}
        {reviewCard(4, "Pricing, tax settings and shipping details", <div className={styles.pricingReview}><Facts values={[["Selling Price", money(prices.price)], ["Discounted Price", pricing.discountEnabled ? money(prices.discount) : "No campaign"], ["Cost per Item", money(prices.cost)], ["Profit Margin", prices.margin === null ? "—" : `${prices.margin.toFixed(1)}%`]]} /><div><Facts values={[["Tax Settings", `VAT ${pricing.vatRate}% included`], ["Shipping Profile", validation.shippingRequired ? initial.shippingSaved ? rateTypes.find((rate) => rate.id === shipping.rateType)?.title || "Not configured" : "Not configured" : "Digital delivery"], ["Fulfillment Location", validation.shippingRequired && initial.shippingSaved ? shipping.fulfillment.name || "Not configured" : "—"], ["Shipping Zones", validation.shippingRequired && initial.shippingSaved ? shipping.zones.filter((zone) => zone.enabled).map((zone) => zone.name).join(", ") : "—"]]} />{validation.shippingRequired && <Link className={styles.textButton} href="/admin/onboarding/shipping-returns">Edit shipping settings →</Link>}</div></div>)}
      </div></section>
      <section className={base.panel}><h2>Validation &amp; Recommendations</h2><p className={base.description}>{validation.ready ? "Your saved product information is complete. Review the status below." : "Complete the missing information before submitting your product."}</p><div className={styles.validationRow} data-tone={validation.ready ? "success" : "warning"}><span>{validation.ready ? <CheckIcon /> : "!"}</span><div><strong>{validation.ready ? "All required information is complete" : basic.status === "archived" ? "This product is archived" : "Required information is missing"}</strong><p>{validation.ready ? "Your draft is ready for the publishing service." : "Use the Edit links above to complete the required sections."}</p></div></div>{validation.recommendations.map((item, index) => <div key={item.title} className={styles.validationRow} data-tone={index === 0 ? "info" : "warning"}><span>ⓘ</span><div><strong>{item.title} (optional)</strong><p>{item.description}</p></div><Link href={item.href} className={common.outlineButton}>{item.action}</Link></div>)}</section>
      <section className={base.panel}><h2>Publish Product</h2><p className={base.description}>Choose how you want to publish this product.</p><fieldset className={styles.publishOptions}><legend className={base.srOnly}>Publish choice</legend>{([{ mode: "now", title: "Publish Now", description: "Make this product live on your store immediately." }, { mode: "schedule", title: "Schedule Publish", description: "Set a date and time to publish later." }, { mode: "draft", title: "Save as Draft", description: "Keep as draft and publish it later." }] as const).map((option) => <label key={option.mode} data-selected={choice.mode === option.mode}><input type="radio" name="product-publish-mode" checked={choice.mode === option.mode} onChange={() => updateChoice({ mode: option.mode })} /><span><strong>{option.title}</strong><small>{option.description}</small></span></label>)}</fieldset>{choice.mode === "schedule" && <label className={styles.scheduleField}>Publish date and time<input type="datetime-local" required value={choice.schedule} onChange={(event) => updateChoice({ schedule: event.target.value })} /><small>Uses your browser’s local time. Scheduling takes effect once the publishing service is connected.</small></label>}</section>
      {feedback && <p className={base.feedback} role="status">{feedback}</p>}<footer className={`${base.actions} ${styles.actions}`}><Link href="/admin/products/new/pricing-discount" className={common.outlineButton}>← Back to Pricing &amp; Shipping</Link><div><button type="button" className={common.outlineButton} onClick={saveDraft}>Save Draft</button><button type="button" className={common.continueButton} onClick={submit}>{choice.mode === "draft" ? "Save as Draft" : choice.mode === "schedule" ? "Submit & Schedule" : "Submit & Publish"}<ArrowRightIcon /></button></div></footer>
    </div><aside className={base.rail}><section className={base.panel}><h2>Listing Readiness</h2><div className={base.readiness}><div className={base.donut} role="img" aria-label={`${count} of 6 sections complete`} style={{ background: `conic-gradient(#22aa78 ${count * 60}deg, #e9eee9 0deg)` }}><span>{count}/6</span></div><p>{finalReady ? "All required steps are complete. Review your publish choice." : validation.ready ? "Choose a valid publish date to complete your review." : "Complete all required product steps."}</p></div><ul className={base.checklist}>{steps.map((title, index) => <li key={title} data-complete={index === 5 ? finalReady : !validation.sections[index].issues.length}><span>{(index === 5 ? finalReady : !validation.sections[index].issues.length) ? <CheckIcon /> : ""}</span>{title}</li>)}</ul></section>
      <section className={`${base.panel} ${styles.preview}`}><header className={styles.previewHeader}><h2>Product Preview</h2><span className={styles.badge} data-ready={validation.ready}>{validation.ready ? "Draft complete" : "Draft"}</span></header><div className={styles.previewImage}>{activeMedia?.kind === "video" ? <video controls preload="metadata" src={activeMedia.url} /> : <Image src={activeMedia?.kind === "image" ? activeMedia.url : storeProductImages["solitaire-ring"]} alt={activeMedia?.alt || "Example product image"} fill unoptimized={activeMedia?.kind === "image"} sizes="(min-width: 1024px) 300px, 100vw" />}{images.length > 1 && <div className={styles.carousel}><button type="button" aria-label="Previous image" onClick={() => setMediaId(images[(images.findIndex((image) => image.id === activeMedia?.id) - 1 + images.length) % images.length].id)}>‹</button><button type="button" aria-label="Next image" onClick={() => setMediaId(images[(images.findIndex((image) => image.id === activeMedia?.id) + 1) % images.length].id)}>›</button></div>}{!activeMedia && <small>Example image</small>}</div><div className={styles.thumbnails}>{assets.filter((asset) => asset.kind !== "model").map((asset) => <button type="button" key={asset.id} aria-label={`Select ${asset.name}`} aria-pressed={activeMedia?.id === asset.id} onClick={() => setMediaId(asset.id)}>{asset.kind === "image" ? <Image src={asset.url} alt="" width={42} height={42} unoptimized /> : "▶"}</button>)}</div><h3>{basic.name || "Product Name"}</h3><p>{basic.shortDescription || "No description saved."}</p><div className={styles.previewPrice}><strong>{money(showDiscount ? prices.discount : prices.price)}</strong>{showDiscount && <><del>{money(prices.beforePrice)}</del>{prices.percentage !== null && <span>{prices.percentage === 0 ? "<1" : prices.percentage}% OFF</span>}</>}</div></section>
      <section className={base.panel}><h2>Publish Status</h2><Facts values={[["Status", basic.status === "archived" ? "Archived" : validation.ready ? "Ready for submission" : "Incomplete draft"], ["Visibility", choice.mode === "draft" ? "Private draft" : "Public (planned)"], ["Publish Date", choice.mode === "draft" ? "Not set" : choice.mode === "schedule" ? choice.schedule ? choice.schedule.replace("T", " ") : "Choose date" : "Immediately (requested)"], ["Sales Channels", "Sidra Marketplace (planned)"]]} /><button type="button" className={styles.textButton} onClick={() => openInfo("Store Preview", "The product is still unpublished. This page previews the saved draft; the publishing service is not connected yet.")}>View on Store →</button></section>
      <section className={base.panel}><h2>Validation Summary</h2><Facts values={[["Required sections", `${validation.completeCount}/5 complete`], ["Recommended", `${validation.recommendations.length} suggestions`], ["Optional fields", `${validation.optionalComplete}/3 complete`]]} /></section><section className={`${base.panel} ${base.help}`}><HelpCircleIcon /><div><h2>Need Help?</h2><p>Review your information and use Edit to make changes before publishing.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Product Review Help", "Review each saved section and complete any missing information. Optional recommendations do not block submission. You can save the review and return later. Publishing and scheduling will be available when seller services are connected.")}>View Help Center<ArrowRightIcon /></button></section></aside></div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="product-review-info-title"><header className={styles.dialogHeader}><h2 id="product-review-info-title">{info.title}</h2><button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
    <dialog ref={mediaDialog} className={styles.mediaDialog} aria-label="Review product image"><button type="button" aria-label="Close image preview" onClick={() => mediaDialog.current?.close()}><CloseIcon /></button>{activeMedia?.kind === "image" && <Image src={activeMedia.url} alt={activeMedia.alt || activeMedia.view} width={1000} height={1000} unoptimized />}</dialog>
  </SellerOnboardingFrame>;
}
