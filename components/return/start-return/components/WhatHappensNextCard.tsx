import React from "react";

interface WhatHappensNextCardProps {
  variant?: "grid" | "list";
}

export function WhatHappensNextCard({ variant = "grid" }: WhatHappensNextCardProps) {
  if (variant === "list") {
    return (
      <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-4">
        <h3 className="text-base sm:text-lg font-serif font-normal text-ink">
          What happens next?
        </h3>

        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="size-6 rounded-full bg-ink text-white flex items-center justify-center text-xs font-bold shrink-0">
              1
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-ink">
                Inspection (in progress)
              </p>
              <p className="text-[11px] text-muted leading-relaxed">
                We&apos;ll inspect your return (usually 3–7 business days).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="size-6 rounded-full bg-white border border-line text-muted flex items-center justify-center text-xs font-medium shrink-0">
              2
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-ink">Refund issued</p>
              <p className="text-[11px] text-muted leading-relaxed">
                You&apos;ll receive an email once the refund is issued (estimated 18–25 Sep 2026).
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-4">
      <div>
        <h3 className="font-serif text-base sm:text-lg text-ink font-normal">
          What happens next?
        </h3>
        <p className="text-xs text-muted mt-0.5">
          We&apos;ll keep you updated at every step.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
        {[
          {
            num: "1",
            title: "1. Courier pickup",
            desc: "We'll collect your package on 12 Sep 2026.",
          },
          {
            num: "2",
            title: "2. In transit",
            desc: "Your return will be on its way to our facility.",
          },
          {
            num: "3",
            title: "3. Inspection",
            desc: "We'll inspect the item (3-7 business days).",
          },
          {
            num: "4",
            title: "4. Refund issued",
            desc: "You'll receive your refund to the original payment method.",
          },
        ].map((s) => (
          <div key={s.num} className="text-xs space-y-1">
            <p className="font-semibold text-ink">{s.title}</p>
            <p className="text-[11px] text-muted leading-snug">{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
