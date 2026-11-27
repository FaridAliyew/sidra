"use client";

import Image from "next/image";
import { useSellerProfile } from "./SellerSessionBoundary";
import { readLinkedMedia } from "@/lib/seller-workspace/product-draft-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon, DiamondIcon, GridIcon, HelpCircleIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { PRODUCT_BASIC_KEY, parseProductBasic, productBasicIssues } from "./product-basic-model";
import { jewelleryDraftKey, jewelleryReadyKey, parseJewelleryDraft, jewelleryIssues } from "./product-jewellery-model";
import { loadProductMedia, saveProductMedia, mediaAccept, mediaFileIssue, mediaLimits, mediaReadiness, mediaViews, reorderImages, type MediaKind, type MediaView, type ProductMediaAsset } from "./product-media-model";
import { storeProductImages } from "./store-product-images";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import stepsStyle from "./ProductJewelleryDetails.module.css";
import styles from "./ProductMedia.module.css";

type MediaItem = ProductMediaAsset & { url: string };
type MediaState = { owner: string; items: MediaItem[]; loaded: boolean; dirty: boolean };

function subscribe(callback: () => void) {
  const events = ["storage", "sidra-product-basic-updated", "sidra-product-jewellery-updated", "sidra-product-compliance-updated"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}

function snapshot() {
  try {
    const basic = sessionStorage.getItem(PRODUCT_BASIC_KEY) || "";
    const { id } = parseProductBasic(basic);
    return JSON.stringify({ basic, details: id ? sessionStorage.getItem(jewelleryDraftKey(id)) || "" : "", ready: id ? sessionStorage.getItem(jewelleryReadyKey(id)) || "" : "" });
  } catch { return ""; }
}

function inspectFile(file: File, kind: MediaKind, url: string): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve, reject) => {
    if (kind === "model") { resolve({ width: 0, height: 0, duration: 0 }); return; }
    const element = kind === "image" ? new window.Image() : document.createElement("video");
    const timeout = window.setTimeout(() => finish(new Error("This file could not be read. Try another file.")), 15000);
    function finish(error?: Error) {
      clearTimeout(timeout);
      element.onload = null;
      element.onerror = null;
      if (element instanceof HTMLVideoElement) element.onloadedmetadata = null;
      if (error) reject(error);
      else if (element instanceof HTMLImageElement) resolve({ width: element.naturalWidth, height: element.naturalHeight, duration: 0 });
      else if (!Number.isFinite(element.duration) || element.duration <= 0 || element.duration > 60) reject(new Error("Videos must be no longer than 60 seconds."));
      else resolve({ width: element.videoWidth, height: element.videoHeight, duration: element.duration });
      if (element instanceof HTMLVideoElement) { element.removeAttribute("src"); element.load(); }
    }
    element.onerror = () => finish(new Error("The file is damaged or its format cannot be previewed in this browser."));
    if (element instanceof HTMLImageElement) element.onload = () => finish();
    else { element.preload = "metadata"; element.onloadedmetadata = () => finish(); }
    element.src = url;
  });
}

function UploadIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6" /></svg>;
}

