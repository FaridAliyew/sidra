"use client";

import { useEffect, useState } from "react";
import { PRIVACY_SECTIONS, type PrivacySection } from "./privacyData";
import { PrivacyToc } from "./PrivacyToc";
import { PrivacyGlance } from "./PrivacyGlance";
import { ManagePrivacy } from "./ManagePrivacy";
import { YourRights } from "./YourRights";
import { PrivacySections } from "./PrivacySections";
import { PrivacyPromo } from "./PrivacyPromo";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://user-api.sidra.gold/api/v1";

type ApiPrivacyClause = {
  code?: string;
  title?: string;
  summary?: string;
  body?: string;
};

export function PrivacyBody() {
  const [sections, setSections] = useState<PrivacySection[]>(PRIVACY_SECTIONS);
  const [activeId, setActiveId] = useState(PRIVACY_SECTIONS[0].id);
  const [openId, setOpenId] = useState<string | null>(PRIVACY_SECTIONS[0].id);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchPrivacyPolicy() {
      try {
        const res = await fetch(`${API_BASE_URL}/legal/privacy-policy`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const json = await res.json();
        const payload = json?.data ?? json;

        const rawItems: ApiPrivacyClause[] = Array.isArray(payload?.sections)
          ? payload.sections
          : Array.isArray(payload?.clauses)
            ? payload.clauses
            : Array.isArray(payload?.terms)
              ? payload.terms
              : [];

        const validItems = rawItems.filter((item) => item?.title || item?.body);

        if (active && validItems.length > 0) {
          const mapped: PrivacySection[] = validItems.map((item, idx) => {
            const fallback = PRIVACY_SECTIONS[idx];
            const id =
              item.code?.toLowerCase().replace(/[^a-z0-9-]+/g, "-") ||
              fallback?.id ||
              `privacy-${idx + 1}`;
            const title = item.title || fallback?.title || `Section ${idx + 1}`;
            const paragraphs = item.body
              ? item.body.split(/\n+/).filter(Boolean)
              : fallback?.body || [];
            const summary =
              item.summary ||
              paragraphs[0] ||
              fallback?.summary ||
              "";

            return {
              id,
              title,
              summary,
              body: paragraphs,
            };
          });
          setSections(mapped);
          setActiveId(mapped[0].id);
          setOpenId(mapped[0].id);
        }
      } catch {
        // API əlçatan olmazsa statik PRIVACY_SECTIONS qalır
      }
    }

    fetchPrivacyPolicy();
    return () => {
      active = false;
    };
  }, []);

  const select = (id: string) => {
    setActiveId(id);
    setOpenId(id);
    setShowAll(true);
  };

  const toggle = (id: string) => {
    setOpenId((cur) => (cur === id ? null : id));
    setActiveId(id);
  };

  return (
    <div className="mx-auto grid max-w-360 gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8 lg:px-10 lg:py-8">
      <PrivacyToc sections={sections} activeId={activeId} onSelect={select} />

      <div className="min-w-0 space-y-4">
        <PrivacyGlance />
        <ManagePrivacy />

        <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start xl:gap-5">
          <aside className="order-1 hidden space-y-4 sm:block xl:order-2">
            <YourRights />
            <PrivacyPromo className="hidden xl:block" />
          </aside>

          <div className="order-2 xl:order-1">
            <PrivacySections
              sections={sections}
              openId={openId}
              onToggle={toggle}
              showAll={showAll}
              onShowMore={() => setShowAll(true)}
            />
          </div>
        </div>

        <PrivacyPromo className="xl:hidden" />
      </div>
    </div>
  );
}