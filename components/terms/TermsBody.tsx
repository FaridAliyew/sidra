"use client";

import { useEffect, useState } from "react";
import { FileTextIcon } from "../Icons";
import { KEY_TERMS_ID } from "./termsConstants";
import { TERMS_SECTIONS, type TermsSection } from "./termsData";
import { TermsSidebar } from "./TermsSidebar";
import { KeyTerms } from "./KeyTerms";
import { TermsSections } from "./TermsSections";
import { OrdersRightsBanner } from "./OrdersRightsBanner";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://user-api.sidra.gold/api/v1";

type ApiTermItem = {
  code?: string;
  title?: string;
  body?: string;
};

/** Holds the shared state between the sidebar and the section accordion. */
export function TermsBody() {
  const [sections, setSections] = useState<TermsSection[]>(TERMS_SECTIONS);
  const [activeId, setActiveId] = useState(KEY_TERMS_ID);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchTerms() {
      try {
        const res = await fetch(`${API_BASE_URL}/legal/terms-and-conditions`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const json = await res.json();
        const payload = json?.data ?? json;
        const apiTerms: ApiTermItem[] = Array.isArray(payload?.terms)
          ? payload.terms.filter((t: ApiTermItem) => t?.title || t?.body)
          : [];

        if (active && apiTerms.length > 0) {
          const mapped: TermsSection[] = apiTerms.map((item, idx) => {
            const fallback = TERMS_SECTIONS[idx];
            const id =
              item.code?.toLowerCase().replace(/[^a-z0-9-]+/g, "-") ||
              fallback?.id ||
              `term-${idx + 1}`;
            const title = item.title || fallback?.title || `Section ${idx + 1}`;
            const paragraphs = item.body
              ? item.body.split(/\n+/).filter(Boolean)
              : fallback?.body || [];

            return {
              id,
              title,
              navLabel: fallback?.navLabel || title,
              icon: fallback?.icon || FileTextIcon,
              body: paragraphs,
            };
          });
          setSections(mapped);
        }
      } catch {
        // API əlçatan olmazsa statik TERMS_SECTIONS qalır
      }
    }

    fetchTerms();
    return () => {
      active = false;
    };
  }, []);

  const select = (id: string) => {
    setActiveId(id);
    if (sections.some((s) => s.id === id)) setOpenId(id);
  };

  const toggle = (id: string) => {
    setOpenId((cur) => (cur === id ? null : id));
    setActiveId(id);
  };

  return (
    <div className="mx-auto grid max-w-[1440px] gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:px-10 lg:py-8">
      <TermsSidebar sections={sections} activeId={activeId} onSelect={select} />

      <div className="min-w-0 space-y-6 lg:space-y-8">
        <KeyTerms />
        <TermsSections sections={sections} openId={openId} onToggle={toggle} />
        <OrdersRightsBanner />
      </div>
    </div>
  );
}