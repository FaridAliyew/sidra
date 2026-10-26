"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ChevronDownIcon, CloseIcon, DiamondIcon, GridIcon, HelpCircleIcon, RingArt, ShieldCheckIcon } from "@/components/Icons";
import { ACTIVITY_REQUEST_KEY, activityById, activityRequestIssues, commercialActivities, parseActivityRequest, type CommercialActivity as Activity } from "./commercial-activity-model";
import common from "./IdentityVerification.module.css";
import d from "./OrderDetails.module.css";
import styles from "./CommercialActivity.module.css";

function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("sidra-activity-request", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("sidra-activity-request", callback); }; }
function snapshot() { try { return sessionStorage.getItem(ACTIVITY_REQUEST_KEY) || ""; } catch { return ""; } }

export function CommercialActivity({ currentActivity, sample, variant, selection, onSelectionChange }: { currentActivity: Activity; sample: boolean; variant: "activity" | "disclosure"; selection: Activity; onSelectionChange: (value: Activity) => void }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const saved = parseActivityRequest(raw);
  const [expanded, setExpanded] = useState(true);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = activityById(selection);
  function requestChange() { setReason(saved?.from === currentActivity && saved.to === selection ? saved.reason : ""); setFeedback(""); dialog.current?.showModal(); }
  function saveRequest() {
    const request = { from: currentActivity, to: selection, reason: reason.trim(), at: new Date().toISOString() };
    const issues = activityRequestIssues(request);
    if (issues.length) { setFeedback(issues.join(" ")); return; }
    try { sessionStorage.setItem(ACTIVITY_REQUEST_KEY, JSON.stringify(request)); window.dispatchEvent(new Event("sidra-activity-request")); setFeedback("Activity change request saved locally. Business activity and verification status have not changed; no request was submitted."); }
    catch { setFeedback("The request could not be saved. Check browser storage and retry."); }
  }
  return <>
    {variant === "activity" && <section className={styles.panel}>
      <button className={styles.heading} aria-expanded={expanded} aria-controls="commercial-activity-content" onClick={() => setExpanded(!expanded)}><span><b>♙</b> Commercial Activity &amp; KTBS Requirement <HelpCircleIcon /></span><ChevronDownIcon /></button>
      <div id="commercial-activity-content" hidden={!expanded}><p className={styles.description}>Select your main commercial activity to preview its KTBS requirement.</p><label className={styles.select}>Commercial Activity<select aria-label="Commercial activity preview" value={selection} onChange={(event) => onSelectionChange(event.target.value as Activity)}>{commercialActivities.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select><span data-kind={selection}>{selected.requirement}</span></label>
        <div className={styles.cards}>{commercialActivities.map((item) => <button key={item.id} aria-pressed={selection === item.id} onClick={() => onSelectionChange(item.id)}>{item.icon === "gold" ? <DiamondIcon /> : item.icon === "silver" ? <RingArt /> : <GridIcon />}<strong>{item.title}</strong><small data-kind={item.id}>{item.requirement}</small></button>)}</div>
        <div className={styles.notice}><HelpCircleIcon /><p>Her perakende şube için KTBS ayrı değerlendirilir. Doğrulanmış KTBS bilgisi şubeye özeldir.</p></div>
        {selection !== currentActivity && <p className={styles.previewNote}>Requirement preview only. Current activity: {activityById(currentActivity).title}.</p>}
      </div>
    </section>}
    {variant === "disclosure" && <section className={`${styles.panel} ${styles.disclosure}`}>
      <header><h2>⚑ Advertising Disclosure (System Enforced)</h2><span className={styles.active}>{sample ? "Active (sample)" : "System managed"}</span></header>
      <p className={styles.description}>Business details are automatically included where required by the current activity. Selecting a different activity above previews its requirement; it does not change your business records.</p>
      <div className={styles.enforced}><ShieldCheckIcon /><div><strong>Automatically applied where required</strong><p>Business information is included in the applicable store, product listing and advertising disclosures. This cannot be disabled for applicable activities.</p></div></div>
      <div className={styles.change}><span>⚠</span><div><strong>Change of Activity</strong><p>A change of commercial activity may require verification. Prepare a change request for review.</p><button className={d.secondary} onClick={requestChange}>Request Activity Change →</button></div></div>
      {saved && saved.from === currentActivity && <p className={styles.previewNote}>Local request draft: {activityById(saved.to).title}. Not submitted.</p>}
    </section>}
    {variant === "disclosure" && <dialog ref={dialog} className={`${common.dialog} ${styles.dialog}`} aria-labelledby="activity-change-title"><header><h2 id="activity-change-title">Request Activity Change</h2><button aria-label="Close activity request" onClick={() => dialog.current?.close()}><CloseIcon /></button></header><form onSubmit={(event) => { event.preventDefault(); saveRequest(); }}><p className={styles.description}>Prepare a request draft. The current business activity and verification records remain unchanged until a connected verification service processes the request.</p><label>Current Activity<input value={activityById(currentActivity).title} readOnly /></label><label>Requested Activity<select value={selection} onChange={(event) => { onSelectionChange(event.target.value as Activity); setFeedback(""); }}>{commercialActivities.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>Reason<textarea rows={4} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>{feedback && <p className={styles.feedback} role="status">{feedback}</p>}<footer><button type="button" className={d.secondary} onClick={() => dialog.current?.close()}>Close</button><button className={d.primary}>Save Request Draft</button></footer></form></dialog>}
  </>;
}
