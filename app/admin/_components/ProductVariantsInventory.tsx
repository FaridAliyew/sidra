"use client";

import Image from "next/image";
import { useSellerProfile } from "./SellerSessionBoundary";
import { readLinkedListing, saveLinkedInventory } from "@/lib/seller-workspace/product-draft-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, BagIcon, CheckIcon, CloseIcon, GridIcon, HelpCircleIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { parseProductBasic, productBasicIssues, PRODUCT_BASIC_KEY } from "./product-basic-model";
import { jewelleryDraftKey, jewelleryReadyKey, parseJewelleryDraft, jewelleryIssues } from "./product-jewellery-model";
import { loadProductMedia, mediaReadiness } from "./product-media-model";
import { DRAFT_KEY, parseBusinessDraft, phoneCountries } from "./business-information-model";
import { CATALOG_KEY, readCatalog } from "./seller-products-model";
import { emptyInventory, emptyStock, generateInventory, inventoryIssues, inventoryKey, inventorySummary, optionCombinations, parseInventory, variantStock, type InventoryVariant, type ProductInventoryData } from "./product-inventory-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import stepStyle from "./ProductJewelleryDetails.module.css";
import styles from "./ProductVariantsInventory.module.css";

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-product-basic-updated", "sidra-product-jewellery-updated", "sidra-product-inventory-updated"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}

function snapshot() {
  try {
    const basic = sessionStorage.getItem(PRODUCT_BASIC_KEY) || "";
    const { id } = parseProductBasic(basic);
    return JSON.stringify({ basic, details: id ? sessionStorage.getItem(jewelleryDraftKey(id)) || "" : "", ready: id ? sessionStorage.getItem(jewelleryReadyKey(id)) || "" : "", inventory: id ? sessionStorage.getItem(inventoryKey(id)) || "" : "", business: localStorage.getItem(DRAFT_KEY) || "", catalog: sessionStorage.getItem(CATALOG_KEY) || "" });
  } catch { return ""; }
}

type Media = { owner: string; ready: boolean; loaded: boolean; images: { id: string; url: string; alt: string }[] };

