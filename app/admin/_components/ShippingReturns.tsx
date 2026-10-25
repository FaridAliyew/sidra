"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon, GlobeIcon, ReturnBoxIcon, ShieldCheckIcon, TruckIcon } from "@/components/Icons";
import { ApplicationProgress, SellerOnboardingFrame } from "./SellerOnboardingFrame";
import { CountryFlag } from "./PhoneCountrySelect";
import { DRAFT_KEY, PREFILL_KEY, parseBusinessDraft } from "./business-information-model";
import { IDENTITY_READY_KEY } from "./payout-account-model";
import { PAYOUT_READY_KEY } from "./jewellery-documents-model";
import {
  DOCUMENTS_READY_KEY, effectiveReturnAddress, formatMoney, generatedReturnPolicy,
  numericAmount, parseShippingDraft, rateTypes, returnIssues, shippingCarriers,
  SHIPPING_DRAFT_KEY, shippingIssues, validAddress, validBands, zoneRateSummary,
  type CarrierId, type ShippingAddress, type ShippingData, type ShippingZone, type ZoneId,
} from "./shipping-returns-model";
import common from "./IdentityVerification.module.css";
import styles from "./ShippingReturns.module.css";
import { SHIPPING_READY_KEY } from "./store-setup-model";

const countries = [
  { code: "TR", name: "Türkiye" }, { code: "AZ", name: "Azerbaijan" },
  { code: "GB", name: "United Kingdom" }, { code: "US", name: "United States" },
];
const safeguards = [
  { id: "insured", title: "Insured delivery", description: "Cover full order value during transit", icon: "shield" },
  { id: "signature", title: "Signature on delivery", description: "Require recipient signature", icon: "signature" },
  { id: "packaging", title: "Tamper-evident packaging", description: "Use secure, tamper-evident packaging", icon: "box" },
  { id: "tracking", title: "Tracking required", description: "All shipments must have tracking", icon: "pin" },
] as const;

function SmallIcon({ name }: { name: string }) {
  if (name === "shield") return <ShieldCheckIcon />;
  if (name === "box") return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M3 7h18v15H3V7Zm-1 0 3-5h14l3 5M9 7v6l3-2 3 2V7" /></svg>;
  if (name === "signature") return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2h13v20H6V2Zm3 15 7-7 2 2-7 7H9v-2ZM9 6h6" /></svg>;
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>;
}

function RegionFlag({ id }: { id: ZoneId }) {
  if (id === "WORLD") return <GlobeIcon />;
  if (id !== "EU") return <CountryFlag code={id} />;
  return <svg width="24" height="16" viewBox="0 0 30 20" className={styles.euFlag} aria-hidden="true"><path fill="#039" d="M0 0h30v20H0z" />{Array.from({ length: 12 }, (_, index) => <circle key={index} cx={15 + 6 * Math.sin(index * Math.PI / 6)} cy={10 - 6 * Math.cos(index * Math.PI / 6)} r=".7" fill="#fc0" />)}</svg>;
}

function CarrierMark({ id }: { id: string }) {
  return <span className={styles.carrierMark} data-carrier={id} aria-hidden="true">{id === "yurtici" ? "Y" : id === "aras" ? "◆" : id === "ups" ? "ups" : "DHL"}</span>;
}

function Toggle({ checked, title, description, onChange }: { checked: boolean; title: string; description: string; onChange: (value: boolean) => void }) {
  return <label className={styles.toggle}><input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span className={styles.switch} aria-hidden="true" /><span><strong>{title}</strong><small>{description}</small></span></label>;
}

function subscribeDraft(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sidra-shipping-draft", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sidra-shipping-draft", callback);
  };
}

function readSnapshot() {
  try {
    return JSON.stringify({
      shipping: sessionStorage.getItem(SHIPPING_DRAFT_KEY) || "",
      business: localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(PREFILL_KEY) || "",
      identityReady: sessionStorage.getItem(IDENTITY_READY_KEY) === "true",
      payoutReady: sessionStorage.getItem(PAYOUT_READY_KEY) === "true",
      documentsReady: sessionStorage.getItem(DOCUMENTS_READY_KEY) === "true",
    });
  } catch {
    return "";
  }
}

