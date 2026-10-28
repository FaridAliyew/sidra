import React from "react";
import { ArrowRightIcon, ChevronRightIcon } from "@/components/Icons";
import { TOP_CARDS, BOTTOM_CARDS } from "./data";

export function ReturnInfoCards() {
  return (
    <section className="space-y-4 pt-2">
      {/* Desktop View (md and up): 3 Cards Top + 2 Cards Bottom */}
      <div className="hidden md:block space-y-4">
        {/* Top Row: 3 Cards */}
        <div className="grid grid-cols-3 gap-4 lg:gap-5">
          {TOP_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="rounded-2xl border border-line/60 bg-cream-50 p-5 lg:p-6 flex flex-col justify-between hover:border-sand-400 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <div className="size-8 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-sm text-ink">{card.title}</h3>
                  </div>
                  <p className="text-xs text-muted leading-relaxed mb-4">{card.desc}</p>
                  <ul className="space-y-2 text-xs text-ink-soft">
                    {card.bullets.map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-sand-400 font-bold">&rsaquo;</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pt-4 mt-4 border-t border-line/50">
                  <span className="text-xs font-medium text-ink hover:underline flex items-center gap-1 cursor-pointer group">
                    <span>{card.linkText}</span>
                    <ArrowRightIcon className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Row: 2 Cards */}
        <div className="grid grid-cols-2 gap-4 lg:gap-5">
          {BOTTOM_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="rounded-2xl border border-line/60 bg-cream-50 p-5 lg:p-6 flex items-center justify-between hover:border-sand-400 transition-colors"
              >
                <div className="max-w-md">
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="size-8 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-sm text-ink">{card.title}</h3>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{card.desc}</p>
                </div>
                <span className="text-xs font-medium text-ink hover:underline shrink-0 ml-4 flex items-center gap-1 cursor-pointer group">
                  <span>{card.linkText}</span>
                  <ArrowRightIcon className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tablet & Mobile View (under md): List Rows with Chevron */}
      <div className="block md:hidden space-y-2.5">
        {[...TOP_CARDS, ...BOTTOM_CARDS].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="cursor-pointer rounded-xl border border-line/60 bg-cream-50 p-4 flex items-center justify-between hover:bg-white transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-xs sm:text-sm text-ink">{item.title}</h4>
                  <p className="text-[11px] text-muted line-clamp-1">
                    {"mobileDesc" in item ? item.mobileDesc : item.desc}
                  </p>
                </div>
              </div>
              <ChevronRightIcon className="w-4 h-4 text-muted shrink-0 ml-2" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
