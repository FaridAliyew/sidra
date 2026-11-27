"use client";

import Image from "next/image";
import { useSellerProfile } from "./SellerSessionBoundary";
import { readLinkedListing, saveLinkedCategory } from "@/lib/seller-workspace/product-draft-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon, DiamondIcon, GridIcon, HelpCircleIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { StoreStoryEditor } from "./StoreStoryEditor";
import { storyText } from "./store-setup-model";
import { storeProductImages } from "./store-product-images";
import { CATALOG_KEY, collections, readCatalog, type ProductCatalog } from "./seller-products-model";
import { parseProductDrafts, PRODUCT_DRAFTS_KEY } from "./seller-dashboard-model";
import { basicToCatalogProduct, categoriesForType, normalizeProductTags, parseProductBasic, productBasicIssues, PRODUCT_BASIC_KEY, productTypes, subcategories, type JewelleryProductType, type ProductBasicData } from "./product-basic-model";
import common from "./IdentityVerification.module.css";
import styles from "./AddProductBasic.module.css";

function subscribe(callback: () => void) {
  for (const event of ["storage", "sidra-products-updated", "sidra-product-basic-updated", "sidra-product-draft"]) window.addEventListener(event, callback);
  return () => { for (const event of ["storage", "sidra-products-updated", "sidra-product-basic-updated", "sidra-product-draft"]) window.removeEventListener(event, callback); };
}

function snapshot() {
  try { return JSON.stringify({ basic: sessionStorage.getItem(PRODUCT_BASIC_KEY) || "", catalog: sessionStorage.getItem(CATALOG_KEY) || "", drafts: sessionStorage.getItem(PRODUCT_DRAFTS_KEY) || "" }); } catch { return ""; }
}

function ProductTypeIcon({ type }: { type: JewelleryProductType }) {
  if (type === "physical") return <GridIcon />;
  if (type === "custom") return <DiamondIcon />;
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{type === "digital" ? <><path d="M5 2h9l5 5v15H5V2Zm9 0v6h5M8 12h8m-8 4h5" /></> : <><circle cx="12" cy="12" r="9" /><path d="M7 12h.1m5 0h.1m5 0h.1" strokeWidth="3" /></>}</svg>;
}

