"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { Address, AddressFormValues } from "./types";
import { COUNTRIES, getCountry, SUGGESTIONS } from "./data";
import { Flag } from "./flags";
import { ChevronDownIcon, ChevronRightIcon, CloseIcon, LockIcon, PinIcon, PlusIcon, SearchIcon, CheckIcon } from "./icons";

const INPUT =
  "h-11 w-full rounded-lg border bg-white px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none";
const OK = "border-line";
const BAD = "border-[#B3261E]";

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");

interface Props {
  address?: Address;
  isDefault?: boolean;
  onClose: () => void;
  onSave: (values: AddressFormValues) => Promise<void> | void;
}

function Field({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-ink">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-[#B3261E]">{error}</p>}
    </div>
  );
}

function Check({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <label className={`flex items-center gap-3 text-sm text-ink ${disabled ? "opacity-70" : "cursor-pointer"}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden
        className="grid size-5 shrink-0 place-items-center rounded border border-ink/60 bg-white text-white peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
        <CheckIcon width={14} height={14} strokeWidth={2.4} className={checked ? "opacity-100" : "opacity-0"} />
      </span>
      {label}
    </label>
  );
}

export function AddNewAddressModal({ address, isDefault = false, onClose, onSave }: Props) {
  const uid = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const editing = Boolean(address);
  const initialCountry = getCountry(address?.countryCode ?? "TR");

  const [v, setV] = useState<AddressFormValues>({
    fullName: address?.fullName ?? "",
    countryCode: initialCountry.code,
    street: address?.street ?? "",
    apartment: address?.apartment ?? "",
    city: address?.city ?? "",
    state: address?.state ?? "",
    postalCode: address?.postalCode ?? "",
    phoneLocal: address ? address.phone.replace(initialCountry.dial, "").trim() : "",
    setDefault: isDefault,
    billingSame: address?.billingSameAsDelivery ?? true,
  });
  const [showApt, setShowApt] = useState(Boolean(address?.apartment));
  const [errors, setErrors] = useState<Partial<Record<keyof AddressFormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const country = getCountry(v.countryCode);
  const set = <K extends keyof AddressFormValues>(k: K, val: AddressFormValues[K]) => setV((p) => ({ ...p, [k]: val }));

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (!d.open) d.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState(0);
  const matches = useMemo(() => {
    const tokens = norm(v.street).split(/[\s,]+/).filter(Boolean);
    if (v.street.trim().length < 2) return [];
    return SUGGESTIONS.filter((s) => s.countryCode === v.countryCode && tokens.every((t) => norm(s.label).includes(t))).slice(0, 5);
  }, [v.street, v.countryCode]);

  const pick = (i: number) => {
    const s = matches[i];
    if (!s) return;
    setV((p) => ({ ...p, street: s.street, city: s.city, state: s.state, postalCode: s.postalCode }));
    setListOpen(false);
  };

  const onStreetKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!listOpen || matches.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % matches.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + matches.length) % matches.length); }
    else if (e.key === "Enter") { e.preventDefault(); pick(active); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setListOpen(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setServerError(null);

    const next: typeof errors = {};
    if (!v.fullName.trim()) next.fullName = "Please enter the recipient's full name.";
    if (!v.street.trim()) next.street = "Please enter the street address.";
    if (!v.city.trim()) next.city = "Required.";
    if (!v.postalCode.trim()) next.postalCode = "Required.";
    if (v.phoneLocal.replace(/\D/g, "").length < 7) next.phoneLocal = "Enter a valid phone number.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await onSave(v);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to save address.");
    } finally {
      setSubmitting(false);
    }
  };

  const id = (n: string) => `${uid}-${n}`;
  const listId = id("suggestions");

  return (
    <dialog ref={dialogRef} onClose={onClose} aria-labelledby={id("title")}
      onClick={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      className="m-0 mt-auto max-h-[92vh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-cream p-0 text-ink backdrop:bg-black/50 sm:m-auto sm:max-w-[480px] sm:rounded-2xl lg:max-w-[840px]">
      <div className="lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="relative hidden bg-sand lg:block">
          <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-center" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-sand/90 via-sand/40 to-transparent" />
          <p className="relative p-8 font-serif text-2xl leading-snug text-ink">
            A more beautiful world delivers closer.
            <span className="mt-3 block font-sans text-xs text-ink/80">Secure. Simple. Everywhere.</span>
          </p>
        </div>

        <form noValidate onSubmit={submit} className="space-y-4 p-5 sm:p-6">
          <header className="flex items-start justify-between gap-4">
            <div>
              <h2 id={id("title")} className="font-serif text-2xl text-ink">{editing ? "Edit Address" : "Add New Address"}</h2>
              <p className="mt-1 text-xs text-muted">
                {editing ? "Update your delivery address details." : "Add a delivery address to enjoy a seamless shopping experience."}
              </p>
            </div>
            <button type="button" disabled={submitting} onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink hover:bg-sand disabled:opacity-50">
              <CloseIcon />
            </button>
          </header>

          {serverError && (
            <div role="alert" className="rounded-lg border border-[#B3261E]/40 bg-[#B3261E]/10 px-3 py-2 text-xs text-[#B3261E]">
              {serverError}
            </div>
          )}

          <Field label="Full Name" htmlFor={id("name")} error={errors.fullName}>
            <input id={id("name")} autoComplete="name" value={v.fullName} onChange={(e) => set("fullName", e.target.value)}
              placeholder="Enter your full name" aria-invalid={Boolean(errors.fullName)} className={`${INPUT} ${errors.fullName ? BAD : OK}`} />
          </Field>

          <Field label="Country / Region" htmlFor={id("country")}>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"><Flag code={v.countryCode} /></span>
              <select id={id("country")} value={v.countryCode} onChange={(e) => set("countryCode", e.target.value)}
                className={`${INPUT} ${OK} appearance-none pl-12 pr-9`}>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
              <ChevronDownIcon width={16} height={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink" />
            </div>
          </Field>

          <Field label="Address" htmlFor={id("street")} error={errors.street}>
            <div className="relative">
              <input id={id("street")} role="combobox" aria-expanded={listOpen && matches.length > 0} aria-controls={listId}
                aria-autocomplete="list" aria-activedescendant={listOpen && matches.length ? id(`opt-${active}`) : undefined}
                autoComplete="off" value={v.street} placeholder="Start typing your address"
                onChange={(e) => { set("street", e.target.value); setListOpen(true); setActive(0); }}
                onFocus={() => setListOpen(true)} onBlur={() => setListOpen(false)} onKeyDown={onStreetKey}
                aria-invalid={Boolean(errors.street)} className={`${INPUT} ${errors.street ? BAD : OK} pr-10`} />
              <SearchIcon width={16} height={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink" />
              {listOpen && matches.length > 0 && (
                <ul id={listId} role="listbox" aria-label="Address suggestions"
                  className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-line bg-white shadow-lg">
                  {matches.map((s, i) => (
                    <li key={s.label} id={id(`opt-${i}`)} role="option" aria-selected={i === active}
                      onMouseDown={(e) => { e.preventDefault(); pick(i); }} onMouseEnter={() => setActive(i)}
                      className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 text-xs text-ink ${i === active ? "bg-sand" : ""}`}>
                      <PinIcon width={14} height={14} className="shrink-0" /> {s.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="City" htmlFor={id("city")} error={errors.city}>
              <input id={id("city")} autoComplete="address-level2" value={v.city} onChange={(e) => set("city", e.target.value)}
                aria-invalid={Boolean(errors.city)} className={`${INPUT} ${errors.city ? BAD : OK}`} />
            </Field>
            <Field label="State / Region" htmlFor={id("state")}>
              <input id={id("state")} autoComplete="address-level1" value={v.state} onChange={(e) => set("state", e.target.value)} className={`${INPUT} ${OK}`} />
            </Field>
            <Field label="Postal Code" htmlFor={id("zip")} error={errors.postalCode}>
              <input id={id("zip")} autoComplete="postal-code" value={v.postalCode} onChange={(e) => set("postalCode", e.target.value)}
                aria-invalid={Boolean(errors.postalCode)} className={`${INPUT} ${errors.postalCode ? BAD : OK}`} />
            </Field>
            <Field label="Phone Number" htmlFor={id("phone")} error={errors.phoneLocal}>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-xs text-ink">
                  <Flag code={v.countryCode} className="h-3.5 w-5" /> {country.dial}
                </span>
                <input id={id("phone")} type="tel" autoComplete="tel-national" inputMode="tel" value={v.phoneLocal}
                  onChange={(e) => set("phoneLocal", e.target.value)} placeholder="555 123 45 67"
                  aria-invalid={Boolean(errors.phoneLocal)} className={`${INPUT} ${errors.phoneLocal ? BAD : OK} pl-[5.25rem]`} />
              </div>
            </Field>
          </div>

          {showApt ? (
            <Field label="Apartment, suite, etc. (Optional)" htmlFor={id("apt")}>
              <input id={id("apt")} autoComplete="address-line2" value={v.apartment} onChange={(e) => set("apartment", e.target.value)} className={`${INPUT} ${OK}`} />
            </Field>
          ) : (
            <button type="button" onClick={() => setShowApt(true)}
              className="flex h-11 w-full items-center justify-between rounded-lg border border-line bg-white px-3 text-sm text-ink hover:bg-sand/50">
              <span className="flex items-center gap-2"><PlusIcon width={14} height={14} /> Add apartment, suite, etc. <span className="text-muted">(Optional)</span></span>
              <ChevronRightIcon width={16} height={16} />
            </button>
          )}

          <div className="space-y-3">
            <Check checked={v.setDefault} onChange={(c) => set("setDefault", c)} disabled={isDefault} label="Set as default delivery address" />
            <Check checked={v.billingSame} onChange={(c) => set("billingSame", c)} label="Billing address is the same as delivery address" />
          </div>

          <p className="flex items-start gap-2 text-xs text-muted">
            <LockIcon width={16} height={16} className="mt-0.5 shrink-0 text-ink" />
            Your address is used only for delivery and will be kept secure.
          </p>

          <div className="space-y-2 pt-1">
            <button type="submit" disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center rounded-md border border-ink bg-ink text-sm font-medium text-white hover:bg-ink/85 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              {submitting ? "Saving..." : "Save Address"}
            </button>
            <button type="button" disabled={submitting} onClick={onClose}
              className="inline-flex h-12 w-full items-center justify-center rounded-md border border-ink/80 bg-white text-sm font-medium text-ink hover:bg-sand disabled:opacity-60">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}