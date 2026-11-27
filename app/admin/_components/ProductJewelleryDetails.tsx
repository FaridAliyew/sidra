"use client";

import Image from "next/image";
import { useSellerProfile } from "./SellerSessionBoundary";
import { readLinkedListing, saveLinkedJewellery, type LinkedListing } from "@/lib/seller-workspace/product-draft-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon, HelpCircleIcon, ShieldCheckIcon } from "@/components/Icons";
import hero from "@/app/images/brands/hero.png";
import { SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { parseProductBasic, productBasicIssues, PRODUCT_BASIC_KEY } from "./product-basic-model";
import { validateIdFile } from "./identity-verification-model";
import { storeProductImages } from "./store-product-images";
import { agencies, clarities, colors, cuts, finishes, gemstones, hallmarks, jewelleryDraftKey, jewelleryIssues, jewelleryReadyKey, metals, origins, parseJewelleryDraft, positiveMeasurement, purities, settings, shapes, type ProductJewelleryData } from "./product-jewellery-model";
import common from "./IdentityVerification.module.css";
import base from "./AddProductBasic.module.css";
import styles from "./ProductJewelleryDetails.module.css";

type CertificateFile = { owner: string; file: File; url: string };
type ChoiceProps = { id: string; label: string; value: string; options: readonly string[]; onChange: (value: string) => void; required?: boolean; empty?: string; help?: () => void };

function Choice({ id, label, value, options, onChange, required = false, empty, help }: ChoiceProps) {
  return <div className={styles.field}><div className={styles.fieldHeading}><label htmlFor={id}>{label}{required && <b> *</b>}</label>{help && <button type="button" aria-label={`About ${label}`} onClick={help}>ⓘ</button>}</div><select id={id} value={value} required={required} onChange={(event) => onChange(event.target.value)}>{empty !== undefined && <option value="">{empty}</option>}{options.map((option) => <option key={option}>{option}</option>)}</select></div>;
}

function Measurement({ id, label, value, onChange, unit, max, required = false, help }: { id: string; label: string; value: string; onChange: (value: string) => void; unit: string; max: number; required?: boolean; help?: () => void }) {
  return <div className={styles.field}><div className={styles.fieldHeading}><label htmlFor={id}>{label}{required && <b> *</b>}</label>{help && <button type="button" aria-label={`About ${label}`} onClick={help}>ⓘ</button>}</div><div className={styles.measurement}><input id={id} type="number" inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} min="0.001" max={max} step="0.001" placeholder="0.00" required={required} /><span>{unit}</span></div></div>;
}

function subscribe(callback: () => void) {
  for (const event of ["storage", "sidra-product-basic-updated", "sidra-product-jewellery-updated"]) window.addEventListener(event, callback);
  return () => { for (const event of ["storage", "sidra-product-basic-updated", "sidra-product-jewellery-updated"]) window.removeEventListener(event, callback); };
}

function snapshot() {
  try {
    const rawBasic = sessionStorage.getItem(PRODUCT_BASIC_KEY) || "";
    const basic = parseProductBasic(rawBasic);
    return JSON.stringify({ basic: rawBasic, details: basic.id ? sessionStorage.getItem(jewelleryDraftKey(basic.id)) || "" : "" });
  } catch { return ""; }
}

function linkedJewelleryData(base: ProductJewelleryData, listing: LinkedListing | null): ProductJewelleryData {
  const attributes = listing?.jewelleryAttributes;
  if (!attributes) return base;
  // GOLD has no color information; never infer Yellow/White/Rose from that enum.
  const exactMetals: Record<string, string> = { SILVER: 'Silver', PLATINUM: 'Platinum', PALLADIUM: 'Palladium', OTHER: 'Other' };
  const metal = exactMetals[attributes.metal] || base.metal;
  return {...base, metal,
    purity: attributes.karat && purities[metal].includes(attributes.karat) ? attributes.karat : base.purity,
    weight: Number.isFinite(attributes.weightGrams) && attributes.weightGrams > 0 ? String(attributes.weightGrams) : base.weight,
    gemstone: attributes.gemstone && gemstones.includes(attributes.gemstone) ? attributes.gemstone : base.gemstone,
    hallmark: hallmarks.includes(attributes.hallmark) ? attributes.hallmark : base.hallmark};
}

