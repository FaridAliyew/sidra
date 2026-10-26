"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, CloseIcon, ShieldCheckIcon } from "@/components/Icons";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { StoreStoryEditor, StoryContent } from "./StoreStoryEditor";
import { storyText } from "./store-setup-model";
import { PRODUCT_BASIC_KEY, parseProductBasic, categoriesForType, subcategories, normalizeProductTags } from "./product-basic-model";
import { CATALOG_KEY, readCatalog, collections } from "./seller-products-model";
import { PRODUCT_DRAFTS_KEY, parseProductDrafts } from "./seller-dashboard-model";
import { DRAFT_KEY, parseBusinessDraft } from "./business-information-model";
import { productEditKey, parseEditRecord, changedEditFields, editBasicIssues, saveEditRecord, discardEditRecord, editFieldNames, type ProductEditBasic } from "./product-edit-model";
import { loadProductMedia } from "./product-media-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./EditProductBasic.module.css";

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-products-updated", "sidra-product-basic-updated", "sidra-product-edit-updated", "sidra-product-draft"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}

function snapshot(productId: string) {
  try { return JSON.stringify({ catalog: sessionStorage.getItem(CATALOG_KEY) || "", drafts: sessionStorage.getItem(PRODUCT_DRAFTS_KEY) || "", basic: sessionStorage.getItem(PRODUCT_BASIC_KEY) || "", edit: sessionStorage.getItem(productEditKey(productId)) || "", business: localStorage.getItem(DRAFT_KEY) || "" }); } catch { return ""; }
}

