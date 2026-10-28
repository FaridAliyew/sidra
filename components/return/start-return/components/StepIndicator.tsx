import React from "react";
import { CheckIcon } from "@/components/Icons";
import { FLOW_STEPS } from "./startReturnData";

interface StepIndicatorProps {
  currentStep: number;
}

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  return (
    <div className="rounded-sm border border-line/60 bg-cream-50 p-4 sm:p-5">
      <div className="relative">
        <div className="hidden sm:block absolute top-[16px] left-[10%] right-[10%] h-[1.5px] bg-[#e6ddd2] z-0" />
        <div className="grid grid-cols-4 gap-2 relative z-10">
          {FLOW_STEPS.map((s) => {
            const isPast = s.step < currentStep;
            const isCurrent = s.step === currentStep;

            return (
              <div key={s.step} className="flex flex-col items-center text-center">
                <div
                  className={`size-8 sm:size-9 rounded-full flex items-center justify-center font-medium text-xs sm:text-sm shadow-2xs transition-colors ${
                    isCurrent
                      ? "bg-ink text-white"
                      : isPast
                      ? "bg-[#e9bfa4] border border-line text-ink"
                      : "bg-white border border-line text-muted"
                  }`}
                >
                  {isPast ? (
                    <CheckIcon className="w-3.5 h-3.5 text-ink stroke-[2.5]" />
                  ) : (
                    s.step
                  )}
                </div>
                <span
                  className={`mt-2 text-[11px] sm:text-xs font-semibold ${
                    isCurrent || isPast ? "text-ink" : "text-muted"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
