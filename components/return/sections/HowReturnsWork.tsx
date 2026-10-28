import React from "react";
import { RETURN_STEPS } from "./data";

export function HowReturnsWork() {
  return (
    <section className="pt-2">
      <h2 className="text-xl sm:text-2xl font-serif font-normal text-ink mb-4 sm:mb-5">
        How Returns Work
      </h2>

      {/* Stepper Card */}
      <div className="rounded-2xl sm:rounded-3xl border border-line/60 bg-cream-50 p-4 sm:p-6 lg:p-8 overflow-hidden">
        {/* Horizontal scroll container for smaller screens */}
        <div className="overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
          <div className="relative min-w-[580px] sm:min-w-0">
            {/* Horizontal connecting line passing right through the icon circles */}
            <div className="absolute top-[48px] sm:top-[52px] left-[7%] right-[7%] h-[1.5px] bg-[#e6ddd2] z-0" />

            {/* 5 Steps in a single horizontal row */}
            <div className="grid grid-cols-5 gap-2 relative z-10">
              {RETURN_STEPS.map((step) => {
                const StepIcon = step.icon;
                return (
                  <div
                    key={step.number}
                    className="flex flex-col items-center text-center px-1"
                  >
                    {/* Top: Step Number (1, 2, 3, 4, 5) */}
                    <div className="mb-2 text-xs sm:text-sm font-semibold text-[#776e66] bg-[#ffece7] rounded-full h-8 w-8 flex items-center justify-center">
                      <span>{step.number}</span>
                    </div>

                    {/* Circle: Icon inside the main circle */}
                    <div className="size-10 sm:size-12 lg:size-13 rounded-full bg-[#ffece7]  text-[#161412] flex items-center justify-center shadow-xs transition-transform duration-200 hover:scale-105">
                      <StepIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[#7a3a1a]" />
                    </div>

                    {/* Step Title */}
                    <h3 className="mt-3 font-semibold text-[11px] sm:text-xs lg:text-[13px] text-[#161412] leading-tight">
                      <span className="hidden sm:inline">{step.title}</span>
                      <span className="sm:hidden">{step.mobileTitle}</span>
                    </h3>

                    {/* Step Description */}
                    <p className="mt-1 text-[10px] sm:text-[11px] lg:text-xs text-[#776e66] leading-snug max-w-[130px]">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
