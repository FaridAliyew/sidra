import React from "react";
import { ArrowRightIcon, InfoIcon } from "@/components/Icons";

export function ReturnEligibility() {
  return (
    <section className="rounded-xl sm:rounded-2xl border border-line/70 bg-[#faf6f0] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
      <div className="flex items-start gap-3 flex-1">
        <div className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sand-200 text-ink">
          <InfoIcon className="w-3.5 h-3.5" />
        </div>
        <p className="text-xs sm:text-[13px] text-ink-soft leading-relaxed">
          Return eligibility varies by item. Certain jewellery may be excluded, including
          products whose price depends on market fluctuations, custom-made items, and
          hygiene-sensitive pierced earrings once protective seals are opened, where applicable.
        </p>
      </div>
      <button
        type="button"
        className="shrink-0 text-xs sm:text-sm font-medium text-ink hover:underline flex items-center gap-1 group self-end sm:self-center cursor-pointer"
      >
        <span>Check eligibility</span>
        <ArrowRightIcon className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
      </button>
    </section>
  );
}
