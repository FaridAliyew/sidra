"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDownIcon } from "./track-icons";

export function Panel({ title, defaultOpen = true, className = "", children }: {
  title: string; defaultOpen?: boolean; className?: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={className}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between py-3 text-left font-serif text-base text-ink lg:pointer-events-none lg:py-0 lg:text-lg">
          {title}
          <ChevronDownIcon width={16} height={16} className={`transition-transform lg:hidden ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={id} className={`${open ? "block" : "hidden"} pb-3 lg:mt-3 lg:block lg:pb-0`}>{children}</div>
    </section>
  );
}
