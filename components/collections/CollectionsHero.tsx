"use client";

import Link from "next/link";

import Image from "next/image";
import heroSecImg from "@/app/images/heroSecImg.jpeg";
import { HERO_PILLS } from "./data";

import { FilterState } from "./types";

type HeroPillItem = {
  name: string;
  category?: string;
  image: any;
};

type CollectionsHeroProps = {
  filters: FilterState;
  onTogglePill: (pillName: string, category?: string) => void;
  searchQuery?: string | null;
  resultCount?: number;
  pills?: HeroPillItem[];
  banner?: {
    title?: string;
    description?: string;
    imageUrl?: string;
  } | null;
};

export function CollectionsHero({
  filters,
  onTogglePill,
  searchQuery,
  resultCount,
  pills,
  banner,
}: CollectionsHeroProps) {
  const displayPills = pills && pills.length > 0 ? pills : HERO_PILLS;
  return (
    <section className="relative overflow-hidden bg-cream-200 border-b border-line/60">
      {/* Background Image: stacked rings photo */}
      <div className="absolute inset-0 h-full w-full">
        <Image
          src={banner?.imageUrl || heroSecImg}
          alt={banner?.title || "Sidra Rings Collection"}
          fill
          priority
          sizes="100vw"
          unoptimized={Boolean(banner?.imageUrl)}
          className="object-cover object-[78%_center] sm:object-[72%_center] md:object-[68%_center] lg:object-[60%_center]"
        />
        {/* Soft radial & linear gradient to ensure text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-cream-100/95 via-cream-100/80 to-transparent sm:from-cream-100/90 sm:via-cream-100/60 sm:to-transparent lg:from-cream-100/85 lg:via-cream-100/40 lg:to-transparent" />
      </div>

      {/* Script handwritten text on top-right */}
      {searchQuery ? (
        <p
          className="pointer-events-none absolute top-6 right-6 z-10 hidden font-script text-2xl leading-tight text-white drop-shadow-sm md:block lg:top-8 lg:right-12 lg:text-[30px]"
          aria-hidden
        >
          More
          <br />
          <span className="pl-3">Than</span>
          <br />
          <span className="pl-6">A Ring</span>
        </p>
      ) : (
        <p
          className="pointer-events-none absolute top-6 right-6 z-10 hidden font-script text-2xl leading-tight text-white drop-shadow-sm md:block lg:top-8 lg:right-12 lg:text-[30px]"
          aria-hidden
        >
          More
          <br />
          <span className="pl-3">Stories</span>
          <br />
          <span className="pl-6">Brighter</span>
          <br />
          <span className="pl-9">Lives</span>
        </p>
      )}

      {/* Container */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {/* Title and description */}
        <div className="max-w-[620px]">
          {searchQuery ? (
            <>
              {/* Breadcrumb: Home > Search */}
              <nav aria-label="Breadcrumb" className="mb-2 sm:mb-2.5 flex items-center gap-1.5 text-[12px] sm:text-[12.5px] text-ink-soft">
                <Link href="/" className="hover:text-ink transition-colors cursor-pointer">
                  Home
                </Link>
                <span className="text-muted/60 select-none text-[11px]" aria-hidden="true">&gt;</span>
                <span className="text-ink font-medium">Search</span>
              </nav>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[46px] tracking-tight text-ink leading-[1.1]">
                Search Results for &ldquo;{searchQuery}&rdquo;
              </h1>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft sm:text-[14.5px]">
                {resultCount != null ? resultCount.toLocaleString() : "0"} exquisite {resultCount === 1 ? "piece" : "pieces"} from trusted brands around the world.
              </p>
            </>
          ) : (
            <>
              <h1 className="font-serif text-4xl tracking-tight text-ink sm:text-5xl lg:text-[56px] leading-[1.05]">
                {banner?.title || "Rings"}
              </h1>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft sm:text-[14.5px]">
                {banner?.description || "Symbols of love, style and every beautiful tomorrow. Discover rings for every moment and every story."}
              </p>
            </>
          )}
        </div>

        {!searchQuery && (
          <div className="mt-6 hidden flex-wrap items-center gap-2.5 sm:gap-3 md:flex">
            {displayPills.map((pill) => {
              const isActive =
                (pill.category && filters.categories.includes(pill.category)) ||
                (pill.name === "Diamond" && filters.gemstones.includes("Diamond"));

              return (
                <button
                  key={pill.name}
                  type="button"
                  onClick={() => onTogglePill(pill.name, pill.category)}
                  className={`group flex cursor-pointer items-center gap-2.5 rounded-full border px-3 py-1.5 transition-all sm:px-3.5 sm:py-2 ${
                    isActive
                      ? "border-ink bg-ink text-white shadow-sm"
                      : "border-line/80 bg-white/80 text-ink backdrop-blur-xs hover:border-sand-400 hover:bg-white"
                  }`}
                >
                  <div className="relative size-7 shrink-0 overflow-hidden rounded-full bg-cream-100 p-0.5 sm:size-11">
                    <Image
                      src={pill.image}
                      alt={pill.name}
                      fill
                      sizes="32px"
                      className="object-contain p-0.5 transition-transform scale-150"
                    />
                  </div>
                  <span className="text-[12.5px] font-medium tracking-tight sm:text-[13px]">
                    {pill.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
