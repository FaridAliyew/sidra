import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Stories & Community | SIDRA — Jewellery Lives Further",
  description:
    "Explore inspiring stories, artisan craft, and the global jewellery community at SIDRA.",
};

export default function StoriesPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-cream-50 font-sans text-ink">
        {/* Hero */}
        <section className="border-b border-line/60 bg-cream-100/50 py-16 sm:py-20">
          <div className="mx-auto max-w-[1440px] px-4 text-center sm:px-6 lg:px-10">
            <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-ink-soft">
              People • Craft • Impact
            </span>
            <h1 className="mt-3 font-serif text-3xl text-ink sm:text-5xl lg:text-6xl">
              A Global Community of Beauty
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-[14px] leading-relaxed text-ink-soft sm:text-[16px]">
              Every jewel tells a story of heritage, love, and dedicated craftsmanship. Discover the people and passions shaping SIDRA.
            </p>
          </div>
        </section>

        {/* Stories Content */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {/* Story 1 */}
              <article className="group overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-all duration-300 hover:shadow-md">
                <div className="aspect-[16/10] bg-cream-200 relative overflow-hidden flex items-center justify-center">
                  <span className="font-serif italic text-2xl text-ink/40">Heritage & Craft</span>
                </div>
                <div className="p-6">
                  <span className="text-[11.5px] font-semibold uppercase tracking-wider text-rose-gold-dark">
                    Artisans
                  </span>
                  <h2 className="mt-2 font-serif text-xl text-ink group-hover:text-ink-soft transition-colors">
                    Preserving Ancient Metalwork Techniques
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                    How master jewellers blend generations-old handcrafting traditions with modern sustainable sourcing.
                  </p>
                </div>
              </article>

              {/* Story 2 */}
              <article className="group overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-all duration-300 hover:shadow-md">
                <div className="aspect-[16/10] bg-cream-200 relative overflow-hidden flex items-center justify-center">
                  <span className="font-serif italic text-2xl text-ink/40">Conscious Luxury</span>
                </div>
                <div className="p-6">
                  <span className="text-[11.5px] font-semibold uppercase tracking-wider text-rose-gold-dark">
                    Sustainability
                  </span>
                  <h2 className="mt-2 font-serif text-xl text-ink group-hover:text-ink-soft transition-colors">
                    The Journey of Ethical Gold
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                    Tracing certified recycled gold from responsible origins straight to timeless heirloom pieces.
                  </p>
                </div>
              </article>

              {/* Story 3 */}
              <article className="group overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-all duration-300 hover:shadow-md">
                <div className="aspect-[16/10] bg-cream-200 relative overflow-hidden flex items-center justify-center">
                  <span className="font-serif italic text-2xl text-ink/40">Curator&apos;s Journal</span>
                </div>
                <div className="p-6">
                  <span className="text-[11.5px] font-semibold uppercase tracking-wider text-rose-gold-dark">
                    Trends & Style
                  </span>
                  <h2 className="mt-2 font-serif text-xl text-ink group-hover:text-ink-soft transition-colors">
                    Curating Timeless Everyday Diamonds
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                    Our lead stylists share their philosophy on styling diamonds effortlessly from day to evening.
                  </p>
                </div>
              </article>
            </div>

            <div className="mt-12 text-center">
              <Link
                href="/jewellery"
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-7 py-3 text-[13px] font-medium text-white transition-colors hover:bg-ink-soft"
              >
                <span>Explore Jewellery</span>
                <ArrowRightIcon width={14} height={14} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
