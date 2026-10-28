import React from "react";
import { TRUST_BAR_ITEMS } from "./data";

export function ReturnTrustBar() {
  return (
    <section aria-label="Why choose Sidra" className="mt-8 sm:mt-12 border-y border-line/60 bg-cream-50">
      <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6 lg:px-12 lg:py-7">
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 lg:gap-6">
          {TRUST_BAR_ITEMS.map((item) => {
            const ItemIcon = item.icon;
            return (
              <li key={item.title} className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0">
                  <ItemIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-xs text-[#161412] truncate leading-tight">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-muted truncate mt-0.5">{item.subtitle}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
