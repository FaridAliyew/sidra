"use client";

import { useId, useState, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from "./icons";

export const INPUT =
  "h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none";

/* Accordion row below lg, always-open card from lg up */
export function Section({ icon, title, summary, defaultOpen = false, className = "", children }: {
  icon: ReactNode; title: string; summary: string; defaultOpen?: boolean; className?: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={`rounded-xl border border-line bg-white/80 shadow-[0_1px_2px_rgba(60,40,20,.04)] ${className}`}>
      <h2>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center gap-3 p-4 text-left lg:pointer-events-none lg:p-5 lg:pb-3">
          <span className="shrink-0 text-ink">{icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-base text-ink lg:text-lg">{title}</span>
            <span className="block truncate text-xs text-muted lg:hidden">{summary}</span>
          </span>
          <ChevronRightIcon width={16} height={16} className={`shrink-0 text-ink transition-transform lg:hidden ${open ? "rotate-90" : ""}`} />
        </button>
      </h2>
      <div id={id} className={`${open ? "block" : "hidden"} px-4 pb-4 lg:block lg:px-5 lg:pb-5`}>{children}</div>
    </section>
  );
}

export function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
        on ? "border-[#D9BFA3] bg-sand font-medium text-ink" : "border-line bg-white text-ink/80 hover:bg-sand/50"}`}>
      {on && <CheckIcon width={12} height={12} strokeWidth={2.4} />}
      {label}
    </button>
  );
}

export function ChipGroup({ label, options, selected, onToggle }: {
  label: string; options: string[]; selected: string[]; onToggle: (v: string) => void;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-2 text-xs font-medium text-ink">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <Chip key={o} label={o} on={selected.includes(o)} onClick={() => onToggle(o)} />)}
      </div>
    </div>
  );
}

export function Switch({ label, helper, checked, onChange }: { label: string; helper?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0">
        <p id={`${id}-l`} className="text-sm text-ink">{label}</p>
        {helper && <p id={`${id}-h`} className="text-xs text-muted">{helper}</p>}
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-l`} aria-describedby={helper ? `${id}-h` : undefined}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${checked ? "bg-ink" : "bg-[#D8D1C8]"}`}>
        <span aria-hidden className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}

export function SelectField({ label, value, options, onChange, className = "" }: {
  label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; className?: string;
}) {
  const id = useId();
  return (
    <div className={`grid grid-cols-[100px_minmax(0,1fr)] items-center gap-3 ${className}`}>
      <label htmlFor={id} className="text-xs text-muted">{label}</label>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${INPUT} appearance-none pr-9`}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDownIcon width={16} height={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink" />
      </div>
    </div>
  );
}