export function AddProductBasic() {
  const router = useRouter();
  const actor = useSellerProfile();
  const serverSaving = useRef(false);
  const localSaveVersion = useRef(0);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const initial = useMemo(() => {
    let saved = { basic: "", catalog: "", drafts: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Start a blank product. */ }
    return { basic: parseProductBasic(saved.basic), editorKey: saved.basic, catalog: readCatalog(saved.catalog, parseProductDrafts(saved.drafts)) };
  }, [raw]);
  const [edits, setEdits] = useState<ProductBasicData | null>(null);
  const data = edits ?? initial.basic;
  const [tagInput, setTagInput] = useState("");
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [collectionName, setCollectionName] = useState("");
  const [extraCollections, setExtraCollections] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const collectionDialog = useRef<HTMLDialogElement>(null);
  const jewellery = data.type === "physical" || data.type === "custom";
  const detailTitle = jewellery ? "Jewellery Details" : "Product Details";
  const steps = ["Basic Info", detailTitle, "Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"];
  const ready = !productBasicIssues(data).length;
  const collectionOptions = [...new Set([...collections, ...initial.catalog.products.map((p) => p.collection).filter(Boolean), ...extraCollections, ...(data.collection ? [data.collection] : [])])];

  useEffect(() => {
    if (!actor?.id || !data.id) return;
    const controller = new AbortController();
    readLinkedListing(actor.id, data.id, controller.signal).then((listing) => {
      if (!controller.signal.aborted && listing) setFeedback("Linked server draft #" + listing.id + " read. Local category labels and unsupported fields are unchanged.");
    }).catch(error => { if (!controller.signal.aborted) setFeedback(error instanceof Error ? error.message : "The linked server draft could not be read. Local data is unchanged."); });
    return () => controller.abort();
  }, [actor?.id, data.id]);

  async function syncBasicDraft(saved: ProductBasicData, version: number) {
    if (serverSaving.current) { setFeedback("Basic draft saved locally. Another server save is in progress; these latest changes are not confirmed on the server."); return; }
    serverSaving.current = true;
    try {
      if (!actor?.id) throw new Error("The seller session could not be verified.");
      const result = await saveLinkedCategory(actor.id, saved.id, {category:saved.category,subcategory:saved.subcategory}, {name:saved.name,description:saved.shortDescription});
      if (version === localSaveVersion.current) setFeedback(!result ? "Basic draft saved in this browser session. Server saving awaits the actual price from Pricing; no empty listing was created." : "Basic draft saved locally. Name and description saved to linked server draft #" + result.listing.id + ". " + (result.matched ? "Category and subcategory IDs exactly matched the actual directory." : result.gap) + " Other local fields remain local.");
    } catch (error) {
      if (version === localSaveVersion.current) setFeedback("Basic draft saved locally. Server save is not confirmed. " + (error instanceof Error ? error.message : "Reread the linked server draft before retrying."));
    } finally { serverSaving.current = false; }
  }

  function update<K extends keyof ProductBasicData>(key: K, value: ProductBasicData[K]) { setEdits({ ...data, [key]: value }); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function changeType(type: JewelleryProductType) {
    const allowed = categoriesForType(type);
    const category = allowed.includes(data.category) ? data.category : allowed[0];
    setEdits({ ...data, type, category, subcategory: category === data.category ? data.subcategory : subcategories[category][0] });
    setFeedback("");
  }

  function addTags(values: string[]) {
    const pending = values.map((value) => value.trim()).filter(Boolean);
    if (pending.some((tag) => tag.length > 40) || new Set([...data.tags, ...pending].map((tag) => tag.toLowerCase())).size > 20) { setFeedback("Use up to 20 tags, with up to 40 characters in each tag."); return; }
    update("tags", normalizeProductTags([...data.tags, ...pending])); setTagInput("");
  }

  function saveDraft(requireComplete = false): boolean {
    const pending = tagInput.trim();
    if (pending && !data.tags.some((tag) => tag.toLowerCase() === pending.toLowerCase()) && data.tags.length >= 20) { setFeedback("Use up to 20 tags. Remove a tag before adding another."); return false; }
    const saved: ProductBasicData = { ...data, id: data.id || crypto.randomUUID(), tags: normalizeProductTags([...data.tags, pending]) };
    if (requireComplete) { const issues = productBasicIssues(saved); if (issues.length) { setFeedback(issues.join(" ")); return false; } }
    const existing = initial.catalog.products.find((product) => product.id === saved.id);
    const product = basicToCatalogProduct(saved, saved.id, existing);
    const nextCatalog: ProductCatalog = { ...initial.catalog, products: saved.name.trim() ? existing ? initial.catalog.products.map((item) => item.id === saved.id ? product : item) : [product, ...initial.catalog.products] : initial.catalog.products, activity: saved.name.trim() ? [{ title: existing ? "Product draft updated" : "New product draft", product: `${saved.name.trim()} (${product.sku})`, when: "Just now", by: "By you" }, ...initial.catalog.activity].slice(0, 30) : initial.catalog.activity };
    if (nextCatalog.products.length > 1000) { setFeedback("The browser catalogue has reached its 1000-product limit."); return false; }
    try {
      const previousBasic = sessionStorage.getItem(PRODUCT_BASIC_KEY);
      const previousCatalog = sessionStorage.getItem(CATALOG_KEY);
      try {
        sessionStorage.setItem(PRODUCT_BASIC_KEY, JSON.stringify(saved));
        sessionStorage.setItem(CATALOG_KEY, JSON.stringify(nextCatalog));
      } catch (error) {
        try { if (previousBasic === null) sessionStorage.removeItem(PRODUCT_BASIC_KEY); else sessionStorage.setItem(PRODUCT_BASIC_KEY, previousBasic); if (previousCatalog === null) sessionStorage.removeItem(CATALOG_KEY); else sessionStorage.setItem(CATALOG_KEY, previousCatalog); } catch { /* Keep the current form so the user can retry. */ }
        throw error;
      }
      setEdits(saved); setTagInput("");
      window.dispatchEvent(new Event("sidra-products-updated"));
      window.dispatchEvent(new Event("sidra-product-basic-updated"));
      setFeedback(saved.name.trim() ? "Draft saved in this browser session. You can find it in Products. It has not been published." : "Basic draft saved. Enter a product name to add it to the Products list.");
      localSaveVersion.current += 1;
      void syncBasicDraft(saved, localSaveVersion.current);
      return true;
    } catch { setFeedback("Your draft could not be saved. Please allow browser storage and try again."); return false; }
  }

  function continueToDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveDraft(true)) router.push("/admin/products/new/jewellery-details");
  }

  const header = <section className={styles.hero}><Image src={hero} alt="Diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><Link href="/admin/products">← Back to Products</Link><h1>Add Product</h1><p>List a new product in your store. Provide the basic information to get started.</p><p className={styles.signature}>More<br />Beautiful<br />Stories<br />Together</p></section>;
  const footer = <footer className={styles.footer}><Link href="/">SIDRA<span>JEWELLERY LIVES FURTHER</span></Link><nav aria-label="Add product footer">{["Help", "Terms", "Privacy", "Contact"].map((title) => <button type="button" key={title} onClick={() => openInfo(title, title === "Terms" || title === "Privacy" ? "Seller policies will be published before seller services open." : "Save your draft before leaving this page. Seller support is not connected yet.")}>{title}</button>)}</nav></footer>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard activeSection="Products" messageCount={4} onNavigate={(section) => openInfo(section, "Complete the product details or save your draft. Other seller sections are being prepared page by page.")} headerContent={header} footerContent={footer}>
    <nav className={styles.steps} aria-label="Add product steps"><ol>{steps.map((step, index) => <li key={step} data-current={index === 0}><button type="button" aria-current={index === 0 ? "step" : undefined} onClick={() => { if (index === 1) { if (saveDraft(true)) router.push("/admin/products/new/jewellery-details"); } else if (index === 2) { if (saveDraft(true)) router.push("/admin/products/new/media"); } else if (index === 3) { if (saveDraft(true)) router.push("/admin/products/new/variants-inventory"); } else if (index === 4) { if (saveDraft(true)) router.push("/admin/products/new/pricing-discount"); } else if (index === 5) { if (saveDraft(true)) router.push("/admin/products/new/review-submit"); } }}><span>{index === 0 ? "1" : ""}</span><span>{index > 0 && <small>{index + 1}</small>}{step}</span></button></li>)}</ol></nav>
    <div className={styles.columns}>
      <form className={`${styles.form} ${styles.darkForm}`} onSubmit={continueToDetails}>
        <section className={styles.panel}><h2>Product Type</h2><p className={styles.description}>Select the type of product you want to add.</p><fieldset className={styles.productTypes}><legend className={styles.srOnly}>Product type</legend>{productTypes.map((type) => <label key={type.id} data-selected={data.type === type.id}><input type="radio" name="productType" value={type.id} checked={data.type === type.id} onChange={() => changeType(type.id)} /><ProductTypeIcon type={type.id} /><strong>{type.title}</strong><span>{type.description}</span></label>)}</fieldset></section>
        <section className={styles.panel}><h2>Basic Information</h2><p className={styles.description}>Add the essential details about your product.</p>
          <div className={styles.fieldPair}><label className={styles.field}>Category <b>*</b><select value={data.category} onChange={(event) => { setEdits({ ...data, category: event.target.value, subcategory: subcategories[event.target.value][0] }); setFeedback(""); }} required>{categoriesForType(data.type).map((category) => <option key={category}>{category}</option>)}</select></label><label className={styles.field}>Subcategory <b>*</b><select value={data.subcategory} onChange={(event) => update("subcategory", event.target.value)} required>{subcategories[data.category].map((subcategory) => <option key={subcategory}>{subcategory}</option>)}</select></label></div>
          <label className={styles.field}>Product Name <b>*</b><input name="productName" placeholder="Diamond Solitaire Ring" value={data.name} onChange={(event) => update("name", event.target.value)} maxLength={120} pattern={String.raw`.*\S.*`} required /></label>
          <label className={styles.field}>Short Description <b>*</b><textarea name="shortDescription" placeholder="Elegant 18K gold solitaire ring with a brilliant cut diamond." value={data.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} maxLength={160} required rows={2} /><span className={styles.counter}>{data.shortDescription.length}/160</span></label>
          <div className={styles.fullDescription}><h3 id="product-full-description-label">Full Description</h3><StoreStoryEditor key={initial.editorKey} value={data.fullDescription} onChange={(value) => update("fullDescription", value)} maxLength={2000} labelId="product-full-description-label" placeholder="Describe the materials, craftsmanship and details that make your product special." /><span className={styles.counter}>{storyText(data.fullDescription).length}/2000</span></div>
          <div className={styles.fieldPair}><div><label className={styles.field}>Collection<select value={data.collection} onChange={(event) => update("collection", event.target.value)}><option value="">Select a collection</option>{collectionOptions.map((collection) => <option key={collection}>{collection}</option>)}</select></label><button type="button" className={styles.inlineLink} onClick={() => { setCollectionName(""); setFeedback(""); collectionDialog.current?.showModal(); }}>Create new collection<ArrowRightIcon /></button></div><div><label className={styles.field}>Product Status<select value={data.status} onChange={(event) => update("status", event.target.value as ProductBasicData["status"])}><option value="draft">● Draft</option><option value="archived">Archived</option><option value="active" disabled>Active — complete all steps first</option></select></label><p className={styles.hint}>You can publish this product later.</p></div></div>
          <div className={styles.tagsField}><label htmlFor="product-tag-input">Tags</label><div className={styles.tags}>{data.tags.map((tag) => <span key={tag.toLowerCase()}>{tag}<button type="button" aria-label={`Remove tag ${tag}`} onClick={() => update("tags", data.tags.filter((value) => value !== tag))}><CloseIcon /></button></span>)}<input id="product-tag-input" placeholder="Add a tag and press Enter" value={tagInput} maxLength={40} onChange={(event) => setTagInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addTags([tagInput]); } else if (event.key === "Backspace" && !tagInput && data.tags.length) update("tags", data.tags.slice(0, -1)); }} onPaste={(event) => { const pasted = event.clipboardData.getData("text/plain"); if (/[,;\n]/.test(pasted)) { event.preventDefault(); addTags(pasted.split(/[,;\n]+/)); } }} /></div><p className={styles.hint}>Helps customers find your product. Use relevant keywords. {data.tags.length}/20 tags</p></div>
        </section>
        <section className={styles.panel}><h2>SEO &amp; Discoverability</h2><p className={styles.description}>Optimize how your product appears in search results.</p><label className={styles.field}>SEO Title<input name="seoTitle" placeholder="Diamond Solitaire Ring | 18K Gold | Sidra" value={data.seoTitle} onChange={(event) => update("seoTitle", event.target.value)} maxLength={60} /><span className={styles.counter}>{data.seoTitle.length}/60</span></label><label className={styles.field}>SEO Description<textarea name="seoDescription" placeholder="Describe your product for search engines." value={data.seoDescription} onChange={(event) => update("seoDescription", event.target.value)} maxLength={160} rows={2} /><span className={styles.counter}>{data.seoDescription.length}/160</span></label></section>
        {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
        <footer className={styles.actions}><Link href="/admin/products" className={common.outlineButton}>Cancel</Link><div><button type="button" className={common.outlineButton} onClick={() => saveDraft()}>Save Draft</button><button type="submit" className={common.continueButton}>Continue to {detailTitle}<ArrowRightIcon /></button></div></footer>
      </form>
      <aside className={styles.rail} aria-label="Product listing information"><section className={styles.panel}><h2>Listing Readiness</h2><div className={styles.readiness}><div className={styles.donut} role="img" aria-label={`${ready ? 1 : 0} of 6 steps complete`} style={{ background: `conic-gradient(#121715 ${ready ? 360 / 6 : 0}deg, #eeeae2 0deg)` }}><span>{ready ? 1 : 0}/6</span></div><p>Complete all required steps to publish your product.</p></div><ul className={styles.checklist}><li data-complete="true"><span><CheckIcon /></span>Product type selected</li>{["Basic information", detailTitle, "Media (images/videos)", "Variants & inventory", "Pricing & shipping", "Review & submit"].map((title, index) => <li key={title} data-complete={index === 0 && ready} data-current={index === 0}><span>{index === 0 && ready ? <CheckIcon /> : index === 0 ? "•" : ""}</span>{title}</li>)}</ul></section>
        <section className={`${styles.panel} ${styles.preview}`}><header><h2>Product Preview</h2><span>● {data.status === "draft" ? "Draft" : "Archived"}</span></header><figure><Image src={storeProductImages["solitaire-ring"]} alt="Example diamond solitaire ring" width={360} height={330} sizes="(min-width: 1024px) 280px, 400px" /><figcaption>Example image · add your own media in step 3</figcaption></figure><h3>{data.name.trim() || "Product Name"}</h3><p>{data.shortDescription || "Your short description will appear here."}</p><div><strong>—</strong><span>Not published</span></div></section>
        <section className={styles.panel}><h2 className={styles.tipsTitle}><svg width="22" height="26" viewBox="0 0 24 28" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M8 21h8m-7 4h6M8 18c0-4-4-5-4-10a8 8 0 0 1 16 0c0 5-4 6-4 10H8ZM12 0v-3M2 3 0 1m22 2 2-2" /></svg>Tips for Great Listings</h2><ul className={styles.tips}>{["Use clear and descriptive product names", "Add high-quality images (at least 4)", "Include accurate materials and stone details", "Use relevant tags and categories", "Write a unique and detailed description"].map((tip) => <li key={tip}><CheckIcon />{tip}</li>)}</ul><button type="button" className={styles.inlineLink} onClick={() => openInfo("Tips for Great Listings", "Describe the product accurately. Include its materials, dimensions, care requirements and any customization options. Add clear photographs from several angles in the Media step.")}>Learn more about listing products<ArrowRightIcon /></button></section>
        <section className={`${styles.panel} ${styles.help}`}><HelpCircleIcon /><div><h2>Need Help?</h2><p>Our support team is here to help you create the perfect listing.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Product Listing Help", "Choose a product type, category and subcategory. Add a clear name and short description, then save your draft. SEO fields, collections and tags are optional. The remaining product steps will be prepared next.")}>View Help Center<ArrowRightIcon /></button></section>
      </aside>
    </div>
    <dialog ref={collectionDialog} className={common.dialog} aria-labelledby="new-product-collection-title"><form className={styles.collectionForm} onSubmit={(event) => { event.preventDefault(); const name = collectionName.trim(); if (!name) { setFeedback("Enter a collection name."); return; } const existing = collectionOptions.find((value) => value.toLowerCase() === name.toLowerCase()); if (!existing) setExtraCollections((current) => [...current, name]); update("collection", existing || name); collectionDialog.current?.close(); }}><h2 id="new-product-collection-title">Create Collection</h2><label>Collection Name<input autoComplete="off" maxLength={60} required value={collectionName} onChange={(event) => setCollectionName(event.target.value)} /></label><div><button type="button" className={common.outlineButton} onClick={() => collectionDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Create Collection</button></div></form></dialog>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="product-basic-info-title"><header className={styles.dialogHeader}><h2 id="product-basic-info-title">{info.title}</h2><button type="button" aria-label="Close information" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
