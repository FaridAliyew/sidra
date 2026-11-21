"use client";

import { useEffect, useState, useMemo } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { TopBar } from "@/components/layout/TopBar";
import {
  ArrowRightIcon,
  HelpCircleIcon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/Icons";

type FaqItem = {
  id: number;
  question: string;
  answer: string;
};

type FaqCategory = {
  code: string;
  name: string;
  description: string;
  faqs: FaqItem[];
};

export default function HelpCenterPage() {
  const [categories, setCategories] = useState<FaqCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/faqs")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.categories)) {
          setCategories(d.categories);
        }
      })
      .catch(() => {});
  }, []);

  const filteredCategories = useMemo(() => {
    return categories
      .filter((cat) => selectedCategory === "ALL" || cat.code === selectedCategory)
      .map((cat) => {
        if (!searchQuery.trim()) return cat;
        const q = searchQuery.toLowerCase().trim();
        const matchingFaqs = cat.faqs.filter(
          (f) =>
            f.question.toLowerCase().includes(q) ||
            f.answer.toLowerCase().includes(q)
        );
        return { ...cat, faqs: matchingFaqs };
      })
      .filter((cat) => cat.faqs.length > 0);
  }, [categories, selectedCategory, searchQuery]);

  return (
    <>
      <TopBar />
      <Header />
      <main className="min-h-screen bg-cream-50 font-sans text-ink">
        {/* Hero Section */}
        <section className="border-b border-line/60 bg-cream-100/50 py-12 sm:py-16">
          <div className="mx-auto max-w-[1440px] px-4 text-center sm:px-6 lg:px-10">
            <span className="text-[12px] font-semibold uppercase tracking-[0.22em] text-ink-soft">
              Help Center & Support
            </span>
            <h1 className="mt-2 font-serif text-3xl text-ink sm:text-5xl">
              How Can We Help You?
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
              Find answers regarding fine jewellery care, shipping timelines, sizing, returns, and boutique services.
            </p>

            {/* Quick Search */}
            <div className="mx-auto mt-6 max-w-lg">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search questions or keywords..."
                  className="h-12 w-full rounded-full border border-line bg-white pl-12 pr-4 text-sm text-ink placeholder:text-muted focus:border-sand-400 focus:outline-none shadow-2xs"
                />
                <SearchIcon
                  width={18}
                  height={18}
                  className="pointer-events-none absolute left-4 text-muted"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="py-10 sm:py-14">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[280px_1fr] lg:gap-14">
              {/* Left Column: Categories and Direct Contact */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Topics
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("ALL")}
                      className={`cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                        selectedCategory === "ALL"
                          ? "bg-ink text-white"
                          : "text-ink-soft hover:bg-cream-100 hover:text-ink"
                      }`}
                    >
                      All Topics
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.code}
                        type="button"
                        onClick={() => setSelectedCategory(cat.code)}
                        className={`cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                          selectedCategory === cat.code
                            ? "bg-ink text-white"
                            : "text-ink-soft hover:bg-cream-100 hover:text-ink"
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Direct Contact Card */}
                <div className="rounded-xl border border-line bg-white p-5 shadow-2xs">
                  <h4 className="font-serif text-base text-ink">Need Direct Assistance?</h4>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    Our concierge team and certified gemologists are available to assist you.
                  </p>
                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-ink-soft">
                      <span>Boutique:</span>
                      <span className="font-semibold text-ink">Port Baku Mall</span>
                    </div>
                    <div className="flex items-center justify-between text-ink-soft">
                      <span>Phone:</span>
                      <a href="tel:+994123104420" className="font-semibold text-ink hover:underline">
                        +994 12 310 44 20
                      </a>
                    </div>
                    <div className="flex items-center justify-between text-ink-soft">
                      <span>WhatsApp:</span>
                      <a
                        href="https://wa.me/994502104420"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-700 hover:underline"
                      >
                        +994 50 210 44 20
                      </a>
                    </div>
                  </div>
                  <a
                    href="https://wa.me/994502104420"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-ink py-2 text-xs font-medium text-white transition-colors hover:bg-ink-soft"
                  >
                    <span>Message on WhatsApp</span>
                    <ArrowRightIcon width={12} height={12} />
                  </a>
                </div>
              </div>

              {/* Right Column: FAQs List */}
              <div className="space-y-8">
                {filteredCategories.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line p-10 text-center">
                    <HelpCircleIcon width={32} height={32} className="mx-auto text-muted" />
                    <p className="mt-2 text-sm font-medium text-ink">No questions found</p>
                    <p className="mt-1 text-xs text-muted">Try searching for other keywords.</p>
                  </div>
                ) : (
                  filteredCategories.map((cat) => (
                    <div key={cat.code} className="space-y-3">
                      <div>
                        <h2 className="font-serif text-xl text-ink">{cat.name}</h2>
                        {cat.description && (
                          <p className="mt-0.5 text-xs text-muted">{cat.description}</p>
                        )}
                      </div>

                      <div className="divide-y divide-line/70 rounded-xl border border-line bg-white shadow-2xs">
                        {cat.faqs.map((faq) => {
                          const isOpen = openFaq === faq.id;
                          return (
                            <div key={faq.id} className="p-4 sm:p-5">
                              <button
                                type="button"
                                onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                                className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                              >
                                <span className="text-sm font-medium text-ink">
                                  {faq.question}
                                </span>
                                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-cream-100 text-ink">
                                  {isOpen ? (
                                    <MinusIcon width={13} height={13} />
                                  ) : (
                                    <PlusIcon width={13} height={13} />
                                  )}
                                </span>
                              </button>
                              {isOpen && (
                                <p className="mt-3 text-xs leading-relaxed text-ink-soft border-t border-line/40 pt-3">
                                  {faq.answer}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