export function ProductVariantsInventory() {
  const router = useRouter();
  const actor = useSellerProfile();
  const saving = useRef(false);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const initial = useMemo(() => {
    let saved = { basic: "", details: "", ready: "", inventory: "", business: "", catalog: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Use a new inventory draft. */ }
    const basic = parseProductBasic(saved.basic);
    const details = parseJewelleryDraft(saved.details, basic.id);
    const business = parseBusinessDraft(saved.business);
    const fallback = emptyInventory(basic.id, basic.category === "Rings");
    fallback.weight = details.weight;
    const branches = business.branches.filter((branch) => branch.name.trim());
    if (branches.length) fallback.locations = branches.slice(0, 10).map((branch) => ({ id: branch.key, name: branch.name, description: branch.address }));
    const inventory = parseInventory(saved.inventory, basic.id, fallback);
    return { basic, details, inventory, business, sku: readCatalog(saved.catalog).products.find((product) => product.id === basic.id)?.sku || `PRODUCT-${basic.id.slice(0, 6)}`, detailsReady: Boolean(saved.ready && saved.ready === JSON.stringify(details) && !jewelleryIssues(details, basic, Boolean(details.certificate)).length) };
  }, [raw]);
  const { basic } = initial;
  const [edits, setEdits] = useState<ProductInventoryData | null>(null);
  const data = edits?.productId === basic.id ? edits : initial.inventory;
  const [media, setMedia] = useState<Media>({ owner: "", ready: false, loaded: false, images: [] });
  const images = media.owner === basic.id ? media.images : [];
  const mediaReady = media.owner === basic.id && media.ready;
  const [selection, setSelection] = useState<string[]>([]);
  const selected = data.variants.filter((variant) => selection.includes(variant.id));
  const [filter, setFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [optionEdit, setOptionEdit] = useState({ id: "", name: "", values: "" });
  const [optionError, setOptionError] = useState("");
  const [variantId, setVariantId] = useState("");
  const activeVariant = data.variants.find((variant) => variant.id === variantId);
  const [bulk, setBulk] = useState({ action: "price", value: "", location: "" });
  const [bulkError, setBulkError] = useState("");
  const [newLocation, setNewLocation] = useState({ name: "", description: "" });
  const [locationError, setLocationError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const optionDialog = useRef<HTMLDialogElement>(null);
  const variantDialog = useRef<HTMLDialogElement>(null);
  const bulkDialog = useRef<HTMLDialogElement>(null);
  const locationDialog = useRef<HTMLDialogElement>(null);
  const basicReady = Boolean(basic.id && !productBasicIssues(basic).length);
  const issues = inventoryIssues(data);
  const completed = [basicReady, initial.detailsReady, mediaReady, !issues.length, false, false];
  const readyCount = completed.filter(Boolean).length;
  const summary = inventorySummary(data);
  const lowStock = data.tracking ? data.variants.filter((variant) => { const { available } = variantStock(variant); return available > 0 && available <= data.threshold; }) : [];
  const rows = filter === "low" ? lowStock : filter === "out" ? data.variants.filter((variant) => variantStock(variant).available === 0) : data.variants;
  const steps = ["Basic Info", basic.type === "physical" || basic.type === "custom" ? "Jewellery Details" : "Product Details", "Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"];
  const imageFor = (variant?: InventoryVariant) => images.find((image) => image.id === variant?.imageId) || images[0];

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    loadProductMedia(basic.id).then((assets) => {
      if (cancelled) return;
      const restored = assets.filter((asset) => asset.kind === "image").map((asset) => { const url = URL.createObjectURL(asset.blob); urls.push(url); return { id: asset.id, url, alt: asset.alt || asset.view }; });
      setMedia({ owner: basic.id, ready: mediaReadiness(assets).ready, loaded: true, images: restored });
    }).catch(() => { if (!cancelled) { setMedia({ owner: basic.id, ready: false, loaded: true, images: [] }); setFeedback("Saved media could not be loaded. Return to Media and check your saved images."); } });
    return () => { cancelled = true; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [basic.id]);

  useEffect(() => {
    if (!actor?.id || !basic.id) return;
    const controller = new AbortController();
    readLinkedListing(actor.id, basic.id, controller.signal).then((listing) => {
      if (!controller.signal.aborted && listing) setFeedback(Array.isArray(listing.skus) ? listing.skus.length + " server SKUs returned. Local warehouse allocation, reserved and incoming quantities have not been replaced." : "Linked server listing read. Local warehouse allocation, reserved and incoming quantities are unchanged.");
    }).catch((error) => { if (!controller.signal.aborted) setFeedback(error instanceof Error ? error.message : "Server inventory could not be read. The local draft is unchanged."); });
    return () => controller.abort();
  }, [actor?.id, basic.id]);

  function update<K extends keyof ProductInventoryData>(key: K, value: ProductInventoryData[K]) { setEdits({ ...data, [key]: value }); setFeedback(""); }
  function updateVariant(id: string, values: Partial<InventoryVariant>) { update("variants", data.variants.map((variant) => variant.id === id ? { ...variant, ...values } : variant)); }
  function setStock(id: string, location: string, field: "onHand" | "incoming", value: string) {
    if (!/^\d{0,7}$/.test(value)) return;
    const quantity = Number(value);
    if (quantity > 1000000) return;
    const variant = data.variants.find((item) => item.id === id);
    if (!variant) return;
    const stock = variant.stock[location] || emptyStock();
    if (field === "onHand" && quantity < stock.reserved) { setFeedback("On-hand stock cannot be lower than its reserved quantity."); return; }
    updateVariant(id, { stock: { ...variant.stock, [location]: { ...stock, [field]: quantity } } });
  }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function editOption(id = "") {
    const option = data.options.find((item) => item.id === id);
    setOptionEdit({ id, name: option?.name || "", values: option?.values.join(", ") || "" });
    setOptionError(""); optionDialog.current?.showModal();
  }
  function saveOption(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = optionEdit.name.trim();
    const values = [...new Map(optionEdit.values.split(/[,\n]/).map((value) => value.trim()).filter(Boolean).map((value) => [value.toLowerCase(), value])).values()];
    if (!name || !values.length || values.length > 20 || values.some((value) => value.length > 40) || data.options.some((option) => option.id !== optionEdit.id && option.name.toLowerCase() === name.toLowerCase())) { setOptionError("Use a unique option name and 1–20 values, with up to 40 characters per value."); return; }
    const option = { id: optionEdit.id || crypto.randomUUID(), name, values };
    const options = optionEdit.id ? data.options.map((item) => item.id === optionEdit.id ? option : item) : [...data.options, option];
    if (options.length > 3) { setOptionError("You can add up to three options."); return; }
    update("options", options); optionDialog.current?.close();
  }
  function generate() {
    const generated = generateInventory(data, initial.sku);
    if (generated.error) { setFeedback(generated.error); return; }
    update("variants", generated.variants); setSelection([]);
    setFeedback(`${generated.variants.length} combinations generated. Existing variant details and stock have been preserved.`);
  }
  async function saveDraft(continueAfter = false, destination = "/admin/products/new/pricing-discount") {
    if (saving.current) { setFeedback("A server save is already in progress. Local inventory is retained."); return; }
    if (!basic.id) { setFeedback("Save Basic Info before saving variants and inventory."); return; }
    if (continueAfter && (!basicReady || !initial.detailsReady || !mediaReady)) { setFeedback("Complete Basic Info, Jewellery / Product Details and Media before continuing."); return; }
    if (continueAfter && issues.length) { setFeedback(issues.join(" ")); return; }
    try {
      sessionStorage.setItem(inventoryKey(basic.id), JSON.stringify(data));
      window.dispatchEvent(new Event("sidra-product-inventory-updated"));
      setFeedback("Variants and inventory saved in this browser session.");
      saving.current = true;
      try {
        if (!actor?.id) throw new Error("The seller session could not be verified. The local inventory draft is saved.");
        const result = await saveLinkedInventory(actor.id, basic.id, data);
        if (!result) {
          setFeedback("Variants and inventory saved in this browser session. Server saving is deferred until Pricing creates a linked listing.");
          if (continueAfter) router.push(destination);
        } else {
          setFeedback("Variants and inventory saved in this browser session. Server SKUs created: " + result.createdSkus + "; exact existing SKUs matched: " + result.matchedSkus + ". Warehouse allocation, reserved/incoming, barcode and other unsupported settings remain local." + (result.gaps.length ? " " + result.gaps.join(" ") : ""));
          if (continueAfter && !result.gaps.length) router.push(destination);
        }
      } catch (error) {
        setFeedback("Variants and inventory saved in this browser session. Server save is not confirmed. " + (error instanceof Error ? error.message : "Reread the linked listing before retrying."));
      } finally { saving.current = false; }
    } catch { setFeedback("Unable to save inventory. Please allow browser storage and try again."); }
  }
  function applyBulk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected.length) { setBulkError("Select variants first."); return; }
    if (bulk.action === "price" && bulk.value && (!/^\d+(\.\d{1,2})?$/.test(bulk.value) || Number(bulk.value) <= 0 || Number(bulk.value) > 10000000)) { setBulkError("Enter a positive price with up to two decimal places, or leave it blank to inherit the base price."); return; }
    if (bulk.action === "stock" && (!/^\d+$/.test(bulk.value) || Number(bulk.value) > 1000000 || !data.locations.some((location) => location.id === bulk.location) || selected.some((variant) => Number(bulk.value) < (variant.stock[bulk.location]?.reserved || 0)))) { setBulkError("Enter a whole stock quantity from 0 to 1000000 that covers existing reservations."); return; }
    update("variants", data.variants.flatMap((variant) => {
      if (!selection.includes(variant.id)) return [variant];
      if (bulk.action === "delete") return [];
      if (bulk.action === "price") return [{ ...variant, price: bulk.value }];
      if (bulk.action === "barcode") return [{ ...variant, barcode: "" }];
      return [{ ...variant, stock: { ...variant.stock, [bulk.location]: { ...(variant.stock[bulk.location] || emptyStock()), onHand: Number(bulk.value) } } }];
    }));
    if (bulk.action === "delete") setSelection([]);
    bulkDialog.current?.close();
  }
  function addLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newLocation.name.trim();
    if (!name || data.locations.some((location) => location.name.toLowerCase() === name.toLowerCase()) || data.locations.length >= 10) { setLocationError("Choose a unique location name. You can have up to 10 locations."); return; }
    const location = { id: crypto.randomUUID(), name, description: newLocation.description.trim() };
    setEdits({ ...data, locations: [...data.locations, location], variants: data.variants.map((variant) => ({ ...variant, stock: { ...variant.stock, [location.id]: emptyStock() } })) });
    locationDialog.current?.close();
  }
  function showVariant(id: string) { setVariantId(id); variantDialog.current?.showModal(); }
  function stockStatus(variant: InventoryVariant) { const { available } = variantStock(variant); return !data.tracking ? "Not tracked" : available <= 0 ? "Out of Stock" : available <= data.threshold ? "Low Stock" : "In Stock"; }
  function selectAll() { const all = rows.length > 0 && rows.every((row) => selection.includes(row.id)); setSelection(all ? selection.filter((id) => !rows.some((row) => row.id === id)) : [...new Set([...selection, ...rows.map((row) => row.id)])]); }

  const header = <section className={base.hero}><Image src={hero} alt="Diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><Link href="/admin/products">← Back to Products</Link><h1>Add Product</h1><p>Set up product variants and inventory. Manage options like size, metal and stone, and track your stock.</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></section>;
  const footer = <footer className={base.footer}><Link href="/">SIDRA<span>JEWELLERY LIVES FURTHER</span></Link><nav aria-label="Inventory footer">{["Help", "Terms", "Privacy", "Contact"].map((title) => <button type="button" key={title} onClick={() => openInfo(title, "Save your draft before leaving. Seller support and policies will be available before seller services open.")}>{title}</button>)}</nav></footer>;
  const preview = imageFor(activeVariant);

  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.business.tradeName || "Atelier Nova"} dashboard activeSection="Products" messageCount={4} headerContent={header} footerContent={footer} onNavigate={(title) => openInfo(title, "Save your inventory draft before leaving. This seller section is being prepared page by page.")}>
    <nav className={stepStyle.steps} aria-label="Add product steps"><ol>{steps.map((title, index) => <li key={title} data-current={index === 3} data-complete={completed[index]}>{index < 3 ? <Link href={["/admin/products/new", "/admin/products/new/jewellery-details", "/admin/products/new/media"][index]}><span>{completed[index] ? <CheckIcon /> : index + 1}</span><span><small>{index + 1}</small>{title}</span></Link> : <button type="button" aria-current={index === 3 ? "step" : undefined} onClick={() => { if (index === 4) saveDraft(true); else if (index === 5) saveDraft(true, "/admin/products/new/review-submit"); }}><span>{index === 3 ? "4" : ""}</span><span><small>{index + 1}</small>{title}</span></button>}</li>)}</ol></nav>
    <div className={`${base.columns} ${styles.columns}`}><div className={styles.main}>
      <section className={base.panel}><header className={styles.sectionHeading}><div><h2>Variant Options</h2><p className={base.description}>Add the options that define your product. Customers will be able to select these options on the product page.</p></div><button type="button" className={common.outlineButton} onClick={generate}><GridIcon />Generate Combinations</button></header><div className={styles.options}>{data.options.map((option) => <div className={styles.optionRow} key={option.id}><button type="button" className={styles.optionName} onClick={() => editOption(option.id)}>{option.name}<b> *</b><HelpCircleIcon /></button><div className={styles.chips}>{option.values.map((value) => <button type="button" key={value} onClick={() => editOption(option.id)}>{value}</button>)}<button type="button" className={styles.addChip} onClick={() => editOption(option.id)}>+ Add option</button></div><button type="button" className={styles.removeOption} aria-label={`Remove ${option.name} option`} onClick={() => update("options", data.options.filter((item) => item.id !== option.id))}><CloseIcon /></button></div>)}</div>{data.options.length < 3 && <button type="button" className={styles.textButton} onClick={() => editOption()}>+ Add variant option</button>}<p className={styles.hint}>{data.options.length ? `${optionCombinations(data.options).length || "More than 100 or incomplete"} possible combinations. Generate up to 100, then remove any combinations you do not sell.` : "Generate one default variant, or add up to three option groups."}</p></section>
      <section className={base.panel} id="inventory-variants"><header className={styles.sectionHeading}><div><h2>Variants ({data.variants.length} combinations)</h2><p className={base.description}>Manage variant details, SKU, inventory and pricing. Each combination will appear as a separate product variant.</p></div><div className={styles.tableActions}><select aria-label="Filter variants" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All variants</option><option value="low">Low stock</option><option value="out">Out of stock</option></select><button type="button" className={common.outlineButton} disabled={!selected.length} onClick={() => { setBulk({ action: "price", value: "", location: data.locations[0]?.id || "" }); setBulkError(""); bulkDialog.current?.showModal(); }}>Bulk Actions ({selected.length})⌄</button></div></header><div className={styles.tableScroll}><table className={styles.variantTable}><thead><tr><th><input type="checkbox" aria-label="Select all visible variants" checked={rows.length > 0 && rows.every((row) => selection.includes(row.id))} onChange={selectAll} /></th>{["Image", "Variant Combination", "SKU", "Barcode", "Price Override (optional)", "On Hand", "Available", "Reserved", "Incoming", "Status", "Actions"].map((title) => <th key={title}>{title}</th>)}</tr></thead><tbody>{rows.map((variant) => { const stock = variantStock(variant); const image = imageFor(variant); return <tr key={variant.id}><td><input type="checkbox" aria-label={`Select ${variant.sku}`} checked={selection.includes(variant.id)} onChange={(event) => setSelection(event.target.checked ? [...selection, variant.id] : selection.filter((id) => id !== variant.id))} /></td><td><button type="button" className={styles.variantImage} aria-label={`Choose image for ${variant.sku}`} onClick={() => showVariant(variant.id)}><Image src={image?.url || storeProductImages["solitaire-ring"]} alt={image?.alt || "Example ring"} width={42} height={42} unoptimized={Boolean(image)} /></button></td><td><strong>{variant.values[0] || "Default variant"}</strong><small>{variant.values.slice(1).join(" · ")}</small></td><td><input aria-label={`SKU for ${variant.values.join(" / ") || "default variant"}`} value={variant.sku} maxLength={60} onChange={(event) => updateVariant(variant.id, { sku: event.target.value })} /></td><td><input aria-label={`Barcode for ${variant.sku}`} value={variant.barcode} maxLength={40} placeholder="Optional" onChange={(event) => updateVariant(variant.id, { barcode: event.target.value })} /></td><td><input aria-label={`Price override for ${variant.sku}`} inputMode="decimal" value={variant.price} maxLength={20} placeholder="Base price" onChange={(event) => updateVariant(variant.id, { price: event.target.value })} /></td><td><button type="button" className={styles.quantityButton} onClick={() => showVariant(variant.id)} aria-label={`Adjust stock for ${variant.sku}`}>{stock.onHand}</button></td><td data-low={data.tracking && stock.available <= data.threshold}>{stock.available}</td><td>{stock.reserved}</td><td>{stock.incoming}</td><td><span className={styles.badge} data-status={stockStatus(variant)}>{stockStatus(variant)}</span></td><td><details className={styles.rowMenu}><summary aria-label={`Actions for ${variant.sku}`}>···</summary><div><button type="button" onClick={() => showVariant(variant.id)}>Edit variant / stock</button><button type="button" onClick={() => update("variants", data.variants.filter((item) => item.id !== variant.id))}>Delete variant</button></div></details></td></tr>; })}{!rows.length && <tr><td colSpan={12} className={styles.empty}>{data.variants.length ? "No variants match this filter." : "Choose your options, then click Generate Combinations to create variants."}</td></tr>}</tbody></table></div></section>
      <section className={base.panel}><h2>Inventory Tracking</h2><p className={base.description}>Configure how inventory is tracked for this product.</p><div className={styles.tracking}><div><label className={styles.checkbox}><input type="checkbox" checked={data.tracking} onChange={(event) => update("tracking", event.target.checked)} /><span>Track quantity for this product<small>Keep stock quantities for each variant and location.</small></span></label><label className={styles.checkbox}><input type="checkbox" checked={data.oversell} disabled={!data.tracking} onChange={(event) => update("oversell", event.target.checked)} /><span>Continue selling when out of stock<small>Allow purchases when available inventory reaches zero.</small></span></label></div><label className={styles.field}>Low stock alert threshold<input type="number" min="0" max="1000000" step="1" disabled={!data.tracking} value={data.threshold} onChange={(event) => { if (/^\d+$/.test(event.target.value) && Number(event.target.value) <= 1000000) update("threshold", Number(event.target.value)); }} /><small>A variant is low on stock at or below this quantity.</small></label></div></section>
      <section className={base.panel}><header className={styles.sectionHeading}><div><h2>Stock by Location</h2><p className={base.description}>Manage inventory across your locations.</p></div><div className={styles.tableActions}><select aria-label="Stock location" value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}><option value="all">All locations</option>{data.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</select><button type="button" className={styles.textButton} disabled={data.locations.length >= 10} onClick={() => { setNewLocation({ name: "", description: "" }); setLocationError(""); locationDialog.current?.showModal(); }}>+ Add location</button></div></header><div className={styles.tableScroll}><table className={styles.locationTable}><thead><tr><th>Location</th>{data.variants.map((variant) => <th key={variant.id}>{variant.values[0] || "Default"}<small>{variant.values.slice(1).join(" · ")}</small></th>)}</tr></thead><tbody>{data.locations.filter((location) => locationFilter === "all" || location.id === locationFilter).map((location) => <tr key={location.id}><td><strong>⌖ {location.name}</strong><small>{location.description}</small></td>{data.variants.map((variant) => <td key={variant.id}><input type="number" min={variant.stock[location.id]?.reserved || 0} max="1000000" step="1" aria-label={`On hand: ${variant.sku}, ${location.name}`} value={variant.stock[location.id]?.onHand || 0} onChange={(event) => setStock(variant.id, location.id, "onHand", event.target.value)} /></td>)}</tr>)}</tbody></table></div><p className={styles.hint}>Enter on-hand quantities here. Reserved stock is read-only; order processing will be connected later.</p></section>
      <section className={base.panel}><h2>Additional Information <small>(Optional)</small></h2><p className={base.description}>Add product-specific shipping and customs information.</p><div className={styles.additional}><label className={styles.field}>Item Weight (per unit)<span className={styles.unitInput}><input value={data.weight} inputMode="decimal" maxLength={20} onChange={(event) => update("weight", event.target.value)} /><span>g</span></span></label><label className={styles.field}>Country/Region of Origin<select value={data.origin} onChange={(event) => update("origin", event.target.value)}><option value="">Select country</option>{phoneCountries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</select></label><label className={styles.field}>HS Code<input value={data.hsCode} placeholder="e.g. 7113.19" maxLength={20} onChange={(event) => update("hsCode", event.target.value)} /></label></div></section>
      {feedback && <p className={base.feedback} role="status">{feedback}</p>}<footer className={`${base.actions} ${styles.actions}`}><Link href="/admin/products/new/media" className={common.outlineButton}>← Back to Media</Link><div><button type="button" className={common.outlineButton} onClick={() => saveDraft()}>Save Draft</button><button type="button" className={common.continueButton} onClick={() => saveDraft(true)}>Continue to Pricing &amp; Shipping<ArrowRightIcon /></button></div></footer>
    </div><aside className={base.rail}><section className={base.panel}><h2>Listing Readiness</h2><div className={base.readiness}><div className={base.donut} role="img" aria-label={`${readyCount} of 6 steps complete`} style={{ background: `conic-gradient(#e7a24b ${readyCount * 60}deg, #eeeae2 0deg)` }}><span>{readyCount}/6</span></div><p>Complete all required steps to publish your product.</p></div><ul className={base.checklist}>{steps.map((title, index) => <li key={title} data-complete={completed[index]} data-current={index === 3}><span>{completed[index] ? <CheckIcon /> : index === 3 ? "•" : ""}</span>{title}</li>)}</ul></section>
      <section className={`${base.panel} ${styles.preview}`}><header className={styles.sectionHeading}><h2>Product Preview</h2><span className={styles.badge}>{basic.status === "archived" ? "Archived" : "● Draft"}</span></header><Image src={preview?.url || storeProductImages["solitaire-ring"]} alt={preview?.alt || "Example diamond ring"} width={360} height={320} unoptimized={Boolean(preview)} sizes="(min-width: 1024px) 280px, 100vw" />{!preview && <p className={styles.hint}>Example image · add your own in Media</p>}<h3>{basic.name || "Product Name"}</h3><p>{basic.shortDescription || "Complete Basic Info to add your product description."}</p><dl>{[["Metal", `${initial.details.purity} ${initial.details.metal}`], ["Main Stone", initial.details.gemstone === "None" ? "None" : `${initial.details.origin} ${initial.details.gemstone}`], ["Carat Weight", initial.details.carats ? `${initial.details.carats} ct` : "—"], ["Ring Size", activeVariant?.values[0] || "Select a variant"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><button type="button" className={common.outlineButton} onClick={() => openInfo("Store Preview", "This product remains an unpublished draft. Complete all listing steps before publishing.")}>View on Store (Preview)<ArrowRightIcon /></button></section>
      <section className={base.panel}><h2 className={styles.iconHeading}><BagIcon />Inventory Summary</h2><dl className={styles.summary}>{[["Total Variants", data.variants.length], ["Total On Hand", summary.onHand], ["Available", summary.available], ["Reserved", summary.reserved], ["Incoming", summary.incoming]].map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl></section><section className={base.panel}><header className={styles.sectionHeading}><h2>⚠ Low Stock Variants</h2><button type="button" className={styles.textButton} onClick={() => { setFilter("low"); document.getElementById("inventory-variants")?.scrollIntoView({ behavior: "smooth" }); }}>View All →</button></header>{lowStock.slice(0, 3).map((variant) => { const image = imageFor(variant); return <button type="button" className={styles.lowStockRow} key={variant.id} onClick={() => showVariant(variant.id)}><Image src={image?.url || storeProductImages["solitaire-ring"]} alt="" width={42} height={42} unoptimized={Boolean(image)} /><span>{variant.values.join(" · ") || "Default variant"}<small>{variantStock(variant).available} left</small></span></button>; })}{!lowStock.length && <p className={styles.hint}>{data.tracking ? "No variants currently have low stock." : "Inventory tracking is turned off."}</p>}</section><section className={`${base.panel} ${base.help}`}><HelpCircleIcon /><div><h2>Need Help?</h2><p>Our support team is here to help you manage your product inventory.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Inventory Help", "Add option values and generate combinations. Give every variant a unique SKU. Set on-hand stock by location; available stock equals on hand minus reserved. Price overrides are optional. Save your draft before leaving this page.")}>View Help Center<ArrowRightIcon /></button></section></aside></div>
    <dialog ref={optionDialog} className={common.dialog} aria-labelledby="inventory-option-title"><form className={styles.dialogForm} onSubmit={saveOption}><h2 id="inventory-option-title">{optionEdit.id ? "Edit Variant Option" : "Add Variant Option"}</h2><label>Option name<input required maxLength={50} value={optionEdit.name} onChange={(event) => setOptionEdit({ ...optionEdit, name: event.target.value })} /></label><label>Values<textarea required rows={4} value={optionEdit.values} maxLength={1000} onChange={(event) => setOptionEdit({ ...optionEdit, values: event.target.value })} /><small>Separate values with commas or new lines.</small></label>{optionError && <p className={styles.error} role="alert">{optionError}</p>}<div className={styles.dialogActions}><button type="button" className={common.outlineButton} onClick={() => optionDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Save Option</button></div></form></dialog>
    <dialog ref={variantDialog} className={`${common.dialog} ${styles.variantDialog}`} aria-labelledby="inventory-variant-title"><header className={styles.dialogHeading}><h2 id="inventory-variant-title">{activeVariant?.values.join(" · ") || "Variant Details"}</h2><button type="button" aria-label="Close variant details" onClick={() => variantDialog.current?.close()}><CloseIcon /></button></header>{activeVariant && <div className={styles.dialogForm}><p className={styles.hint}>SKU: {activeVariant.sku}. Changes are included when you save your draft.</p><label>Variant image<select value={images.some((image) => image.id === activeVariant.imageId) ? activeVariant.imageId : ""} onChange={(event) => updateVariant(activeVariant.id, { imageId: event.target.value })}><option value="">Use featured product image</option>{images.map((image, index) => <option key={image.id} value={image.id}>{index + 1}. {image.alt}</option>)}</select></label><div className={styles.tableScroll}><table className={styles.editStockTable}><thead><tr><th>Location</th><th>On Hand</th><th>Reserved</th><th>Incoming</th></tr></thead><tbody>{data.locations.map((location) => { const stock = activeVariant.stock[location.id] || emptyStock(); return <tr key={location.id}><td>{location.name}</td><td><input type="number" aria-label={`On hand at ${location.name}`} min={stock.reserved} max="1000000" step="1" value={stock.onHand} onChange={(event) => setStock(activeVariant.id, location.id, "onHand", event.target.value)} /></td><td>{stock.reserved}</td><td><input type="number" aria-label={`Incoming at ${location.name}`} min="0" max="1000000" step="1" value={stock.incoming} onChange={(event) => setStock(activeVariant.id, location.id, "incoming", event.target.value)} /></td></tr>; })}</tbody></table></div><button type="button" className={common.continueButton} onClick={() => variantDialog.current?.close()}>Done</button></div>}</dialog>
    <dialog ref={bulkDialog} className={common.dialog} aria-labelledby="inventory-bulk-title"><form className={styles.dialogForm} onSubmit={applyBulk}><h2 id="inventory-bulk-title">Bulk Actions · {selected.length} selected</h2><label>Action<select value={bulk.action} onChange={(event) => setBulk({ ...bulk, action: event.target.value, value: "" })}><option value="price">Set price override</option><option value="stock">Set on-hand stock</option><option value="barcode">Clear barcodes</option><option value="delete">Delete selected variants</option></select></label>{bulk.action === "stock" && <label>Location<select value={bulk.location} onChange={(event) => setBulk({ ...bulk, location: event.target.value })}>{data.locations.map((location) => <option value={location.id} key={location.id}>{location.name}</option>)}</select></label>}{["price", "stock"].includes(bulk.action) && <label>{bulk.action === "price" ? "Price override (blank to inherit base price)" : "On-hand quantity"}<input inputMode="decimal" maxLength={20} value={bulk.value} onChange={(event) => setBulk({ ...bulk, value: event.target.value })} /></label>}{bulk.action === "delete" && <p className={styles.hint}>The selected variants and their stock entries will be removed from this draft.</p>}{bulkError && <p className={styles.error} role="alert">{bulkError}</p>}<div className={styles.dialogActions}><button type="button" className={common.outlineButton} onClick={() => bulkDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Apply</button></div></form></dialog>
    <dialog ref={locationDialog} className={common.dialog} aria-labelledby="inventory-location-title"><form className={styles.dialogForm} onSubmit={addLocation}><h2 id="inventory-location-title">Add Stock Location</h2><label>Location name<input required maxLength={80} value={newLocation.name} onChange={(event) => setNewLocation({ ...newLocation, name: event.target.value })} /></label><label>Description (optional)<input maxLength={100} value={newLocation.description} onChange={(event) => setNewLocation({ ...newLocation, description: event.target.value })} /></label>{locationError && <p className={styles.error} role="alert">{locationError}</p>}<div className={styles.dialogActions}><button type="button" className={common.outlineButton} onClick={() => locationDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Add Location</button></div></form></dialog>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="inventory-info-title"><h2 id="inventory-info-title">{info.title}</h2><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
