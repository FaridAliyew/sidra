"use client";

import React, { useState } from "react";
import { ArrowRightIcon, ChevronDownIcon } from "@/components/Icons";
import { FAQ_COL_1, FAQ_COL_2 } from "./data";

export function ReturnFaq() {
  // Hansı sualların açıq olduğunu saxlayan state
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    "faq-1": true, // İlk sual nümunə olaraq açıq gəlir
  });

  // Tək bir sualı açıb-bağlamaq funksiyası
  const toggleFaq = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // "View all FAQs" kliklədikdə hamısını açmaq
  const handleToggleAll = () => {
    const allIds = [...FAQ_COL_1, ...FAQ_COL_2].map((item) => item.id);
    const areAllOpen = allIds.every((id) => openIds[id]);

    if (areAllOpen) {
      setOpenIds({});
    } else {
      const newOpen: Record<string, boolean> = {};
      allIds.forEach((id) => {
        newOpen[id] = true;
      });
      setOpenIds(newOpen);
    }
  };

  return (
    <section className="pt-2">
      {/* FAQ Başlıq və Hamısını göstər linki */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl sm:text-2xl font-serif font-normal text-ink">
          Frequently Asked Questions
        </h2>
        <button
          type="button"
          onClick={handleToggleAll}
          className="text-xs sm:text-sm font-medium text-ink hover:underline flex items-center gap-1 cursor-pointer group"
        >
          <span>View all FAQs</span>
          <ArrowRightIcon className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* 2 Sütunlu FAQ Şəbəkəsi */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Sütun 1 */}
        <div className="space-y-3">
          {FAQ_COL_1.map((item) => {
            const isOpen = Boolean(openIds[item.id]);
            return (
              <div
                key={item.id}
                className="rounded-xl border border-line/60 bg-cream-50 overflow-hidden transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(item.id)}
                  className="w-full flex items-center justify-between gap-3 p-4 text-left cursor-pointer hover:bg-white/60 transition-colors"
                >
                  <span className="text-xs sm:text-[13px] font-medium text-ink">
                    {item.question}
                  </span>
                  <span className="text-muted shrink-0">
                    <ChevronDownIcon
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-ink" : ""
                      }`}
                    />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 border-t border-line/40 text-xs text-muted leading-relaxed bg-white/40 animate-fade-in">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Sütun 2 */}
        <div className="space-y-3">
          {FAQ_COL_2.map((item) => {
            const isOpen = Boolean(openIds[item.id]);
            return (
              <div
                key={item.id}
                className="rounded-xl border border-line/60 bg-cream-50 overflow-hidden transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(item.id)}
                  className="w-full flex items-center justify-between gap-3 p-4 text-left cursor-pointer hover:bg-white/60 transition-colors"
                >
                  <span className="text-xs sm:text-[13px] font-medium text-ink">
                    {item.question}
                  </span>
                  <span className="text-muted shrink-0">
                    <ChevronDownIcon
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-ink" : ""
                      }`}
                    />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 border-t border-line/40 text-xs text-muted leading-relaxed bg-white/40 animate-fade-in">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