export function ProductJewelleryDetails() {
  const router = useRouter();
  const actor = useSellerProfile();
  const [linked, setLinked] = useState<{actorId:number;draftId:string;listing:LinkedListing}|null>(null);
  const saving = useRef(false);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const initial = useMemo(() => {
    let saved = { basic: "", details: "" };
    try { if (raw) saved = JSON.parse(raw); } catch { /* Use empty product specifications. */ }
    const basic = parseProductBasic(saved.basic);
    return { basic, details: parseJewelleryDraft(saved.details, basic.id), hasLocalDetails: Boolean(saved.details) };
  }, [raw]);
  const basic = initial.basic;
  const [edits, setEdits] = useState<ProductJewelleryData | null>(null);
  const remote = linked?.actorId === actor?.id && linked?.draftId === basic.id ? linked.listing : null;
  const data = edits?.productId === basic.id ? edits : initial.hasLocalDetails ? initial.details : linkedJewelleryData(initial.details, remote);
  const [certificate, setCertificate] = useState<CertificateFile | null>(null);
  const activeCertificate = certificate?.owner === basic.id ? certificate : null;
  const [fileError, setFileError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const jewellery = basic.type === "physical" || basic.type === "custom";
  const hasStone = data.gemstone !== "None";
  const isDiamond = data.gemstone === "Diamond";
  const isRing = basic.category === "Rings";
  const basicReady = Boolean(basic.id && !productBasicIssues(basic).length);
  const detailsReady = jewelleryIssues(data, basic, Boolean(activeCertificate)).length === 0;
  const readyCount = basicReady ? detailsReady ? 2 : 1 : 0;
  const detailTitle = jewellery ? "Jewellery Details" : "Product Details";
  const steps = ["Basic Info", detailTitle, "Media", "Variants & Inventory", "Pricing & Shipping", "Review & Submit"];

  useEffect(() => {
    const selectedURLs = urls.current;
    return () => { selectedURLs.forEach((url) => URL.revokeObjectURL(url)); selectedURLs.clear(); };
  }, []);

  useEffect(() => {
    if (!actor?.id || !basic.id) return;
    const controller = new AbortController();
    readLinkedListing(actor.id, basic.id, controller.signal).then((listing) => {
      if (!controller.signal.aborted && listing) setLinked({actorId:actor.id!,draftId:basic.id,listing});
    }).catch((error) => { if (!controller.signal.aborted) setFeedback(error instanceof Error ? error.message : "The server listing could not be read. Your local details are unchanged."); });
    return () => controller.abort();
  }, [actor?.id, basic.id]);

  function update<K extends keyof ProductJewelleryData>(key: K, value: ProductJewelleryData[K]) { setEdits({ ...data, productId: basic.id, [key]: value }); setFeedback(""); }
  function openInfo(title: string, text: string) { setInfo({ title, text }); dialog.current?.showModal(); }
  function chooseCertificate(file?: File) {
    if (!file) return;
    const error = validateIdFile(file); setFileError(error);
    if (error) return;
    if (certificate) { URL.revokeObjectURL(certificate.url); urls.current.delete(certificate.url); }
    const url = URL.createObjectURL(file); urls.current.add(url);
    setCertificate({ owner: basic.id, file, url });
    update("certificate", { name: file.name, type: file.type, size: file.size });
  }
  function removeCertificate() {
    if (certificate) { URL.revokeObjectURL(certificate.url); urls.current.delete(certificate.url); }
    setCertificate(null); update("certificate", null); setFileError("");
    try { if (basic.id) sessionStorage.removeItem(jewelleryReadyKey(basic.id)); } catch { /* The current form still checks the selected file. */ }
  }

  async function saveDraft(complete = false): Promise<ProductJewelleryData | null> {
    if (saving.current) { setFeedback("A save is already in progress. Your local details are retained."); return null; }
    if (!basic.id) { setFeedback("Save your Basic Info first, then return to enter product details."); return null; }
    if (complete && !basicReady) { setFeedback("Complete the required Basic Info fields before continuing."); return null; }
    if (complete) { const issues = jewelleryIssues(data, basic, Boolean(activeCertificate)); if (issues.length) { setFeedback(issues.join(" ")); return null; } }
    const saved = { ...data, productId: basic.id };
    try {
      sessionStorage.setItem(jewelleryDraftKey(basic.id), JSON.stringify(saved));
      if (!complete) sessionStorage.removeItem(jewelleryReadyKey(basic.id));
      window.dispatchEvent(new Event("sidra-product-jewellery-updated"));
      setFeedback(`Product details saved in this browser session.${saved.certificate ? " The certificate file stays on this page; select it again after reloading or leaving." : ""}`);
      if (!jewellery) return saved;
      saving.current = true;
      try {
        if (!actor?.id) throw new Error("The seller session could not be verified. Your local details are saved.");
        const listing = await saveLinkedJewellery(actor.id, basic.id, saved);
        if (listing) {
          setLinked({actorId:actor.id,draftId:basic.id,listing});
          setFeedback("Product details saved in this browser session. Supported jewellery attributes saved to the server. Stone/custom fields and certificate selection remain local; no certificate was uploaded.");
        } else setFeedback("Product details saved in this browser session. Server saving is deferred until Pricing creates a linked listing; no certificate was uploaded.");
        return saved;
      } catch (error) {
        setFeedback("Product details saved in this browser session. Server save was not confirmed. " + (error instanceof Error ? error.message : "Refresh and check before retrying."));
        return null;
      } finally { saving.current = false; }
    } catch { setFeedback("Your details could not be saved. Please allow browser storage and try again."); return null; }
  }

  async function continueToMedia(event?: FormEvent<HTMLFormElement>, destination = "/admin/products/new/media") {
    event?.preventDefault(); const saved = await saveDraft(true); if (!saved) return;
    try { sessionStorage.setItem(jewelleryReadyKey(basic.id), JSON.stringify(saved)); } catch { setFeedback("Your progress could not be saved. Please allow browser storage and try again."); return; }
    router.push(destination);
  }

  const header = <section className={base.hero}><Image src={hero} alt="Diamond rings on natural stone" fill preload unoptimized sizes="(min-width: 1024px) 1200px, 100vw" /><Link href="/admin/products">← Back to Products</Link><h1>Add Product</h1><p>{jewellery ? "Provide detailed jewellery information to showcase the unique features of your product." : "Provide any additional product information before adding your media."}</p><p className={base.signature}>More<br />Beautiful<br />Stories<br />Together</p></section>;
  const footer = <footer className={base.footer}><Link href="/">SIDRA<span>JEWELLERY LIVES FURTHER</span></Link><nav aria-label="Product details footer">{["Help", "Terms", "Privacy", "Contact"].map((title) => <button type="button" key={title} onClick={() => openInfo(title, title === "Terms" || title === "Privacy" ? "Seller policies will be published before seller services open." : "Save your product details before leaving this page. Seller support is not connected yet.")}>{title}</button>)}</nav></footer>;
  const purityShort = data.purity.replace(/\s*\(.*\)/, "");

  return <SellerOnboardingFrame current={0} completed={[]} businessName="Atelier Nova" dashboard activeSection="Products" messageCount={4} onNavigate={(section) => openInfo(section, "Save your product details before leaving this page. Other seller sections are being prepared page by page.")} headerContent={header} footerContent={footer}>
    <nav className={styles.steps} aria-label="Add product steps"><ol>{steps.map((step, index) => <li key={step} data-current={index === 1} data-complete={index === 0 && basicReady}>{index === 0 ? <Link href="/admin/products/new"><span>{basicReady ? <CheckIcon /> : "1"}</span><span><small>1</small>{step}</span></Link> : <button type="button" aria-current={index === 1 ? "step" : undefined} onClick={() => { if (index === 2) continueToMedia(); else if (index === 3) continueToMedia(undefined, "/admin/products/new/variants-inventory"); else if (index === 4) continueToMedia(undefined, "/admin/products/new/pricing-discount"); else if (index === 5) continueToMedia(undefined, "/admin/products/new/review-submit"); }}><span>{index === 1 ? "2" : ""}</span><span><small>{index + 1}</small>{step}</span></button>}</li>)}</ol></nav>
    <div className={`${base.columns} ${styles.columns}`}><form className={base.form} onSubmit={continueToMedia}>
      {!basicReady && <p className={styles.notice}>Complete and save <Link href="/admin/products/new">Basic Info</Link> before continuing. You can inspect this form now.</p>}
      {!jewellery && <section className={base.panel}><h2>Product Details</h2><p className={base.description}>Metal, gemstone and jewellery measurements are not required for this product type.</p><p className={styles.notice}>Product type: {basic.type === "digital" ? "Digital Product" : "Other"}. Add any useful customer instructions below.</p></section>}
      {jewellery && <>
        <section className={base.panel}><h2>Metal &amp; Purity</h2><p className={base.description}>Select the metal type, purity and finish of your jewellery.</p><div className={styles.threeColumns}><Choice id="jewel-metal" label="Metal Type" value={data.metal} options={metals} required onChange={(metal) => { setEdits({ ...data, metal, purity: purities[metal].includes(data.purity) ? data.purity : purities[metal][0], hallmark: metal === data.metal ? data.hallmark : "" }); setFeedback(""); }} /><Choice id="jewel-purity" label="Purity" value={data.purity} options={purities[data.metal]} required onChange={(value) => update("purity", value)} help={() => openInfo("Metal Purity", "Select the purity stated in your product specifications or hallmark. Changing the metal updates the available purity options.")} /><Choice id="jewel-finish" label="Finish" value={data.finish} options={finishes} onChange={(value) => update("finish", value)} help={() => openInfo("Jewellery Finish", "Choose the finish that accurately describes the surface of your product.")} /></div></section>
        <section className={base.panel}><h2>Primary Stone</h2><p className={base.description}>Provide details about the main gemstone.</p><div className={styles.threeColumns}><Choice id="jewel-gemstone" label="Gemstone Type" value={data.gemstone} options={gemstones} required onChange={(gemstone) => { setEdits({ ...data, gemstone, shape: gemstone === "Pearl" ? "Round" : data.shape }); setFeedback(""); }} help={() => openInfo("Gemstone Type", "Choose the primary stone. Select None for a piece without gemstones; stone-specific fields will be hidden.")} />{hasStone && <><Choice id="jewel-origin" label="Origin" value={data.origin} options={origins} required onChange={(value) => update("origin", value)} help={() => openInfo("Gemstone Origin", "Use the origin stated in the supplier information or gemstone certificate. Select Unknown when the origin has not been established.")} /><Measurement id="jewel-carats" label="Total Carat Weight" value={data.carats} unit="ct" max={10000} required onChange={(value) => update("carats", value)} help={() => openInfo("Carat Weight", "Enter the total carat weight of the stones described in this listing. Use the value from your product specifications.")} /></>}</div></section>
        {hasStone && <section className={base.panel}><h2>{isDiamond ? "Diamond Details" : "Gemstone Details"}</h2><p className={base.description}>Specify the key characteristics of the {isDiamond ? "diamond" : "gemstone"}.</p><div className={isDiamond ? styles.fourColumns : styles.twoColumns}><Choice id="jewel-shape" label="Shape" value={data.shape} options={shapes} required onChange={(value) => update("shape", value)} help={() => openInfo("Stone Shape", "Select the stone shape shown in your product specifications.")} />{isDiamond && <><Choice id="jewel-cut" label="Cut Grade" value={data.cut} options={cuts} required onChange={(value) => update("cut", value)} help={() => openInfo("Cut Grade", "Enter the cut grade from your diamond documentation. Use Not graded if no cut grade is provided.")} /><Choice id="jewel-color" label="Color Grade" value={data.color} options={colors} required onChange={(value) => update("color", value)} help={() => openInfo("Color Grade", "Use the color grade stated on the diamond certificate, or select Not graded.")} /><Choice id="jewel-clarity" label="Clarity Grade" value={data.clarity} options={clarities} required onChange={(value) => update("clarity", value)} help={() => openInfo("Clarity Grade", "Use the clarity grade stated on the diamond certificate, or select Not graded.")} /></>}</div><div className={styles.stoneSettings}><Choice id="jewel-stones" label="Number of Stones" value={data.stones} options={[...new Set(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "12", "15", "20", "25", "30", "50", "100", data.stones])]} required onChange={(value) => update("stones", value)} help={() => openInfo("Number of Stones", "Select the number of stones included in this product.")} /><Choice id="jewel-setting" label="Setting Style" value={data.setting} options={settings} required onChange={(value) => update("setting", value)} /></div></section>}
        <section className={base.panel}><h2>Physical Details</h2><p className={base.description}>Provide the physical measurements of your jewellery piece.</p><div className={styles.fourColumns}><Measurement id="jewel-weight" label="Total Item Weight" value={data.weight} unit="g" max={100000} required onChange={(value) => update("weight", value)} help={() => openInfo("Item Weight", "Enter the total product weight in grams, including the setting and stones.")} />{hasStone && <Measurement id="jewel-size" label={isRing ? "Ring Head / Stone Size" : "Primary Stone Size"} value={data.stoneSize} unit="mm" max={1000} required onChange={(value) => update("stoneSize", value)} help={() => openInfo("Stone Size", "Enter the main stone or ring-head size in millimetres as stated in your specifications.")} />}<Measurement id="jewel-width" label={isRing ? "Band Width" : "Width"} value={data.width} unit="mm" max={1000} required={isRing} onChange={(value) => update("width", value)} help={() => openInfo("Width", "Enter the width in millimetres. This is required for rings.")} /><Measurement id="jewel-thickness" label={isRing ? "Band Thickness" : "Thickness"} value={data.thickness} unit="mm" max={1000} onChange={(value) => update("thickness", value)} help={() => openInfo("Thickness", "If applicable, enter the thickness in millimetres.")} /></div></section>
        <section className={base.panel}><h2>Hallmark &amp; Certification</h2><p className={base.description}>Add hallmark and certification details to build trust.</p><div className={styles.threeColumns}><Choice id="jewel-hallmark" label="Hallmark" value={data.hallmark} options={hallmarks} empty="Not specified" onChange={(value) => update("hallmark", value)} help={() => openInfo("Hallmark", "Enter the hallmark as marked on the product. Leave this blank when no hallmark information is available.")} /><Choice id="jewel-agency" label="Certification Agency" value={data.agency} options={agencies} empty="No certificate" onChange={(value) => update("agency", value)} help={() => openInfo("Certification Agency", "Choose the agency shown on your certificate. Enter its certificate number and select the matching file. File selection does not verify the certificate.")} /><div className={styles.field}><div className={styles.fieldHeading}><label htmlFor="jewel-certificate-number">Certificate Number</label><button type="button" aria-label="About certificate number" onClick={() => openInfo("Certificate Number", "Copy the certificate number exactly as it appears on the certificate.")}>ⓘ</button></div><input id="jewel-certificate-number" value={data.certificateNumber} maxLength={80} placeholder="e.g. GIA123456789" onChange={(event) => update("certificateNumber", event.target.value)} /></div></div><div className={styles.certificate} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseCertificate(event.dataTransfer.files[0]); }}><button type="button" className={styles.uploadButton} onClick={() => fileInput.current?.click()}><span className={styles.documentIcon}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 2h9l5 5v15H5V2Zm9 0v6h5M8 12h8m-8 4h6" /></svg></span><span>{activeCertificate ? "Replace Certificate" : "Upload Certificate"}<small>PDF, JPG or PNG (max 10 MB)</small></span></button><div className={styles.selectedFile}>{activeCertificate ? <><span className={styles.fileCheck}><CheckIcon /></span><div>Selected<small>{activeCertificate.file.name}</small></div></> : data.certificate ? <div>Reselect saved certificate<small>{data.certificate.name}</small></div> : <span>No file selected</span>}</div>{(activeCertificate || data.certificate) && <details className={styles.fileMenu}><summary aria-label="Certificate actions">···</summary><div>{activeCertificate && <a href={activeCertificate.url} target="_blank" rel="noopener noreferrer">Open selected file</a>}<button type="button" onClick={removeCertificate}>Remove certificate</button></div></details>}</div><input ref={fileInput} className={styles.fileInput} type="file" accept="application/pdf,image/jpeg,image/png" aria-label="Select certificate file" onChange={(event) => { chooseCertificate(event.target.files?.[0]); event.target.value = ""; }} />{fileError && <p className={styles.fileError} role="alert">{fileError}</p>}{data.certificate && !activeCertificate && <p className={styles.fileHint}>The certificate file is not stored with the draft. Select it again before continuing.</p>}</section>
      </>}
      {jewellery && <section className={base.panel}><h2>Responsible Sourcing &amp; Provenance</h2><p className={base.description}>Share information about the origin and ethical sourcing of this piece.</p><label className={styles.field}>Sourcing Information<textarea rows={2} value={data.sourcing} onChange={(event) => update("sourcing", event.target.value)} maxLength={500} placeholder="Describe the sourcing information supported by your supplier documents." /></label><span className={base.counter}>{data.sourcing.length}/500</span></section>}
      <section className={base.panel}><h2>{jewellery ? "Care Instructions" : "Customer Instructions"}</h2><p className={base.description}>Provide {jewellery ? "care" : "usage"} instructions for your customers.</p><textarea className={styles.instructions} aria-label={jewellery ? "Care instructions" : "Customer instructions"} rows={2} value={data.care} onChange={(event) => update("care", event.target.value)} maxLength={500} placeholder={jewellery ? "Add care and storage instructions for this product." : "Add any instructions your customers may need."} /><span className={base.counter}>{data.care.length}/500</span></section>
      {feedback && <p className={base.feedback} role="status">{feedback}</p>}<footer className={base.actions}><Link href="/admin/products/new" className={common.outlineButton}>← Back to Basic Info</Link><div><button type="button" className={common.outlineButton} onClick={() => saveDraft()}>Save Draft</button><button type="submit" className={common.continueButton}>Continue to Media<ArrowRightIcon /></button></div></footer>
    </form><aside className={base.rail} aria-label="Jewellery listing information"><section className={base.panel}><h2>Listing Readiness</h2><div className={base.readiness}><div className={base.donut} role="img" aria-label={`${readyCount} of 6 steps complete`} style={{ background: `conic-gradient(#121715 0deg ${basicReady ? 360 / 6 : 0}deg, #a36837 ${basicReady ? 360 / 6 : 0}deg ${readyCount * 360 / 6}deg, #eeeae2 ${readyCount * 360 / 6}deg)` }}><span>{readyCount}/6</span></div><p>Complete all required steps to publish your product.</p></div><ul className={base.checklist}>{["Basic information", detailTitle, "Media (images/videos)", "Variants & inventory", "Pricing & shipping", "Review & submit"].map((title, index) => <li key={title} data-complete={index === 0 ? basicReady : index === 1 && basicReady && detailsReady} data-current={index === 1}><span>{(index === 0 && basicReady) || (index === 1 && basicReady && detailsReady) ? <CheckIcon /> : index === 1 ? "•" : ""}</span>{title}</li>)}</ul></section>
      <section className={`${base.panel} ${base.preview}`}><header><h2>Product Preview</h2><span>● {basic.status === "draft" ? "Draft" : "Archived"}</span></header><figure><Image src={storeProductImages["solitaire-ring"]} alt="Example diamond solitaire ring" width={360} height={330} sizes="(min-width: 1024px) 280px, 400px" /><figcaption>Example image · add your own media in step 3</figcaption></figure><h3>{basic.name || "Product Name"}</h3><p>{basic.shortDescription || "Complete the basic information for your product."}</p>{jewellery && <dl className={styles.previewFacts}>{[["Metal", `${purityShort} ${data.metal}`], ["Main Stone", hasStone ? `${data.origin} ${data.gemstone}` : "None"], ["Carat Weight", hasStone && positiveMeasurement(data.carats, 10000) ? `${Number(data.carats).toFixed(2)} ct` : "—"], ["Shape", hasStone ? data.shape : "—"], ["Setting Style", hasStone ? data.setting : "—"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}<Link href="/admin/products/new" className={`${common.outlineButton} ${styles.editBasic}`}>✎ Edit Basic Info</Link></section>
      <section className={base.panel}><h2 className={styles.tipsHeading}><ShieldCheckIcon />Tips for Accurate {detailTitle}</h2><ul className={base.tips}>{(jewellery ? ["Provide accurate metal type and purity", "Include documented stone details (shape, cut, color, clarity)", "Add the certificate number and select the certificate file", "Specify exact weight and dimensions", "Share provenance and sourcing information", "Clear details help build trust and increase sales"] : ["Describe your product accurately", "Provide useful customer instructions", "Add clear media in the next step"]).map((tip) => <li key={tip}><CheckIcon />{tip}</li>)}</ul></section>
      <section className={`${base.panel} ${base.help}`}><HelpCircleIcon /><div><h2>Need Help?</h2><p>Our support team is here to help you create the perfect listing.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Jewellery Details Help", "Enter details from your product specifications. Choose None for a product without gemstones. Certification is optional; if you include it, provide the agency, certificate number and matching file. Save Draft keeps text and file metadata for this browser session.")}>View Help Center<ArrowRightIcon /></button></section>
    </aside></div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="jewellery-info-title"><header className={base.dialogHeader}><h2 id="jewellery-info-title">{info.title}</h2><button type="button" aria-label="Close information" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><p>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
  </SellerOnboardingFrame>;
}
