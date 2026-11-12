import React from "react";
import { CheckIcon } from "@/components/Icons";

interface PostReturnStatusBarProps {
  currentMilestone: 1 | 2 | 3 | 4;
}

export function PostReturnStatusBar({ currentMilestone }: PostReturnStatusBarProps) {
  const MILESTONES = [
    {
      step: 1,
      title: "Pickup scheduled",
      date: "12 Sep 2026",
      time: "10:00 - 14:00",
    },
    {
      step: 2,
      title: "Package in transit",
      date: currentMilestone >= 3 ? "13 Sep 2026" : "Estimated",
      time: currentMilestone >= 3 ? "" : "13-14 Sep",
    },
    {
      step: 3,
      title: "Received & inspected",
      date: currentMilestone >= 3 ? "15 Sep 2026" : "Estimated",
      time: currentMilestone >= 3 ? "" : "15-18 Sep",
    },
    {
      step: 4,
      title: "Refund issued",
      date: "Estimated",
      time: "18-25 Sep",
    },
  ];

  return (
    <div className="rounded-sm border border-line/60 bg-cream-50 p-4 sm:p-5">
      <div className="relative">
        <div className="hidden sm:block absolute top-[16px] left-[10%] right-[10%] h-[1.5px] bg-[#e6ddd2] z-0" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative z-10">
          {MILESTONES.map((s) => {
            const isCompleted = s.step < currentMilestone;
            const isActive = s.step === currentMilestone;

            return (
              <div key={s.step} className="flex flex-col items-center text-center">
                <div
                  className={`size-8 sm:size-9 rounded-full flex items-center justify-center font-medium text-xs sm:text-sm shadow-2xs transition-colors ${
                    isActive
                      ? "bg-ink text-white"
                      : isCompleted
                      ? "bg-white border-2 border-ink text-ink font-bold"
                      : "bg-white border border-line text-muted"
                  }`}
                >
                  {isCompleted ? (
                    <CheckIcon className="w-3.5 h-3.5 text-ink stroke-[2.5]" />
                  ) : isActive && currentMilestone === 1 ? (
                    <CheckIcon className="w-3.5 h-3.5" />
                  ) : (
                    s.step
                  )}
                </div>
                <span
                  className={`mt-2 text-[11px] sm:text-xs font-semibold ${
                    isActive || isCompleted ? "text-ink" : "text-muted"
                  }`}
                >
                  {s.title}
                </span>
                <span className="text-[10px] sm:text-[11px] text-muted">
                  {s.date} {s.time}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