export function ShippingReturns() {
  const router = useRouter();
  const snapshot = useSyncExternalStore(subscribeDraft, readSnapshot, () => "");
  const initial = useMemo(() => {
    let saved = { shipping: "", business: "", identityReady: false, payoutReady: false, documentsReady: false };
    try { if (snapshot) saved = JSON.parse(snapshot); } catch { /* Use the default shipping form. */ }
    const business = parseBusinessDraft(saved.business);
    const shipping = parseShippingDraft(saved.shipping);
    if (!saved.shipping) {
      shipping.fulfillment = { name: business.legalName || business.tradeName, address: business.address, country: business.country };
      shipping.returnAddress = { ...shipping.fulfillment };
    }
    return { business, shipping, identityReady: saved.identityReady, payoutReady: saved.payoutReady, documentsReady: saved.documentsReady };
  }, [snapshot]);
  const [edits, setEdits] = useState<ShippingData | null>(null);
  const data = edits ?? initial.shipping;
  const [feedback, setFeedback] = useState("");
  const [info, setInfo] = useState({ title: "", text: "" });
  const [addressEditor, setAddressEditor] = useState<{ kind: "fulfillment" | "return"; value: ShippingAddress; same: boolean }>({ kind: "fulfillment", value: { name: "", address: "", country: "TR" }, same: false });
  const [zoneEditor, setZoneEditor] = useState<ShippingZone | null>(null);
  const [zoneError, setZoneError] = useState("");
  const [addressError, setAddressError] = useState("");
  const [policyError, setPolicyError] = useState("");
  const [policyText, setPolicyText] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const addressDialog = useRef<HTMLDialogElement>(null);
  const zoneDialog = useRef<HTMLDialogElement>(null);
  const policyDialog = useRef<HTMLDialogElement>(null);
  const businessName = initial.business.tradeName || initial.business.legalName || "Your Business";
  const completed = [
    ...(initial.business.legalName && initial.business.address && initial.business.mersis ? [1] : []),
    ...(initial.identityReady ? [2] : []), ...(initial.payoutReady ? [3] : []), ...(initial.documentsReady ? [4] : []),
  ];
  const activeZones = data.zones.filter((zone) => zone.enabled);
  const shippingProblems = shippingIssues(data);
  const returnProblems = returnIssues(data);
  const attention = [...shippingProblems, ...returnProblems];
  const safeguardsCount = Object.values(data.safeguards).filter(Boolean).length;
  const returnAddress = effectiveReturnAddress(data);
  const policy = generatedReturnPolicy(data);

  function update<K extends keyof ShippingData>(field: K, value: ShippingData[K]) {
    const needsPolicyReview = ["returnDays", "returnCost", "restocking", "allowReturns", "customFinalSale", "trackedReturns", "highValueReview"].includes(field);
    setEdits({ ...data, [field]: value, ...(needsPolicyReview ? { policyReviewed: false } : {}) });
    setFeedback("");
  }

  function openInfo(title: string, text: string) {
    setInfo({ title, text });
    dialog.current?.showModal();
  }

  function toggleCarrier(id: CarrierId, checked: boolean) {
    const carriers = checked ? [...data.carriers, id] : data.carriers.filter((carrier) => carrier !== id);
    setEdits({ ...data, carriers, zones: data.zones.map((zone) => carriers.includes(zone.carrier as CarrierId) ? zone : { ...zone, carrier: carriers[0] || "" }) });
    setFeedback("");
  }

  function openAddress(kind: "fulfillment" | "return") {
    setAddressError("");
    setAddressEditor({ kind, value: { ...(kind === "fulfillment" ? data.fulfillment : returnAddress) }, same: kind === "return" && data.returnSame });
    addressDialog.current?.showModal();
  }

  function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = addressEditor.kind === "return" && addressEditor.same ? data.fulfillment : addressEditor.value;
    if (!validAddress(value)) {
      setAddressError(addressEditor.kind === "return" && addressEditor.same ? "Complete your fulfillment location first, or use a separate return address." : "Enter a contact name, full address and supported country.");
      return;
    }
    setEdits(addressEditor.kind === "fulfillment" ? { ...data, fulfillment: { ...value } } : { ...data, returnAddress: { ...value }, returnSame: addressEditor.same });
    addressDialog.current?.close();
    setFeedback("Address updated. Save Draft to keep your changes for this session.");
  }

  function openZone(zone: ShippingZone) {
    setZoneEditor({ ...zone, orderBands: zone.orderBands.map((band) => ({ ...band })), weightBands: zone.weightBands.map((band) => ({ ...band })) });
    setZoneError("");
    zoneDialog.current?.showModal();
  }

  function saveZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!zoneEditor) return;
    if (zoneEditor.maxDays < zoneEditor.minDays) { setZoneError("Maximum delivery days must be at least the minimum."); return; }
    if (!data.carriers.includes(zoneEditor.carrier as CarrierId)) { setZoneError("Select an active carrier from Shipping Carrier & Tracking first."); return; }
    if (data.rateType === "flat" && !numericAmount(zoneEditor.fee)) { setZoneError("Enter a valid shipping fee."); return; }
    if (zoneEditor.freeThreshold && !numericAmount(zoneEditor.freeThreshold)) { setZoneError("Enter a valid free-shipping threshold."); return; }
    if ((data.rateType === "order" && !validBands(zoneEditor.orderBands)) || (data.rateType === "weight" && !validBands(zoneEditor.weightBands))) { setZoneError("Start the rate bands at 0 and use increasing thresholds with valid fees."); return; }
    update("zones", data.zones.map((zone) => zone.id === zoneEditor.id ? zoneEditor : zone));
    zoneDialog.current?.close();
  }

  function savePolicy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!policyText.trim()) {
      setPolicyError("Enter your return and refund policy before saving.");
      return;
    }
    const defaultText = generatedReturnPolicy({ ...data, policy: "" });
    setEdits({ ...data, policy: policyText.trim() === defaultText ? "" : policyText.trim(), policyReviewed: true });
    policyDialog.current?.close();
    setFeedback("Return and refund policy reviewed. Save Draft to keep your changes.");
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(SHIPPING_DRAFT_KEY, JSON.stringify(data));
      window.dispatchEvent(new Event("sidra-shipping-draft"));
      setFeedback("Shipping and return settings saved for this browser session.");
      return true;
    } catch {
      setFeedback("The draft could not be saved. Please allow browser storage and try again.");
      return false;
    }
  }

  function continueToStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (attention.length) { setFeedback(attention.join(" ")); return; }
    if (saveDraft()) {
      sessionStorage.setItem(SHIPPING_READY_KEY, "true");
      router.push("/admin/onboarding/store-setup");
    }
  }

  function renderAddress(address: ShippingAddress, kind: "fulfillment" | "return") {
    return <div className={styles.addressCard}><span><SmallIcon name="pin" /></span><div><strong>{address.name || "Add your business or contact name"}</strong><p>{address.address || "Add your shipping address"}{address.address ? `, ${countries.find((country) => country.code === address.country)?.name || address.country}` : ""}</p></div><button type="button" className={common.outlineButton} onClick={() => openAddress(kind)}>Edit</button></div>;
  }

  const bandsKey = data.rateType === "weight" ? "weightBands" : "orderBands";
  return <SellerOnboardingFrame current={5} completed={completed} businessName={businessName}>
    <div className={common.columns}>
      <form className={`${common.form} ${styles.form}`} onSubmit={continueToStore}>
        <header className={styles.title}><h2>Shipping &amp; Returns</h2><p className={common.description}>Set up your shipping methods, delivery options and return policy to provide a smooth buying experience.</p></header>
        <section className={styles.section} aria-labelledby="fulfillment-title"><h3 id="fulfillment-title">Fulfillment Location</h3><p className={common.description}>Set the address from where you ship your orders.</p>{renderAddress(data.fulfillment, "fulfillment")}</section>
        <section className={styles.section} aria-labelledby="shipping-settings-title"><h3 id="shipping-settings-title">Shipping Settings</h3><p className={common.description}>Configure where you ship, how much it costs and how long it takes.</p><div className={styles.shippingSettings}>
          <div className={styles.shippingTop}><fieldset className={styles.zones}><legend>Shipping Zones</legend><p>Select the regions you ship to.</p>{data.zones.map((zone) => <label key={zone.id}><input type="checkbox" checked={zone.enabled} onChange={(event) => update("zones", data.zones.map((item) => item.id === zone.id ? { ...item, enabled: event.target.checked } : item))} /><RegionFlag id={zone.id} /><span>{zone.name}</span><small data-active={zone.enabled}>{zone.enabled ? "Active" : "Inactive"}</small></label>)}</fieldset>
            <fieldset className={styles.rateTypes}><legend>Shipping Rate Type <button type="button" aria-label="About shipping rate types" onClick={() => openInfo("Shipping Rate Types", "Choose how your shipping fees are calculated. Edit each region in Shipping Methods Summary to set its fee, thresholds, delivery estimate and carrier. Carrier-calculated rates need a connected shipping provider.")}>ⓘ</button></legend>{rateTypes.map((rate) => <label key={rate.id}><input type="radio" name="shippingRateType" checked={data.rateType === rate.id} onChange={() => update("rateType", rate.id)} /><span><strong>{rate.title}</strong><small>{rate.description}</small></span></label>)}</fieldset>
            <div className={styles.processing}><div className={common.field}><label htmlFor="shipping-processing">Processing Time <button type="button" aria-label="About processing time" onClick={() => openInfo("Processing Time", "Processing time is the period before your order is handed to the carrier. The delivery estimates below describe transit time after dispatch.")}>ⓘ</button></label><select id="shipping-processing" value={data.processing} onChange={(event) => update("processing", event.target.value as ShippingData["processing"])}>{["1-2", "2-3", "3-5", "5-7"].map((value) => <option value={value} key={value}>{value.replace("-", "–")} business days</option>)}</select></div><h4>Delivery Estimates</h4><ul>{activeZones.map((zone) => <li key={zone.id}><span>{zone.id === "EU" ? "EU" : zone.id === "GB" ? "UK" : zone.name}</span><span>{zone.minDays}–{zone.maxDays} days</span></li>)}{!activeZones.length && <li>Select a shipping zone.</li>}</ul></div>
          </div>
          <div className={styles.carrierSection}><h4>Shipping Carrier &amp; Tracking</h4><p className={common.description}>Select your preferred shipping providers.</p><fieldset className={styles.carriers}><legend className={styles.srOnly}>Shipping providers</legend>{shippingCarriers.map((carrier) => <label key={carrier.id}><input type="checkbox" checked={data.carriers.includes(carrier.id)} onChange={(event) => toggleCarrier(carrier.id, event.target.checked)} /><CarrierMark id={carrier.id} /><span>{carrier.title}</span></label>)}</fieldset><Toggle checked={data.tracking} title="Provide tracking number for all orders" description="Customers will receive tracking information automatically." onChange={(value) => { setEdits({ ...data, tracking: value, safeguards: { ...data.safeguards, tracking: value ? data.safeguards.tracking : false } }); setFeedback(""); }} /></div>
          <div className={styles.safeguardSection}><h4>High-Value Jewellery Safeguards</h4><p className={common.description}>Recommended for fine jewellery and high-value items.</p><fieldset className={styles.safeguards}><legend className={styles.srOnly}>High-value shipping safeguards</legend>{safeguards.map((safeguard) => <label key={safeguard.id}><input type="checkbox" checked={data.safeguards[safeguard.id]} onChange={(event) => { setEdits({ ...data, tracking: safeguard.id === "tracking" && event.target.checked ? true : data.tracking, safeguards: { ...data.safeguards, [safeguard.id]: event.target.checked } }); setFeedback(""); }} /><span className={styles.safeguardIcon}><SmallIcon name={safeguard.icon} /></span><span><strong>{safeguard.title}</strong><small>{safeguard.description}</small></span></label>)}</fieldset></div>
        </div></section>
        <section className={styles.section} aria-labelledby="returns-settings-title"><h3 id="returns-settings-title">Returns Settings</h3><p className={common.description}>Define your return policy and conditions.</p><div className={styles.returnSelects}><div className={common.field}><label htmlFor="return-window">Return Window</label><select id="return-window" value={data.returnDays} onChange={(event) => update("returnDays", Number(event.target.value) as ShippingData["returnDays"])}>{[7, 14, 30, 60].map((days) => <option value={days} key={days}>{days} days from delivery</option>)}</select></div><div className={common.field}><label htmlFor="return-cost">Return Shipping Cost</label><select id="return-cost" value={data.returnCost} onChange={(event) => update("returnCost", event.target.value as ShippingData["returnCost"])}><option value="buyer">Buyer pays return shipping</option><option value="seller">Seller pays return shipping</option></select></div><div className={common.field}><label htmlFor="restocking-fee">Restocking Fee <span>(Optional)</span></label><select id="restocking-fee" value={data.restocking} onChange={(event) => update("restocking", Number(event.target.value) as ShippingData["restocking"])}><option value={0}>No restocking fee</option>{[10, 15, 20].map((fee) => <option value={fee} key={fee}>{fee}% (if not in original condition)</option>)}</select></div></div>
          <div className={styles.returnToggles}><Toggle checked={data.allowReturns} title="Allow returns for non-defective items" description="Buyers can request returns within the return window." onChange={(value) => update("allowReturns", value)} /><Toggle checked={data.customFinalSale} title="Final sale for custom items" description="Custom, personalized or engraved items are final sale." onChange={(value) => update("customFinalSale", value)} /><Toggle checked={data.trackedReturns} title="Require tracked returns" description="Customers must provide a tracking number for returns." onChange={(value) => update("trackedReturns", value)} /><Toggle checked={data.highValueReview} title="Manual review for high-value returns" description="High-value returns require manual review." onChange={(value) => update("highValueReview", value)} /></div>
          <h4 className={styles.returnSubheading}>Return Address</h4>{renderAddress(returnAddress, "return")}
          <div className={styles.policyHeading}><div><h4>Return &amp; Refund Policy</h4><p className={common.description}>Clearly explain your return and refund policy to build trust with buyers.</p></div></div><div className={styles.policy}><p>{policy}</p><button type="button" className={common.outlineButton} onClick={() => { setPolicyText(policy); setPolicyError(""); policyDialog.current?.showModal(); }}>Edit Policy</button></div>
        </section>
        <section className={styles.section} aria-labelledby="shipping-summary-title"><h3 id="shipping-summary-title">Shipping Methods Summary</h3><div className={styles.tableScroll}><table><thead><tr><th>Region</th><th>Shipping Method</th><th>Delivery Time</th><th>Shipping Fee</th><th>Free Shipping</th><th>Status</th><th>Actions</th></tr></thead><tbody>{data.zones.map((zone) => <tr key={zone.id}><td><span className={styles.regionCell}><RegionFlag id={zone.id} />{zone.name}</span></td><td>{shippingCarriers.find((carrier) => carrier.id === zone.carrier)?.title || "Not selected"}</td><td>{zone.minDays}–{zone.maxDays} days</td><td>{zoneRateSummary(zone, data.rateType)}</td><td>{data.rateType === "free" ? "All orders" : zone.freeThreshold ? `Orders over ${formatMoney(zone.freeThreshold, zone.currency)}` : "Not offered"}</td><td><span className={styles.statusBadge} data-active={zone.enabled}>{zone.enabled ? "● Active" : "○ Inactive"}</span></td><td><button type="button" className={styles.editZone} aria-label={`Edit ${zone.name} shipping settings`} onClick={() => openZone(zone)}>Edit</button></td></tr>)}</tbody></table></div></section>
        {feedback && <p className={common.feedback} role="status">{feedback}</p>}
        <footer className={common.formActions}><Link href="/admin/onboarding/jewellery-documents" className={common.outlineButton}>← Back</Link><div><button type="button" className={common.outlineButton} onClick={saveDraft}>Save Draft</button><button type="submit" className={common.continueButton}>Continue to Store Setup<ArrowRightIcon /></button></div></footer>
      </form>
      <aside className={common.rightRail} aria-label="Shipping application information">
        <ApplicationProgress current={5} completed={completed} />
        <section><h3>Shipping Setup Status</h3><div className={styles.setupStatus} data-ready={!shippingProblems.length}><span>{shippingProblems.length ? "!" : <CheckIcon />}</span><div><strong>{shippingProblems.length ? "Setup needs attention" : "Ready to ship"}</strong><p>{shippingProblems.length ? shippingProblems[0] : `You have configured shipping methods for ${activeZones.length} regions.`}</p></div></div></section>
        <section><h3>Coverage Overview</h3><ul className={styles.coverage}>{activeZones.map((zone) => <li key={zone.id}><RegionFlag id={zone.id} /><span>{zone.name}</span><small>{zone.minDays}–{zone.maxDays} days</small></li>)}{!activeZones.length && <li>No shipping zones selected.</li>}</ul></section>
        <section><div className={styles.railHeading}><h3>High-Value Safeguards</h3><span>{safeguardsCount}/4</span></div><ul className={styles.railChecklist}>{safeguards.map((safeguard) => <li key={safeguard.id} data-ready={data.safeguards[safeguard.id]}><span>{data.safeguards[safeguard.id] ? <CheckIcon /> : "○"}</span>{safeguard.title}</li>)}</ul></section>
        <section><h3>Return Policy Summary</h3><div className={styles.policySummary}><span><ReturnBoxIcon /></span><ul><li>Return window {data.returnDays} days</li><li>{data.returnCost === "buyer" ? "Buyer" : "Seller"} pays return shipping</li><li>{data.restocking ? `${data.restocking}% restocking fee (conditional)` : "No restocking fee"}</li><li>{data.allowReturns ? "Non-defective item returns accepted" : "Non-defective returns not accepted"}</li>{data.customFinalSale && <li>Custom items final sale</li>}{data.trackedReturns && <li>Tracked returns required</li>}{data.highValueReview && <li>High-value returns reviewed manually</li>}</ul></div></section>
        <section><div className={styles.railHeading}><h3>Needs Attention</h3>{attention.length > 0 && <span className={styles.attentionCount}>{attention.length}</span>}</div><div className={styles.attention}><span aria-hidden="true">{attention.length ? "!" : "✓"}</span><p>{attention.length ? "Review your addresses, shipping settings and policy details before continuing." : "All required shipping and return settings are ready."}</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Shipping & Returns Review", attention.length ? attention.map((issue) => `• ${issue}`).join("\n\n") : "Your required shipping and return settings are complete. Save your draft before leaving this page.")}>Review Details<ArrowRightIcon /></button></section>
        <section className={common.support}><TruckIcon /><div><h3>Need Help?</h3><p>Learn how to set up shipping and returns on Sidra.</p></div><button type="button" className={common.outlineButton} onClick={() => openInfo("Shipping & Returns Help", "Add a fulfillment location and return address. Select your shipping zones and carriers. Edit region fees and delivery estimates in Shipping Methods Summary, then review your return and refund policy. These settings do not create shipments or connect a carrier account.")}>View Help Center<ArrowRightIcon /></button><button type="button" className={common.outlineButton} onClick={() => openInfo("Contact Support", "Seller support is not connected yet. You can save your shipping settings and return to this page later.")}>Contact Support<ArrowRightIcon /></button></section>
      </aside>
    </div>
    <dialog ref={dialog} className={common.dialog} aria-labelledby="shipping-info-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}><h2 id="shipping-info-title">{info.title}</h2><p className={styles.dialogText}>{info.text}</p><button type="button" className={common.continueButton} onClick={() => dialog.current?.close()}>Close</button></dialog>
    <dialog ref={addressDialog} className={common.dialog} aria-labelledby="shipping-address-title" onClick={(event) => { if (event.target === event.currentTarget) addressDialog.current?.close(); }}><form className={styles.modalForm} onSubmit={saveAddress}><h2 id="shipping-address-title">{addressEditor.kind === "fulfillment" ? "Fulfillment Location" : "Return Address"}</h2>{addressEditor.kind === "return" && <label className={styles.sameAddress}><input type="checkbox" checked={addressEditor.same} onChange={(event) => setAddressEditor({ ...addressEditor, same: event.target.checked, value: event.target.checked ? { ...data.fulfillment } : addressEditor.value })} />Use fulfillment location for returns</label>}<div className={common.field}><label htmlFor="address-name">Business / Contact Name <b>*</b></label><input id="address-name" value={addressEditor.value.name} onChange={(event) => setAddressEditor({ ...addressEditor, value: { ...addressEditor.value, name: event.target.value } })} disabled={addressEditor.kind === "return" && addressEditor.same} required pattern={String.raw`.*\S.*`} /></div><div className={common.field}><label htmlFor="address-line">Street, City &amp; Postal Code <b>*</b></label><textarea id="address-line" value={addressEditor.value.address} onChange={(event) => setAddressEditor({ ...addressEditor, value: { ...addressEditor.value, address: event.target.value } })} disabled={addressEditor.kind === "return" && addressEditor.same} required /></div><div className={common.field}><label htmlFor="address-country">Country <b>*</b></label><select id="address-country" value={addressEditor.value.country} onChange={(event) => setAddressEditor({ ...addressEditor, value: { ...addressEditor.value, country: event.target.value } })} disabled={addressEditor.kind === "return" && addressEditor.same}>{countries.map((country) => <option value={country.code} key={country.code}>{country.name}</option>)}</select></div>{addressError && <p className={styles.error} role="alert">{addressError}</p>}<div className={styles.modalActions}><button type="button" className={common.outlineButton} onClick={() => addressDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Save Address</button></div></form></dialog>
    <dialog ref={policyDialog} className={`${common.dialog} ${styles.policyDialog}`} aria-labelledby="return-policy-title" onClick={(event) => { if (event.target === event.currentTarget) policyDialog.current?.close(); }}><form className={styles.modalForm} onSubmit={savePolicy}><h2 id="return-policy-title">Return &amp; Refund Policy</h2><p>Review this policy against your selected return settings before saving.</p><label htmlFor="return-policy-text" className={styles.srOnly}>Return and refund policy</label><textarea id="return-policy-text" rows={10} value={policyText} onChange={(event) => setPolicyText(event.target.value)} required />{policyError && <p className={styles.error} role="alert">{policyError}</p>}<div className={styles.modalActions}><button type="button" className={common.outlineButton} onClick={() => policyDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Save Policy</button></div></form></dialog>
    <dialog ref={zoneDialog} className={`${common.dialog} ${styles.zoneDialog}`} aria-labelledby="shipping-zone-title" onClick={(event) => { if (event.target === event.currentTarget) zoneDialog.current?.close(); }}>{zoneEditor && <form className={styles.modalForm} onSubmit={saveZone}><h2 id="shipping-zone-title">{zoneEditor.name} Shipping</h2><div className={common.field}><label htmlFor="zone-carrier">Shipping Carrier <b>*</b></label><select id="zone-carrier" value={zoneEditor.carrier} onChange={(event) => setZoneEditor({ ...zoneEditor, carrier: event.target.value })} required><option value="" disabled>Select a carrier</option>{shippingCarriers.filter((carrier) => data.carriers.includes(carrier.id)).map((carrier) => <option key={carrier.id} value={carrier.id}>{carrier.title}</option>)}</select></div><div className={styles.modalGrid}><div className={common.field}><label htmlFor="zone-min">Minimum Delivery Days</label><input id="zone-min" type="number" min={1} max={90} value={zoneEditor.minDays} onChange={(event) => setZoneEditor({ ...zoneEditor, minDays: Number(event.target.value) })} required /></div><div className={common.field}><label htmlFor="zone-max">Maximum Delivery Days</label><input id="zone-max" type="number" min={1} max={90} value={zoneEditor.maxDays} onChange={(event) => setZoneEditor({ ...zoneEditor, maxDays: Number(event.target.value) })} required /></div></div>{data.rateType === "flat" && <div className={common.field}><label htmlFor="zone-fee">Shipping Fee ({zoneEditor.currency})</label><input id="zone-fee" type="number" min="0" step="0.01" value={zoneEditor.fee} onChange={(event) => setZoneEditor({ ...zoneEditor, fee: event.target.value })} required /></div>}{data.rateType === "free" && <p className={styles.rateNotice}>Shipping is free for all orders in this region.</p>}{data.rateType === "carrier" && <p className={styles.rateNotice}>Carrier-calculated rates need a connected shipping provider before they can be used.</p>}{(data.rateType === "order" || data.rateType === "weight") && <fieldset className={styles.bands}><legend>{data.rateType === "order" ? `Order Value Bands (${zoneEditor.currency})` : "Weight Bands (kg)"}</legend><p>The highest matching starting threshold determines the fee.</p>{zoneEditor[bandsKey].map((band, index) => <div key={index}><label><span>From {data.rateType === "weight" ? "(kg)" : zoneEditor.currency}</span><input type="number" min="0" step="0.01" value={band.from} readOnly={index === 0} onChange={(event) => setZoneEditor({ ...zoneEditor, [bandsKey]: zoneEditor[bandsKey].map((item, itemIndex) => itemIndex === index ? { ...item, from: event.target.value } : item) })} required /></label><label><span>Fee ({zoneEditor.currency})</span><input type="number" min="0" step="0.01" value={band.fee} onChange={(event) => setZoneEditor({ ...zoneEditor, [bandsKey]: zoneEditor[bandsKey].map((item, itemIndex) => itemIndex === index ? { ...item, fee: event.target.value } : item) })} required /></label><button type="button" aria-label={`Remove rate band ${index + 1}`} disabled={index === 0} onClick={() => setZoneEditor({ ...zoneEditor, [bandsKey]: zoneEditor[bandsKey].filter((_, itemIndex) => itemIndex !== index) })}><CloseIcon /></button></div>)}<button type="button" className={common.outlineButton} disabled={zoneEditor[bandsKey].length >= 10} onClick={() => { const last = zoneEditor[bandsKey][zoneEditor[bandsKey].length - 1]; setZoneEditor({ ...zoneEditor, [bandsKey]: [...zoneEditor[bandsKey], { from: String(Number(last.from) + (data.rateType === "weight" ? 1 : 100)), fee: last.fee }] }); }}>+ Add Rate Band</button></fieldset>}{data.rateType !== "free" && <div className={common.field}><label htmlFor="zone-free">Free Shipping for Orders Over ({zoneEditor.currency}) <span>(Optional)</span></label><input id="zone-free" type="number" min="0" step="0.01" placeholder="Leave empty to disable" value={zoneEditor.freeThreshold} onChange={(event) => setZoneEditor({ ...zoneEditor, freeThreshold: event.target.value })} /></div>}{zoneError && <p className={styles.error} role="alert">{zoneError}</p>}<div className={styles.modalActions}><button type="button" className={common.outlineButton} onClick={() => zoneDialog.current?.close()}>Cancel</button><button type="submit" className={common.continueButton}>Save Region</button></div></form>}</dialog>
  </SellerOnboardingFrame>;
}
