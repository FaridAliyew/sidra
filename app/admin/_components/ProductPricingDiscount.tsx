"use client";

import Image from "next/image";
import { useSellerProfile } from "./SellerSessionBoundary";
import { readLinkedListing, saveLinkedListing, type LinkedListing } from "@/lib/seller-workspace/product-draft-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRightIcon, ChevronDownIcon, CloseIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { PRODUCT_BASIC_KEY, parseProductBasic, productBasicIssues } from "./product-basic-model";
import { parseJewelleryDraft, jewelleryDraftKey, jewelleryReadyKey, jewelleryIssues } from "./product-jewellery-model";
import { inventoryKey, inventoryIssues, parseInventory } from "./product-inventory-model";
import { loadProductMedia, mediaReadiness } from "./product-media-model";
import { pricingKey, parsePricing, pricingCalculations, pricingIssues, recordDraftPrice, vatRates, type ProductPricingData } from "./product-pricing-model";
import { DRAFT_KEY, parseBusinessDraft } from "./business-information-model";
import { CATALOG_KEY, readCatalog } from "./seller-products-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./ProductPricingDiscount.module.css";

type PanelId = "selling" | "cost" | "discount" | "history" | "buyer";

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-product-basic-updated", "sidra-product-jewellery-updated", "sidra-product-inventory-updated", "sidra-product-pricing-updated"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}

function snapshot() {
  try {
    const basic = sessionStorage.getItem(PRODUCT_BASIC_KEY) || "";
    const { id } = parseProductBasic(basic);
    return JSON.stringify({ basic, details: id ? sessionStorage.getItem(jewelleryDraftKey(id)) || "" : "", detailsReady: id ? sessionStorage.getItem(jewelleryReadyKey(id)) || "" : "", inventory: id ? sessionStorage.getItem(inventoryKey(id)) || "" : "", pricing: id ? sessionStorage.getItem(pricingKey(id)) || "" : "", business: localStorage.getItem(DRAFT_KEY) || "", catalog: sessionStorage.getItem(CATALOG_KEY) || "" });
  } catch { return ""; }
}