export function EditProductBasic({ productId }: { productId: string }) {
  const raw = useSyncExternalStore(subscribe, () => snapshot(productId), () => "");
  const initial = useMemo(() => {
    let saved = { catalog: "", drafts: "", basic: "", edit: "", business: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Use the current catalogue snapshot. */ }
    const catalog = readCatalog(saved.catalog, parseProductDrafts(saved.drafts));
    const product = catalog.products.find((item) => item.id === productId);
    const basic = parseProductBasic(saved.basic);
    return { catalog, product, basic, record: product ? parseEditRecord(saved.edit, product, basic) : null, business: parseBusinessDraft(saved.business), editorKey: saved.edit || saved.basic };
  }, [raw, productId]);
  const { product, record } = initial;
  const [edits, setEdits] = useState<ProductEditBasic | null>(null);
  const data = edits?.id === productId ? edits : record?.draft;
  const [photo, setPhoto] = useState<{ owner: string; url: string; alt: string } | null>(null);
  const cover = photo?.owner === productId ? photo : null;
  const [tagInput, setTagInput] = useState("");
  const [editorReset, setEditorReset] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [expandedHistory, setExpandedHistory] = useState(false);
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const dirtyFields = data && record ? changedEditFields(record.draft, data) : [];
  const dirty = dirtyFields.length > 0 || Boolean(tagInput.trim());
  const draftChanged = data && record ? changedEditFields(record.base, data) : [];
  const conflict = Boolean(product && record && record.sourceFingerprint !== JSON.stringify(product));
  const choices = [...new Set([...collections, ...initial.catalog.products.map((item) => item.collection).filter(Boolean), ...(data?.collection ? [data.collection] : [])])];
  const status = product?.status === "active" ? "Published (sample)" : product?.status === "attention" ? "Needs Attention" : product?.status === "archived" ? "Archived" : "Draft";
  const version = record ? `v1.${record.version + (dirty ? 1 : 0)}` : "—";
  const lastEdit = record?.history.at(-1);
  const dateLabel = (at: string) => new Date(at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const detailTitle = data?.type === "physical" || data?.type === "custom" ? "Jewellery Details" : "Product Details";
  const steps = ["Basic Info", detailTitle, "Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"];
  const shortSteps = ["Basic Info", "Details", "Media", "Variants", "Pricing", "Review"];

  useEffect(() => {
    let cancelled = false;
    let photoURL = "";
    loadProductMedia(productId).then((assets) => {
      if (cancelled) return;
      const image = assets.find((asset) => asset.kind === "image");
      if (!image) return;
      photoURL = URL.createObjectURL(image.blob);
      setPhoto({ owner: productId, url: photoURL, alt: image.alt || image.view });
    }).catch(() => { /* Keep the catalogue image if saved media is unavailable. */ });
    return () => { cancelled = true; if (photoURL) URL.revokeObjectURL(photoURL); };
  }, [productId]);

  function update<K extends keyof ProductEditBasic>(key: K, value: ProductEditBasic[K]) { if (data) setEdits({ ...data, [key]: value }); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function addTag(value = tagInput) {
    if (!data) return;
    const tag = value.trim();
    if (!tag) return;
    if (tag.length > 40 || (data.tags.length >= 20 && !data.tags.some((item) => item.toLowerCase() === tag.toLowerCase()))) { setFeedback("Use up to 20 tags, with up to 40 characters per tag."); return; }
    update("tags", normalizeProductTags([...data.tags, tag])); setTagInput("");
  }
  function saveDraft(requireComplete = false) {
    if (!record || !data || !product) return false;
    if (conflict) { setFeedback("The catalogue changed after this draft was created. Discard this draft to reload the current catalogue version before saving."); return false; }
    if (tagInput.trim().length > 40 || (tagInput.trim() && data.tags.length >= 20 && !data.tags.some((tag) => tag.toLowerCase() === tagInput.trim().toLowerCase()))) { setFeedback("Use up to 20 tags, with up to 40 characters per tag."); return false; }
    const draft = { ...data, tags: normalizeProductTags([...data.tags, tagInput]) };
    if (requireComplete) { const issues = editBasicIssues(draft); if (issues.length) { setFeedback(issues.join(" ")); return false; } }
    try {
      const saved = saveEditRecord(record, draft);
      sessionStorage.setItem(productEditKey(productId), JSON.stringify(saved));
      setEdits(saved.draft); setTagInput("");
      window.dispatchEvent(new Event("sidra-product-edit-updated"));
      setFeedback(saved === record ? "No new changes to save." : "Edit draft saved in this browser session. The existing catalogue version has not changed.");
      return true;
    } catch { setFeedback("The edit draft could not be saved. Allow browser storage and try again."); return false; }
  }
  function discardChanges() {
    if (!record || !product) return;
    try {
      const saved = discardEditRecord(record, product, initial.basic);
      sessionStorage.setItem(productEditKey(productId), JSON.stringify(saved));
      setEdits(saved.draft); setTagInput(""); setEditorReset((value) => value + 1);
      window.dispatchEvent(new Event("sidra-product-edit-updated"));
      setFeedback("Draft changes discarded. The form now shows the current catalogue information.");
    } catch { setFeedback("Changes could not be discarded. Allow browser storage and try again."); }
  }
  function continueToStep(index = 1) {
    if (saveDraft(true)) openInfo(steps[index], `Your Basic Info edit draft is saved. The ${steps[index]} editing page will be prepared next. The product’s existing catalogue version has not changed.`);
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); continueToStep(); }

  const header = <section className={styles.hero}><nav aria-label="Breadcrumb"><Link href="/admin/products">← Products</Link><span>›</span><span>Edit Product</span></nav><h1>Edit Product</h1><p>Update your product information. Changes may require re-review for compliance.</p><button type="button" className={common.outlineButton} onClick={() => openInfo("View on Store", "This is the local sample catalogue. A live storefront preview is not connected yet.")}>View on Store<ArrowRightIcon /></button></section>;

  return <SellerOnboardingFrame current={0} completed={[]} businessName={initial.business.tradeName || "Your Business"} review dashboard activeSection="Products" headerContent={header} onNavigate={(title) => openInfo(title, "Save your product edit draft before leaving. This seller section is being prepared page by page.")}>
    {!product || !record || !data ? <section className={base.panel}><h2>Product not found</h2><p>This product is not in the current browser catalogue.</p><Link href="/admin/products" className={common.outlineButton}>Back to Products</Link></section> : <div className={styles.page}>
      <section className={styles.product}><Image src={cover?.url || (product.image ? storeProductImages[product.image] : storeProductImages["solitaire-ring"])} unoptimized={Boolean(cover)} alt={cover?.alt || (product.image ? product.name : "Example product image")} width={125} height={85} /><div><h2>{product.name}<span className={styles.badge} data-status={product.status}>{status}</span></h2><p>SKU: {product.sku}<span> · Product ID: {product.id}</span></p><p className={styles.category}>Category: {product.category} › {record.base.subcategory}</p></div><div className={styles.productActions}><small>Sample catalogue · live store not connected</small><button type="button" className={common.outlineButton} onClick={() => previewDialog.current?.showModal()}>Preview Product ↗</button></div></section>
      <nav className={styles.steps} aria-label="Edit product steps"><ol>{steps.map((title, index) => <li key={title} data-current={index === 0}><span>{index + 1}</span><button type="button" aria-current={index === 0 ? "step" : undefined} onClick={() => { if (index > 0) continueToStep(index); }}><span>{title}</span><small>{shortSteps[index]}</small></button></li>)}</ol></nav>
      <div className={styles.columns}>
        <form id="edit-product-basic-form" className={`${styles.form} ${base.panel}`} onSubmit={submit}><h2>Basic Information</h2><p className={base.description}>Update the basic details of your product.</p><label className={styles.field}>Product Name <b>*</b><input required maxLength={120} value={data.name} onChange={(event) => update("name", event.target.value)} /><small>{data.name.length}/120</small></label><label className={styles.field}>Short Description <b>*</b><textarea required maxLength={300} rows={3} value={data.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} /><small>{data.shortDescription.length}/300</small></label><div className={styles.fullDescription}><label id="edit-product-description-label">Full Description</label><StoreStoryEditor key={`${productId}-${editorReset}-${initial.editorKey}`} value={data.fullDescription} onChange={(value) => update("fullDescription", value)} maxLength={2000} labelId="edit-product-description-label" placeholder="Describe the materials, craftsmanship and details of your product." /><small>{storyText(data.fullDescription).length}/2000</small></div><div className={styles.fieldPair}><label className={styles.field}>Category <b>*</b><select value={data.category} required onChange={(event) => setEdits({ ...data, category: event.target.value, subcategory: subcategories[event.target.value][0] })}>{categoriesForType(data.type).map((category) => <option key={category}>{category}</option>)}</select></label><label className={styles.field}>Subcategory <b>*</b><select value={data.subcategory} required onChange={(event) => update("subcategory", event.target.value)}>{subcategories[data.category].map((subcategory) => <option key={subcategory}>{subcategory}</option>)}</select></label></div><label className={styles.field}>Collection<select value={data.collection} onChange={(event) => update("collection", event.target.value)}><option value="">No collection</option>{choices.map((collection) => <option key={collection}>{collection}</option>)}</select></label><div className={styles.field}><label htmlFor="edit-product-tag-input">Tags</label><div className={styles.tags}>{data.tags.map((tag) => <span key={tag}>{tag}<button type="button" aria-label={`Remove tag ${tag}`} onClick={() => update("tags", data.tags.filter((item) => item !== tag))}><CloseIcon /></button></span>)}<input id="edit-product-tag-input" value={tagInput} onChange={(event) => setTagInput(event.target.value)} maxLength={40} placeholder="Add a tag and press Enter" onKeyDown={(event) => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addTag(); } }} onBlur={() => addTag()} /></div></div></form>
        <aside className={`${styles.statusPanel} ${base.panel}`}><h2>Product Status</h2><div className={styles.statusHeading}><span className={styles.badge} data-status={product.status}>{status}</span><button type="button" className={common.outlineButton} onClick={() => openInfo("View on Store", "A live storefront is not connected. The published state shown here belongs to the sample catalogue.")}>View on Store ↗</button></div><p className={styles.muted}>This is the current sample catalogue status.</p><div className={styles.versions}><section><h3>Last Approved Version</h3><strong>Not connected</strong><small>Catalogue baseline v1.0</small><span className={styles.neutral}>Approval unavailable</span></section><section><h3>Current Draft</h3><strong>{version}</strong><span className={styles.badge}>{dirty ? "Unsaved changes" : draftChanged.length ? "Saved draft" : "No changes"}</span><small>{lastEdit ? `Last saved: ${dateLabel(lastEdit.at)}` : "No edit draft saved yet"}</small></section></div><div className={styles.moderation}><span>Moderation &amp; Compliance</span><span className={styles.neutral}>Not connected</span></div><Link href={`/admin/products/${encodeURIComponent(productId)}/compliance-hold`} className={styles.complianceLink}>Compliance Hold / Recall ?</Link><Link href={`/admin/products/${encodeURIComponent(productId)}/ip-complaint`} className={styles.complianceLink}>IP Complaint / Objection &rarr;</Link><div className={styles.notice}><span>ⓘ</span><div><strong>Certain changes may require review</strong><p>Updates to jewellery details, certificates, operator information, traceability or safety warnings may require review. Saving this draft keeps the catalogue version unchanged.</p></div></div>{conflict && <p className={styles.conflict} role="alert">The catalogue has changed since this edit draft was created. Discard the draft to reload current information.</p>}<section className={styles.history}><header><h3>Edit History</h3><button type="button" onClick={() => setExpandedHistory(!expandedHistory)}>{expandedHistory ? "Show Less" : "View All"} →</button></header>{(expandedHistory ? record.history.slice().reverse() : record.history.slice(-4).reverse()).map((entry) => <article key={`${entry.version}-${entry.at}`}><strong>v1.{entry.version}</strong><div><time dateTime={entry.at}>{dateLabel(entry.at)}</time><p>{entry.action === "discarded" ? "Draft discarded; catalogue restored" : "Draft saved in this browser"}</p>{entry.fields.length > 0 && <ul>{entry.fields.map((field) => <li key={field}>{editFieldNames[field]} {entry.action === "discarded" ? "restored" : "updated"}</li>)}</ul>}</div><span className={styles.badge}>{entry.action === "discarded" ? "Discarded" : "Draft"}</span></article>)}{!record.history.length && <p className={styles.muted}>Your saved changes will appear here. No edit history has been recorded in this browser.</p>}</section></aside>
      </div>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}<footer className={styles.actions}><div className={styles.safety}><ShieldCheckIcon /><p><strong>Product Safety Reminder</strong><small>Check that applicable safety information, markings and supporting product details remain accurate.</small></p></div><button type="button" className={common.outlineButton} onClick={discardChanges}>Discard Changes</button><button type="button" className={common.outlineButton} onClick={() => saveDraft()}>Save Draft</button><button type="submit" form="edit-product-basic-form" className={common.continueButton}><span>Continue to {detailTitle}</span><small>Continue</small><ArrowRightIcon /></button></footer>
    </div>}
    <dialog ref={dialog} className={common.dialog} aria-labelledby="edit-product-info-title"><header className={styles.dialogHeader}><h2 id="edit-product-info-title">{info.title}</h2><button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
    <dialog ref={previewDialog} className={`${common.dialog} ${styles.previewDialog}`} aria-labelledby="edit-product-preview-title"><header className={styles.dialogHeader}><h2 id="edit-product-preview-title">{data?.name || "Product Preview"}</h2><button type="button" aria-label="Close product preview" onClick={() => previewDialog.current?.close()}><CloseIcon /></button></header>{product && <Image src={cover?.url || (product.image ? storeProductImages[product.image] : storeProductImages["solitaire-ring"])} unoptimized={Boolean(cover)} alt={product.name} width={450} height={350} />}<p>{data?.shortDescription}</p>{data && <StoryContent blocks={data.fullDescription} />}<p className={styles.muted}>Edit draft preview · changes are not published.</p></dialog>
  </SellerOnboardingFrame>;
}