export function ProductMedia() {
  const router = useRouter();
  const actor = useSellerProfile();
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const initial = useMemo(() => {
    let saved = { basic: "", details: "", ready: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Show an empty listing. */ }
    const basic = parseProductBasic(saved.basic);
    const details = parseJewelleryDraft(saved.details, basic.id);
    return { basic, detailsReady: Boolean(saved.ready && saved.ready === JSON.stringify(details) && !jewelleryIssues(details, basic, Boolean(details.certificate)).length) };
  }, [raw]);
  const { basic } = initial;
  const [state, setState] = useState<MediaState>({ owner: "", items: [], loaded: false, dirty: false });
  const items = state.owner === basic.id ? state.items : [];
  const loaded = state.owner === basic.id && state.loaded;
  const images = items.filter((item) => item.kind === "image");
  const videos = items.filter((item) => item.kind === "video");
  const models = items.filter((item) => item.kind === "model");
  const [kind, setKind] = useState<MediaKind>("image");
  const [selection, setSelection] = useState("");
  const current = items.find((item) => item.id === selection) || images[0] || videos[0];
  const [previewMode, setPreviewMode] = useState("product");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [fileError, setFileError] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [previewAsset, setPreviewAsset] = useState<MediaItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const generation = useRef(0);
  const uploading = useRef(false);
  const dragId = useRef("");
  const urls = useRef(new Set<string>());
  const readiness = mediaReadiness(items);
  const basicReady = Boolean(basic.id && !productBasicIssues(basic).length);
  const completed = [basicReady, initial.detailsReady, readiness.ready, false, false, false];
  const readyCount = completed.filter(Boolean).length;
  const detailTitle = basic.type === "physical" || basic.type === "custom" ? "Jewellery Details" : "Product Details";
  const steps = ["Basic Info", detailTitle, "Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"];

  useEffect(() => {
    let cancelled = false;
    const owner = basic.id;
    const activeUrls = urls.current;
    loadProductMedia(owner).then((assets) => {
      if (cancelled) return;
      const restored = assets.map((asset) => { const url = URL.createObjectURL(asset.blob); activeUrls.add(url); return { ...asset, url }; });
      setState({ owner, items: restored, loaded: true, dirty: false });
      setBusy(false); setSaving(false);
    }).catch(() => {
      if (!cancelled) { setState({ owner, items: [], loaded: false, dirty: false }); setFileError("Saved media could not be loaded. Allow local browser storage, then reload this page to try again."); }
    });
    return () => { cancelled = true; generation.current += 1; activeUrls.forEach((url) => URL.revokeObjectURL(url)); activeUrls.clear(); };
  }, [basic.id]);

  useEffect(() => {
    if (!state.dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.dirty]);

  useEffect(() => {
    if (!actor?.id || !basic.id) return;
    const controller = new AbortController();
    readLinkedMedia(actor.id, basic.id, controller.signal).then(result => {
      if (!controller.signal.aborted && result) setFeedback(result.records.length + " canonical media references returned. Local image/video/3D files are not confirmed uploads; no public binary upload mapping is documented." + (result.gap ? " " + result.gap : ""));
    }).catch(error => { if (!controller.signal.aborted) setFeedback(error instanceof Error ? error.message : "Canonical media references could not be read. Local files are unchanged."); });
    return () => controller.abort();
  }, [actor?.id, basic.id]);

  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function changeItems(change: (previous: MediaItem[]) => MediaItem[]) {
    setState((previous) => previous.owner === basic.id ? { ...previous, items: change(previous.items), dirty: true } : previous);
    setFeedback("");
  }
  async function upload(files: FileList | File[] | null, target: MediaKind) {
    if (!files || !files.length) return;
    if (!basic.id || !loaded) { setFileError("Save Basic Info first and wait for your media to load."); return; }
    if (uploading.current || saving) return;
    uploading.current = true; setBusy(true); setFileError("");
    const version = generation.current;
    const added: MediaItem[] = [];
    const errors: string[] = [];
    const existing = items.filter((item) => item.kind === target);
    for (const file of Array.from(files)) {
      if (existing.length + added.length >= mediaLimits[target].count) { errors.push(`Maximum ${mediaLimits[target].count} ${target} files allowed.`); break; }
      const issue = mediaFileIssue(file, target);
      if (issue) { errors.push(`${file.name}: ${issue}`); continue; }
      if ([...existing, ...added].some((item) => item.name === file.name && item.size === file.size && item.type === file.type)) { errors.push(`${file.name} is already in the gallery.`); continue; }
      const url = URL.createObjectURL(file); urls.current.add(url);
      try {
        const dimensions = await inspectFile(file, target, url);
        added.push({ id: crypto.randomUUID(), kind: target, name: file.name, type: file.type, size: file.size, ...dimensions, view: "Other", alt: "", blob: file, url });
      } catch (error) { URL.revokeObjectURL(url); urls.current.delete(url); errors.push(`${file.name}: ${error instanceof Error ? error.message : "Cannot read this file."}`); }
      if (version !== generation.current) break;
    }
    uploading.current = false;
    if (version !== generation.current) { added.forEach((item) => { URL.revokeObjectURL(item.url); urls.current.delete(item.url); }); return; }
    changeItems((previous) => [...previous, ...added]);
    if (added.length) setSelection(added[0].id);
    setFileError(errors.join(" ")); setBusy(false);
  }
  function remove(id: string) {
    const asset = items.find((item) => item.id === id);
    if (asset) { URL.revokeObjectURL(asset.url); urls.current.delete(asset.url); }
    changeItems((previous) => previous.filter((item) => item.id !== id));
  }
  function reorder(source: string, target: string) { changeItems((previous) => reorderImages(previous, source, target)); }
  function chooseFiles(target: MediaKind) { setKind(target); if (picker.current) { picker.current.accept = mediaAccept[target]; picker.current.click(); } }
  function preview(asset: MediaItem) { setPreviewAsset(asset); previewDialog.current?.showModal(); }
  async function saveDraft(continueAfter = false, destination = "/admin/products/new/variants-inventory") {
    if (!basic.id) { setFeedback("Save Basic Info before saving media."); return; }
    if (busy || saving || !loaded) return;
    if (continueAfter && (!basicReady || !initial.detailsReady)) { setFeedback("Complete the preceding product information steps before continuing."); return; }
    if (continueAfter && !readiness.ready) { setFeedback("Before continuing, complete: " + readiness.missing.join("; ") + ". Assign image views using the menus under the gallery images. Video and 3D models are optional."); return; }
    setSaving(true);
    const version = generation.current;
    try {
      await saveProductMedia(basic.id, items.map((item) => { const { id, kind, name, type, size, width, height, duration, view, alt, blob } = item; return { id, kind, name, type, size, width, height, duration, view, alt, blob }; }));
      if (version !== generation.current) return;
      setState((previous) => ({ ...previous, dirty: false }));
      setFeedback("Media draft saved in this browser. Your product remains unpublished. Public binary image/video upload and 3D media mapping are not documented; files, ordering, image views and alt text remain local.");
      // Local media readiness permits the next draft step; an optional metadata read must not delay navigation.
      if (continueAfter) { router.push(destination); return; }
      if (actor?.id) {
        try {
          const result = await readLinkedMedia(actor.id, basic.id);
          if (version !== generation.current) return;
          if (result) setFeedback("Media draft saved locally. " + result.records.length + " canonical media references were read, but no selected local binary was uploaded or matched to those references. Public image/video upload, 3D, metadata updates and deletion need backend contracts." + (result.gap ? " " + result.gap : ""));
        } catch(error) { if (version === generation.current) setFeedback("Media draft saved locally. Canonical media read was not confirmed. " + (error instanceof Error ? error.message : "Your local files remain available.")); }
      }
    } catch { if (version === generation.current) setFeedback("Media could not be saved. The browser may be out of storage space. Remove large files and try again."); }
    finally { if (version === generation.current) setSaving(false); }
  }

  const header = <section className={`${base.hero} ${styles.hero}`}><Image src={hero} alt="Diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><Link href="/admin/products">← Back to Products</Link><h1>Add Product</h1><p>Upload high-quality images, videos and 3D models to showcase your jewellery. Clear, detailed visuals help build trust and increase sales.</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></section>;
  const footer = <footer className={base.footer}><Link href="/">SIDRA<span>JEWELLERY LIVES FURTHER</span></Link><nav aria-label="Product media footer">{["Help", "Terms", "Privacy", "Contact"].map((title) => <button type="button" key={title} onClick={() => openInfo(title, title === "Help" || title === "Contact" ? "Save your media before leaving. Seller support is not connected yet." : "Seller policies will be available before seller services open.")}>{title}</button>)}</nav></footer>;
  const counts = { image: images.length, video: videos.length, model: models.length };
  const instructions = { image: "JPG, JPEG, PNG, WEBP (Max 10 MB per image)", video: "MP4, MOV (Max 100 MB, up to 1 minute)", model: "GLB, GLTF (Max 50 MB). Include resources within the model file." };
  const displayed = kind === "image" ? images : kind === "video" ? videos : models;

  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard activeSection="Products" messageCount={4} headerContent={header} footerContent={footer} onNavigate={(title) => openInfo(title, "Save your media before leaving. This seller section is being prepared page by page.")}>
    <nav className={`${stepsStyle.steps} ${styles.steps}`} aria-label="Add product steps"><ol>{steps.map((title, index) => <li key={title} data-current={index === 2} data-complete={completed[index]}>{index < 2 ? <Link href={["/admin/products/new", "/admin/products/new/jewellery-details"][index]}><span>{completed[index] ? <CheckIcon /> : index + 1}</span><span><small>{index + 1}</small>{title}</span></Link> : <button type="button" aria-current={index === 2 ? "step" : undefined} onClick={() => { if (index === 3) void saveDraft(true); else if (index === 4) void saveDraft(true, "/admin/products/new/pricing-discount"); else if (index === 5) void saveDraft(true, "/admin/products/new/review-submit"); }}><span>{index === 2 ? "3" : ""}</span><span><small>{index + 1}</small>{title}</span></button>}</li>)}</ol></nav>
    <input ref={picker} type="file" hidden multiple accept={mediaAccept[kind]} onChange={(event) => { void upload(event.target.files, kind); event.target.value = ""; }} />
    <div className={`${base.columns} ${styles.columns}`}><div className={styles.main}>
      <section className={base.panel}><header className={styles.sectionHeading}><h2>Upload Media</h2><div className={styles.tabs} role="tablist" aria-label="Media type" onKeyDown={(event) => { const kinds: MediaKind[] = ["image", "video", "model"]; let index = kinds.indexOf(kind); if (event.key === "ArrowRight") index = (index + 1) % 3; else if (event.key === "ArrowLeft") index = (index + 2) % 3; else if (event.key === "Home") index = 0; else if (event.key === "End") index = 2; else return; event.preventDefault(); setKind(kinds[index]); document.getElementById(`media-tab-${kinds[index]}`)?.focus(); }}>{(["image", "video", "model"] as const).map((value) => <button key={value} type="button" role="tab" id={`media-tab-${value}`} aria-controls="media-gallery" tabIndex={kind === value ? 0 : -1} aria-selected={kind === value} onClick={() => setKind(value)}>{value === "image" ? "Images" : value === "video" ? "Videos" : "3D Models"} ({counts[value]}/{mediaLimits[value].count})</button>)}</div></header><button type="button" className={styles.dropzone} disabled={busy || saving || !loaded} onClick={() => chooseFiles(kind)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void upload(event.dataTransfer.files, kind); }}><UploadIcon /><strong>{busy ? "Reading media files…" : !loaded ? "Loading saved media…" : `Drag and drop ${kind === "image" ? "images" : kind === "video" ? "videos" : "3D models"}, or click to upload`}</strong><small>{instructions[kind]}</small><span>Upload Files</span></button><div className={styles.guidelines}>{[["▣", "High resolution", "min. 1080 × 1440"], ["▯", "Consistent aspect ratio", "3:4 recommended"], ["▧", "Clean background", "preferably white or neutral"], ["↟", "Show multiple angles", "front, side, detail, on-hand"]].map(([icon, title, text]) => <div key={title}><span aria-hidden="true">{icon}</span><p>{title}<small>{text}</small></p></div>)}</div>{fileError && <p className={styles.error} role="alert">{fileError}</p>}</section>
      <section inert={busy || saving} id="media-gallery" className={base.panel} role="tabpanel" aria-labelledby={`media-tab-${kind}`}><header className={styles.sectionHeading}><div><h2>{kind === "image" ? "Media Gallery" : kind === "video" ? "Videos" : "3D Models"} ({displayed.length})</h2><p className={base.description}>Drag to reorder. The first image will be used as the featured image.</p></div><button type="button" className={common.outlineButton} disabled={images.length < 2 || busy || saving} onClick={() => changeItems((previous) => [...previous].sort((a, b) => a.kind === "image" && b.kind === "image" ? mediaViews.indexOf(a.view) - mediaViews.indexOf(b.view) : a.kind === "image" ? -1 : b.kind === "image" ? 1 : 0))}><GridIcon />Auto Organize</button></header><div className={styles.gallery}>
        {displayed.map((asset, index) => <article className={styles.tile} key={asset.id} data-featured={asset.kind === "image" && index === 0} data-selected={current?.id === asset.id} draggable={asset.kind === "image" && !saving && !busy} onDragStart={(event) => { dragId.current = asset.id; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", asset.id); }} onDragEnd={() => { dragId.current = ""; }} onDragOver={(event) => { if (dragId.current) event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (dragId.current) reorder(dragId.current, asset.id); dragId.current = ""; }}><div className={styles.tileImage}><button type="button" className={styles.imageButton} onClick={() => { setSelection(asset.id); preview(asset); }} aria-label={`Preview ${asset.name}`}>{asset.kind === "image" ? <Image src={asset.url} alt={asset.alt || asset.view} fill unoptimized sizes="(min-width: 1024px) 180px, 45vw" /> : asset.kind === "video" ? <><video src={asset.url} preload="metadata" muted /><span className={styles.play}>▶</span></> : <DiamondIcon />}</button><span className={styles.number}>{index + 1}</span>{asset.kind === "image" && index === 0 && <span className={styles.featured}>Featured</span>}<details className={styles.itemMenu}><summary aria-label={`Actions for ${asset.name}`}>···</summary><div>{asset.kind === "image" && <><button type="button" disabled={index === 0} onClick={() => reorder(asset.id, images[0].id)}>Set as featured</button><button type="button" disabled={index === 0} onClick={() => reorder(asset.id, images[index - 1].id)}>Move earlier</button><button type="button" disabled={index === images.length - 1} onClick={() => reorder(asset.id, images[index + 1].id)}>Move later</button><button type="button" onClick={() => setSelection(asset.id)}>Edit alt text</button></>}<button type="button" onClick={() => remove(asset.id)}>Remove file</button></div></details></div>{asset.kind === "image" ? <label className={styles.viewLabel}><span className={base.srOnly}>Image view for {asset.name}</span><select value={asset.view} onChange={(event) => changeItems((previous) => previous.map((item) => item.id === asset.id ? { ...item, view: event.target.value as MediaView } : item))}>{mediaViews.map((view) => <option key={view}>{view}</option>)}</select></label> : <p className={styles.filename}>{asset.name}</p>}<small>{asset.kind === "image" ? `${asset.width} × ${asset.height}` : `${(asset.size / 1024 / 1024).toFixed(1)} MB${asset.kind === "video" ? ` · ${Math.round(asset.duration)} sec` : ""}`}</small></article>)}
        {displayed.length === 0 && (kind === "image" ? mediaViews.slice(0, 8) : [kind === "video" ? "Product video" : "3D model"]).map((view) => <button type="button" key={view} className={styles.emptyTile} disabled={busy || saving || !loaded} onClick={() => chooseFiles(kind)}><span><UploadIcon /></span><strong>{view}</strong><small>Add {kind === "image" ? "image" : kind === "video" ? "video" : "model"}</small></button>)}
      </div></section>
      <div inert={busy || saving} className={styles.extras}><section className={base.panel}><h2>Add Video</h2><p className={base.description}>Show your product in motion. Video can increase buyer engagement and conversion.</p>{videos.map((asset) => <div className={styles.videoRow} key={asset.id}><button type="button" className={styles.videoThumb} onClick={() => preview(asset)} aria-label={`Play ${asset.name}`}><video src={asset.url} preload="metadata" muted /><span>▶</span></button><div><strong>{asset.name}</strong><small>{(asset.size / 1024 / 1024).toFixed(1)} MB · {Math.round(asset.duration)} sec</small></div><button type="button" onClick={() => remove(asset.id)} aria-label={`Remove ${asset.name}`}><CloseIcon /></button></div>)}<button type="button" className={common.outlineButton} disabled={busy || saving || !loaded} onClick={() => chooseFiles("video")}><UploadIcon />Upload Video</button><p className={styles.hint}>MP4, MOV (Max 100 MB, up to 1 min)</p></section><section className={base.panel}><h2>Add 3D Model</h2><p className={base.description}>Let customers view your product in 3D.</p><button type="button" className={`${styles.dropzone} ${styles.modelDropzone}`} disabled={busy || saving || !loaded} onClick={() => chooseFiles("model")} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void upload(event.dataTransfer.files, "model"); }}><DiamondIcon /><strong>Upload 3D Model</strong><small>GLB, GLTF (Max 50 MB)</small></button>{models.map((asset) => <div className={styles.modelRow} key={asset.id}><a href={asset.url} download={asset.name}>{asset.name}</a><button type="button" onClick={() => remove(asset.id)} aria-label={`Remove ${asset.name}`}><CloseIcon /></button></div>)}</section></div>
      <section className={base.panel}><h2>Image Alt Text <small>(Optional)</small></h2><p className={base.description}>Add descriptive text to improve accessibility and SEO.</p>{current?.kind === "image" ? <div className={styles.altText}><Image src={current.url} alt="Selected image" width={54} height={54} unoptimized /><label><span className={base.srOnly}>Alt text for {current.name}</span><input value={current.alt} maxLength={160} placeholder="Describe this image and the jewellery shown." disabled={saving} onChange={(event) => changeItems((previous) => previous.map((item) => item.id === current.id ? { ...item, alt: event.target.value } : item))} /><small>{current.alt.length}/160</small></label></div> : <p className={styles.hint}>Select an uploaded image to add alt text.</p>}</section>
      {feedback && <p className={base.feedback} role="status">{feedback}</p>}<footer className={`${base.actions} ${styles.actions}`}><Link href="/admin/products/new/jewellery-details" className={common.outlineButton}>← Back to Jewellery Details</Link><div><button type="button" className={common.outlineButton} disabled={busy || saving || !loaded} onClick={() => void saveDraft()}>{saving ? "Saving…" : "Save Draft"}</button><button type="button" className={common.continueButton} disabled={busy || saving || !loaded} onClick={() => void saveDraft(true)}>Continue to Variants &amp; Inventory<ArrowRightIcon /></button></div></footer>
    </div><aside className={base.rail}><section className={base.panel}><h2>Listing Readiness</h2><div className={base.readiness}><div className={base.donut} role="img" aria-label={`${readyCount} of 6 steps complete`} style={{ background: `conic-gradient(#efa94b ${readyCount * 360 / 6}deg, #eeeae2 0deg)` }}><span>{readyCount}/6</span></div><p>Complete all required steps to publish your product.</p></div><ul className={base.checklist}>{steps.map((title, index) => <li key={title} data-complete={completed[index]} data-current={index === 2}><span>{completed[index] ? <CheckIcon /> : index === 2 ? "•" : ""}</span>{title}</li>)}</ul></section>
      <section className={`${base.panel} ${styles.preview}`}><h2>Product Preview</h2><div className={styles.previewImage}>{images[0] ? <Image src={images[0].url} alt={images[0].alt || images[0].view} fill unoptimized sizes="300px" /> : <><Image src={storeProductImages["solitaire-ring"]} alt="Example product image" fill sizes="300px" /><small>Example image · upload your own</small></>}</div><h3>{basic.name || "Product Name"}</h3><p>{basic.shortDescription || "Your product description will appear here."}</p><div className={styles.previewTabs}><button type="button" aria-pressed={previewMode === "product"} onClick={() => setPreviewMode("product")}>Product Page</button><button type="button" aria-pressed={previewMode === "search"} onClick={() => setPreviewMode("search")}>Search Card</button></div><div className={styles.previewImage} data-mode={previewMode}>{current ? current.kind === "image" ? <Image src={current.url} alt={current.alt || current.view} fill unoptimized sizes="300px" /> : current.kind === "video" ? <video src={current.url} controls preload="metadata" /> : <DiamondIcon /> : <span>No media uploaded</span>}{images.length > 1 && previewMode === "product" && <div className={styles.carouselControls}><button type="button" aria-label="Previous image" onClick={() => setSelection(images[(images.findIndex((item) => item.id === current?.id) - 1 + images.length) % images.length].id)}>‹</button><button type="button" aria-label="Next image" onClick={() => setSelection(images[(images.findIndex((item) => item.id === current?.id) + 1) % images.length].id)}>›</button></div>}</div><div className={styles.thumbnails}>{[...images, ...videos].map((asset) => <button type="button" key={asset.id} aria-label={`Select ${asset.name}`} aria-pressed={current?.id === asset.id} onClick={() => setSelection(asset.id)}>{asset.kind === "image" ? <Image src={asset.url} alt="" width={40} height={40} unoptimized /> : <span>▶</span>}</button>)}</div></section>
      <section className={base.panel}><header className={styles.sectionHeading}><h2>Media Requirements</h2><button type="button" className={styles.textButton} onClick={() => openInfo("Media Guide", "Add at least four images of the actual product. Assign Front View, Side View and Macro / Close-up using the gallery menus. We recommend a clean background, 1080 × 1440 resolution and a consistent 3:4 ratio. Use the first image as the featured image. Video and 3D models are optional.")}>View Guide →</button></header><ul className={styles.requirements}>{[...readiness.required, ...readiness.recommendations.map((item) => ({ ...item, count: "" })), { title: "Video (optional)", ready: videos.length > 0, count: `${videos.length}/10` }, { title: "3D model (optional)", ready: models.length > 0, count: `${models.length}/5` }].map((item) => <li key={item.title} data-ready={item.ready}><span>{item.ready ? <CheckIcon /> : "○"}</span>{item.title}<small>{item.count}</small></li>)}</ul></section><section className={`${base.panel} ${base.help}`}><HelpCircleIcon /><div><h2>Need Help?</h2><p>Our support team is here to help you create the perfect listing.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Product Media Help", "Upload supported media files, select image views, and save your draft. Saved files are kept in this browser; they are not uploaded to a server yet.")}>View Help Center<ArrowRightIcon /></button></section>
    </aside></div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="media-info-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><h2 id="media-info-title">{info.title}</h2><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
    <dialog ref={previewDialog} className={styles.previewDialog} aria-label="Media preview" onClose={() => { const video = previewDialog.current?.querySelector("video"); video?.pause(); }} onClick={(event) => { if (event.target === event.currentTarget) previewDialog.current?.close(); }}><header><h2>{previewAsset?.name}</h2><button type="button" aria-label="Close preview" onClick={() => previewDialog.current?.close()}><CloseIcon /></button></header>{previewAsset?.kind === "image" ? <Image src={previewAsset.url} alt={previewAsset.alt || previewAsset.view} width={1000} height={1000} unoptimized /> : previewAsset?.kind === "video" ? <video src={previewAsset.url} controls preload="metadata" /> : previewAsset ? <p><a href={previewAsset.url} download={previewAsset.name}>Download {previewAsset.name}</a>. A 3D viewer will be connected with the storefront.</p> : null}</dialog>
  </SellerOnboardingFrame>;
}
