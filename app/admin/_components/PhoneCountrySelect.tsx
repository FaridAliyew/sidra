"use client";

import { useRef, useState } from "react";
import styles from "./SellerRegistration.module.css";

type Country = { code: string; label: string; name: string };

export function CountryFlag({ code }: { code: string }) {
  return (
    <svg viewBox="0 0 30 20" width="24" height="16" className={styles.flag} aria-hidden="true">
      {code === "AZ" && <><path fill="#0092bc" d="M0 0h30v7H0z" /><path fill="#e63242" d="M0 7h30v6H0z" /><path fill="#00a65a" d="M0 13h30v7H0z" /><circle cx="14" cy="10" r="3" fill="#fff" /><circle cx="15" cy="10" r="2.5" fill="#e63242" /><path fill="#fff" d="m19 7 .4 1.9 1.7-.9-1 1.6 1.9.4-1.9.4 1 1.6-1.7-.9L19 13l-.4-1.9-1.7.9 1-1.6L16 10l1.9-.4-1-1.6 1.7.9Z" /></>}
      {code === "TR" && <><path fill="#e30a17" d="M0 0h30v20H0z" /><circle cx="12" cy="10" r="5" fill="#fff" /><circle cx="13.5" cy="10" r="4" fill="#e30a17" /><path fill="#fff" d="m18.6 6.4 .1 2.8 2.7.8-2.6 1 .1 2.8-1.7-2.2-2.6 1 .9-2.7-1.8-2.2 2.8.1Z" /></>}
      {code === "GB" && <><path fill="#012169" d="M0 0h30v20H0z" /><path stroke="#fff" strokeWidth="5" d="m0 0 30 20M30 0 0 20" /><path stroke="#c8102e" strokeWidth="2" d="m0 0 30 20M30 0 0 20" /><path stroke="#fff" strokeWidth="7" d="M15 0v20M0 10h30" /><path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30" /></>}
      {code === "US" && <><path fill="#fff" d="M0 0h30v20H0z" />{Array.from({ length: 7 }, (_, index) => <path key={index} fill="#b22234" d={`M0 ${index * 40 / 13}h30v${20 / 13}H0z`} />)}<path fill="#3c3b6e" d="M0 0h13v10.8H0z" />{Array.from({ length: 5 }, (_, row) => Array.from({ length: 6 }, (_, col) => <circle key={`${row}-${col}`} cx={1 + col * 2.1} cy={1 + row * 2.1} r=".45" fill="#fff" />))}</>}
    </svg>
  );
}

export function PhoneCountrySelect({ countries, value, onChange }: { countries: readonly Country[]; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = countries.find((country) => country.code === value)!;

  return (
    <div className={styles.countrySelect} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={(event) => { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } }}>
      <input type="hidden" name="country" value={value} />
      <button ref={trigger} type="button" className={styles.countryTrigger} aria-label={`Phone country code: ${selected.name} ${selected.label}`} aria-expanded={open} aria-controls="phone-country-options" onClick={() => setOpen(!open)}><CountryFlag code={value} /><span>{selected.label}</span><svg className={styles.countryChevron} width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></button>
      {open && <ul id="phone-country-options" className={styles.countryOptions} aria-label="Phone country codes">{countries.map((country) => <li key={country.code}><button type="button" aria-pressed={country.code === value} onClick={() => { onChange(country.code); setOpen(false); trigger.current?.focus(); }}><CountryFlag code={country.code} /><span>{country.name}</span><span>{country.label}</span></button></li>)}</ul>}
    </div>
  );
}