function subscribeCompact(callback: () => void) {
  const query = window.matchMedia("(max-width: 1023px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function subscribeMobile(callback: () => void) {
  const query = window.matchMedia("(max-width: 600px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function MoneyField({ label, value, onChange, required = false, readOnly = false, placeholder = "0.00" }: { label: string; value: string; onChange?: (value: string) => void; required?: boolean; readOnly?: boolean; placeholder?: string }) {
  return <label className={styles.field}>{label}{required && <b> *</b>}<span className={styles.moneyInput}><span>₺</span><input value={value} onChange={(event) => onChange?.(event.target.value)} inputMode="decimal" required={required} readOnly={readOnly} placeholder={placeholder} maxLength={20} />{readOnly && <span aria-hidden="true">⌑</span>}</span></label>;
}

export function ProductPricingDiscount() {
  const router = useRouter();
  const actor = useSellerProfile();
  const [linked, setLinked] = useState<{actorId:number;draftId:string;listing:LinkedListing}|null>(null);
  const saving = useRef(false);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia("(max-width: 600px)").matches, () => false);
  const compact = useSyncExternalStore(subscribeCompact, () => window.matchMedia("(max-width: 1023px)").matches, () => false);
  const initial = useMemo(() => {
    let saved = { basic: "", details: "", detailsReady: "", inventory: "", pricing: "", business: "", catalog: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Use an empty product pricing form. */ }
    const basic = parseProductBasic(saved.basic);
    const details = parseJewelleryDraft(saved.details, basic.id);
    return { basic, details, data: parsePricing(saved.pricing, basic.id), business: parseBusinessDraft(saved.business), sku: readCatalog(saved.catalog).products.find((product) => product.id === basic.id)?.sku || "", detailsReady: Boolean(saved.detailsReady && saved.detailsReady === JSON.stringify(details) && !jewelleryIssues(details, basic, Boolean(details.certificate)).length), inventoryReady: Boolean(saved.inventory && !inventoryIssues(parseInventory(saved.inventory, basic.id)).length) };
  }, [raw]);
  const { basic } = initial;
  const [edits, setEdits] = useState<ProductPricingData | null>(null);
  const serverPrice = linked?.actorId === actor?.id && linked?.draftId === basic.id ? linked.listing.originalPrice : null;
  const data = edits?.productId === basic.id ? edits : initial.data.price || serverPrice === null ? initial.data : {...initial.data, price:String(serverPrice)};
  const [media, setMedia] = useState<{ owner: string; ready: boolean; images: { id: string; url: string; alt: string }[] }>({ owner: "", ready: false, images: [] });
  const images = media.owner === basic.id ? media.images : [];
  const [imageIndex, setImageIndex] = useState(0);
  const image = images[imageIndex] || images[0];
  const [favorite, setFavorite] = useState(false);
  const [opened, setOpened] = useState<Partial<Record<PanelId, boolean>>>({});
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [now, setNow] = useState(() => Date.now());
  const dialog = useRef<HTMLDialogElement>(null);
  const values = pricingCalculations(data);
  const issues = pricingIssues(data);
  const basicReady = Boolean(basic.id && !productBasicIssues(basic).length);
  const previousReady = basicReady && initial.detailsReady && initial.inventoryReady && media.owner === basic.id && media.ready;
  const steps = ["Basic Info", basic.type === "physical" || basic.type === "custom" ? "Jewellery Details" : "Product Details", "Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"];
  const shortSteps = ["Info", "Details", "Media", "Variants", "Pricing", "Review"];
  const history = data.history.filter((entry) => Date.parse(entry.at) >= now - 10 * 86400000 && Date.parse(entry.at) <= now).slice().reverse();
  const carriedPrice = data.history.filter((entry) => Date.parse(entry.at) <= now - 10 * 86400000).at(-1);
  const recentPrices = [...history, ...(carriedPrice ? [carriedPrice] : [])];
  const lowest = recentPrices.length ? Math.min(...recentPrices.map((entry) => entry.priceCents)) : null;
  const money = (cents: number | null) => cents === null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "TRY", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100).replace("TRY", "₺");
  const dateLabel = (value: string) => value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Select date";
  const campaignReady = data.discountEnabled && !issues.length;

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    loadProductMedia(basic.id).then((assets) => {
      if (cancelled) return;
      const restored = assets.filter((asset) => asset.kind === "image").map((asset) => { const url = URL.createObjectURL(asset.blob); urls.push(url); return { id: asset.id, url, alt: asset.alt || asset.view }; });
      setMedia({ owner: basic.id, ready: mediaReadiness(assets).ready, images: restored });
    }).catch(() => { if (!cancelled) setFeedback("Saved media could not be loaded. Check the Media step before continuing."); });
    return () => { cancelled = true; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [basic.id]);

  useEffect(() => {
    if (!actor?.id || !basic.id) return;
    const controller = new AbortController();
    readLinkedListing(actor.id, basic.id, controller.signal).then((listing) => {
      if (!controller.signal.aborted && listing) setLinked({actorId:actor.id!,draftId:basic.id,listing});
    }).catch((error) => { if (!controller.signal.aborted) setFeedback(error instanceof Error ? error.message : "The server listing could not be read. Your local draft is unchanged."); });
    return () => controller.abort();
  }, [actor?.id, basic.id]);

  function update<K extends keyof ProductPricingData>(key: K, value: ProductPricingData[K]) { setEdits({ ...data, [key]: value }); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  async function saveDraft(continueAfter = false) {
    if (saving.current) { setFeedback("A save is already in progress. Your local draft is retained."); return; }
    if (!basic.id) { setFeedback("Save Basic Info before saving product pricing."); return; }
    if (continueAfter && !previousReady) { setFeedback("Complete Basic Info, Product Details, Media and Variants & Inventory before continuing."); return; }
    if (continueAfter && issues.length) { setFeedback(issues.join(" ")); return; }
    const saved = recordDraftPrice(data);
    // Saving a new regular price can change a future campaign's draft reference.
    if (continueAfter && pricingIssues(saved).length) { setFeedback(pricingIssues(saved).join(" ")); return; }
    try {
      sessionStorage.setItem(pricingKey(basic.id), JSON.stringify(saved));
      setEdits(saved);
      const savedTime = saved.history.at(-1)?.at;
      if (savedTime) setNow((current) => Math.max(current, Date.parse(savedTime)));
      window.dispatchEvent(new Event("sidra-product-pricing-updated"));
      setFeedback("Pricing draft saved in this browser session. The product price and campaign have not been published.");
      saving.current = true;
      try {
        if (!actor?.id) throw new Error("The seller session could not be verified. Your local pricing draft is saved.");
        const listing = await saveLinkedListing(actor.id, basic.id, {name:basic.name,description:basic.shortDescription,originalPrice:Number(saved.price),jewellery:basic.type === "physical" || basic.type === "custom"});
        setLinked({actorId:actor.id,draftId:basic.id,listing});
        setFeedback("Pricing draft saved in this browser session. Product name, description and selling price saved to the server. Discount, tax, cost and history remain local; the product has not been published.");
        if (continueAfter) router.push("/admin/products/new/review-submit");
      } catch (error) {
        setFeedback("Pricing draft saved in this browser session. Server save was not confirmed. " + (error instanceof Error ? error.message : "Refresh and check before retrying."));
      } finally { saving.current = false; }
    } catch { setFeedback("Pricing could not be saved. Please allow browser storage and try again."); }
  }
  function panel(id: PanelId, title: string, subtitle: string, children: ReactNode, optional = false) {
    const open = opened[id] ?? (id === "cost" ? !mobile : id === "history" ? !compact : true);
    return <details className={`${styles.panel} ${id === "buyer" ? styles.buyerPanel : ""}`} open={open}><summary onClick={(event) => { event.preventDefault(); setOpened((current) => ({ ...current, [id]: !open })); }}><span><h2>{title}{optional && <small> (Optional)</small>}</h2>{subtitle && <p>{subtitle}</p>}</span><ChevronDownIcon /></summary><div className={styles.panelBody}>{children}</div></details>;
  }

  const header = <section className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="Diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><nav aria-label="Breadcrumb"><Link href="/admin/products">Products</Link><span>›</span><Link href="/admin/products/new">Edit Product</Link><span>›</span><span>Pricing &amp; Discount</span></nav><h1>Pricing &amp; Discount</h1><p>Set your product price, manage discounts and review pricing rules.</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></section>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.business.tradeName || "Your Business"} review dashboard activeSection="Products" headerContent={header} onNavigate={(title) => openInfo(title, "Save your pricing draft before leaving. This seller section is being prepared page by page.")}>
    <div className={styles.page}>
      <nav className={styles.steps} aria-label="Add product steps"><ol>{steps.map((title, index) => <li key={title} data-current={index === 4}><span>{index + 1}</span>{index < 4 ? <Link href={["/admin/products/new", "/admin/products/new/jewellery-details", "/admin/products/new/media", "/admin/products/new/variants-inventory"][index]}><span>{title}</span><small>{shortSteps[index]}</small></Link> : <button type="button" aria-current={index === 4 ? "step" : undefined} onClick={() => { if (index === 5) saveDraft(true); }}><span>{title}</span><small>{shortSteps[index]}</small></button>}</li>)}</ol></nav>
      <section className={styles.product}><Image src={images[0]?.url || storeProductImages["solitaire-ring"]} alt={images[0]?.alt || "Example product image"} width={115} height={78} unoptimized={Boolean(images[0])} /><div><h2>{basic.name || "Product Name"}<span className={styles.badge}>{basic.status === "archived" ? "Archived" : "● Draft"}</span></h2><p>SKU: {initial.sku || "Not assigned"}<span> · Product ID: {basic.id ? basic.id.slice(0, 12) : "Not saved"}</span></p><p className={styles.category}>Category: {basic.category} › {basic.subcategory}</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Store Preview", "This product is an unpublished draft. The buyer preview shows how the current draft pricing may appear after publishing.")}>View on Store ↗</button></section>
      <div className={styles.columns}><div className={styles.form}>
        {panel("selling", "Selling Price", "Set the regular selling price for this product. Prices are shown inclusive of your selected VAT rate.", <><div className={styles.twoColumns}><MoneyField label="Selling Price (VAT included)" value={data.price} onChange={(value) => update("price", value)} required /><label className={styles.field}>VAT Rate<select value={data.vatRate} onChange={(event) => update("vatRate", Number(event.target.value))}>{vatRates.map((rate) => <option value={rate} key={rate}>{rate}% (KDV)</option>)}</select><small>Price shown to customers includes {data.vatRate}% VAT.</small></label></div><p className={styles.information}>ⓘ The price you set is the final price shown in this preview, inclusive of the selected VAT rate.</p></>)}
        {panel("cost", "Cost & Margin", "", <><div className={styles.costGrid}><MoneyField label="Cost per Item (excl. VAT)" value={data.cost} onChange={(value) => update("cost", value)} /><div className={styles.metrics}><div><small>Gross Profit</small><strong data-negative={values.profit !== null && values.profit < 0}>{money(values.profit)}</strong></div><div><small>Margin</small><strong data-negative={values.margin !== null && values.margin < 0}>{values.margin === null ? "—" : `${values.margin.toFixed(1)}%`}</strong></div></div></div><p className={styles.hint}>Based on regular selling price excluding VAT and item cost. Fees and shipping costs are not included.</p></>, true)}
        <section className={styles.panel}><header className={styles.discountHeader}><div><h2>Discount Campaign <small>(Optional)</small></h2><p>Run a limited-time discount. Review the reference price and campaign dates before publishing.</p></div><label className={styles.toggle}><input type="checkbox" role="switch" checked={data.discountEnabled} aria-label="Enable Discount" onChange={(event) => update("discountEnabled", event.target.checked)} /><span aria-hidden="true" /><small>Enable Discount</small></label></header>{data.discountEnabled ? <div className={styles.panelBody}><div className={styles.discountFields}><MoneyField label="Discounted Price (VAT included)" value={data.discountPrice} onChange={(value) => update("discountPrice", value)} required /><label className={styles.field}>Discount Start Date <b>*</b><input type="datetime-local" value={data.start} onChange={(event) => update("start", event.target.value)} required /></label><label className={styles.field}>Discount End Date <b>*</b><input type="datetime-local" value={data.end} min={data.start || undefined} onChange={(event) => update("end", event.target.value)} required /></label></div><div className={styles.referenceGrid}><div><MoneyField label="10-day low price — draft calculation" value={values.reference.cents === null ? "" : (values.reference.cents / 100).toFixed(2)} readOnly placeholder="No saved history" /><p className={styles.hint}>Calculated from saved draft prices before the campaign start. This field cannot be edited.</p></div><div className={styles.field}>Discount Percentage<div className={styles.percentage}>{values.percentage === null ? "—" : `${values.percentage === 0 ? "<1" : values.percentage}%`}</div></div><div className={styles.notice}><span>ⓘ</span><p>The reference shown here uses saved draft changes. Verified selling-price history is required before publishing a discount.<button type="button" onClick={() => openInfo("Discount Reference Price", "The reference preview uses saved regular draft prices in the ten days before the campaign start, including a price saved earlier that carries into that period. It is not verified sales history. The published reference price must come from the connected pricing service.")}>Learn more →</button></p></div></div>{issues.length > 0 && <p className={styles.validation}>Complete a valid lower price and an end date after the start date.</p>}</div> : <p className={styles.hint}>Enable Discount to set a discounted price and campaign dates.</p>}</section>
        {panel("history", "Price History", "Last 10 days · saved draft changes", <div className={styles.historyGrid}><div className={styles.tableScroll}><table><thead><tr><th>Date &amp; Time</th><th>Price (VAT included)</th><th>Type</th></tr></thead><tbody>{history.map((entry, index) => <tr key={`${entry.at}-${index}`}><td>{new Date(entry.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td><td>{money(entry.priceCents)}</td><td>{index === 0 ? "Regular draft (latest)" : "Regular draft"}</td></tr>)}{!history.length && <tr><td colSpan={3}>No saved draft prices in the last 10 days.</td></tr>}</tbody></table></div><div className={styles.lowest}><strong>Lowest saved draft price in last 10 days</strong><b>{money(lowest)}</b><small>Local draft history</small></div></div>)}
      </div><aside className={styles.rail}>
        {panel("buyer", "Buyer Preview", "How this product may appear to customers during the discount period.", <><div className={styles.buyerMain}><div className={styles.previewImage}><Image src={image?.url || storeProductImages["solitaire-ring"]} alt={image?.alt || "Example diamond ring"} fill unoptimized={Boolean(image)} sizes="(min-width: 1024px) 300px, 100vw" /><button type="button" className={styles.favorite} aria-label={favorite ? "Remove from preview favorites" : "Add to preview favorites"} aria-pressed={favorite} onClick={() => setFavorite(!favorite)}>{favorite ? "♥" : "♡"}</button>{!image && <small>Example image</small>}</div><div className={styles.previewText}>{images.length > 1 && <div className={styles.dots}>{images.slice(0, 6).map((asset, index) => <button key={asset.id} type="button" aria-label={`Preview product image ${index + 1}`} aria-pressed={(images[imageIndex] ? imageIndex : 0) === index} onClick={() => setImageIndex(index)} />)}</div>}<h3>{basic.name || "Product Name"}</h3><div className={styles.previewPrices}>{campaignReady ? <><del>{money(values.beforePrice)}</del><strong>{money(values.discount)}</strong>{values.percentage !== null && <span>{values.percentage === 0 ? "<1" : values.percentage}% OFF</span>}</> : <strong>{money(values.price)}</strong>}</div></div></div><div className={styles.features}><span>◈ {initial.details.purity} {initial.details.metal}</span><span>◈ {initial.details.origin} {initial.details.gemstone}</span>{initial.details.certificate && <span>◈ Certificate provided</span>}</div>{data.discountEnabled && <p className={styles.notice}>ⓘ Crossed-out pricing is a draft preview. Confirm the reference against verified price history before publishing.</p>}</>)}
        {data.discountEnabled && <section className={`${styles.panel} ${styles.campaignPreview}`}><h2>Discount Campaign Preview</h2><p>▣ {dateLabel(data.start)} – {dateLabel(data.end)}{values.days !== null && <small>({values.days} {values.days === 1 ? "day" : "days"})</small>}</p><div className={styles.campaignStatus} data-ready={campaignReady}><strong>{campaignReady ? "Draft details complete" : "Complete campaign details"}</strong><p>{campaignReady ? "Save your draft to keep these settings. The campaign has not been scheduled or published." : "Enter a valid discounted price and campaign dates."}</p></div></section>}
      </aside></div>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}<footer className={styles.actions}><Link href="/admin/products/new/variants-inventory" className={common.outlineButton}>← Back</Link><button type="button" className={common.outlineButton} onClick={() => saveDraft()}>Save Draft</button><button type="button" className={common.continueButton} onClick={() => saveDraft(true)}><span>Continue to Review &amp; Submit</span><small>Continue</small><ArrowRightIcon /></button></footer>
    </div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="pricing-info-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><header className={styles.dialogHeader}><h2 id="pricing-info-title">{info.title}</h2><button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
