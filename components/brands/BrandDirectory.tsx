"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import heroImage from "@/app/images/brands/hero.png";
import desktopHeroImage from "@/app/images/brands/hero-desktop.png";
import { ArrowRightIcon, ChevronRightIcon, HeartIcon, SearchIcon } from "../Icons";
import { normalise, type Brand } from "./brands";
import "./brands.css";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const FOLLOW_KEY = "sidra.brands.following.ids";
const FOLLOW_EVENT = "sidra-brands-follow-change";
const { props: desktopHeroProps } = getImageProps({
  src: desktopHeroImage,
  alt: "SIDRA jewellery editorial image",
  fill: true,
  sizes: "55vw",
});

type DirectoryState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; brands: Brand[] };

function subscribeToFollowing(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(FOLLOW_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(FOLLOW_EVENT, callback);
  };
}

function readFollowing() {
  try { return window.localStorage.getItem(FOLLOW_KEY) ?? "[]"; }
  catch { return "[]"; }
}

function readIds(raw: string): number[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is number =>
      typeof id === "number" && Number.isSafeInteger(id) && id > 0) : [];
  } catch { return []; }
}

export function BrandDirectory() {
  const [directory, setDirectory] = useState<DirectoryState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("");
  const [followingOnly, setFollowingOnly] = useState(false);
  const [sort, setSort] = useState<"az" | "za">("az");
  const [temporaryFollowing, setTemporaryFollowing] = useState<number[] | null>(null);
  const followingSnapshot = useSyncExternalStore(subscribeToFollowing, readFollowing, () => "[]");
  const following = temporaryFollowing ?? readIds(followingSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/brands", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const message = response.status === 503
            ? "Brand directory is not configured yet. Please try again later."
            : "The brand directory is temporarily unavailable. Please try again.";
          setDirectory({ status: "error", message });
          return;
        }
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== "object" || !Array.isArray((payload as { brands?: unknown }).brands)) {
          throw new Error("Invalid directory response");
        }
        const brands = (payload as { brands: unknown[] }).brands;
        if (!brands.every((brand) => brand && typeof brand === "object" &&
            Number.isSafeInteger((brand as Brand).id) && typeof (brand as Brand).name === "string")) {
          throw new Error("Invalid directory response");
        }
        setDirectory({ status: "ready", brands: brands as Brand[] });
      })
      .catch(() => {
        if (!controller.signal.aborted) setDirectory({ status: "error", message: "The brand directory is temporarily unavailable. Please try again." });
      });
    return () => controller.abort();
  }, [attempt]);

  const brands = directory.status === "ready" ? directory.brands : [];
  const results = brands.filter((brand) =>
    normalise(brand.name).includes(normalise(query.trim())) &&
    (!letter || normalise(brand.name).startsWith(letter.toLowerCase())) &&
    (!followingOnly || following.includes(brand.id))
  ).sort((a, b) => (a.name.localeCompare(b.name) || a.id - b.id) * (sort === "za" ? -1 : 1));
  const groups = Array.from(new Set(results.map((brand) => normalise(brand.name)[0]?.toUpperCase() || "#")));
  const hasFilters = Boolean(query || letter || followingOnly);

  function toggleFollow(id: number) {
    const next = following.includes(id) ? following.filter((item) => item !== id) : [...following, id];
    try {
      window.localStorage.setItem(FOLLOW_KEY, JSON.stringify(next));
      setTemporaryFollowing(null);
      window.dispatchEvent(new Event(FOLLOW_EVENT));
    } catch { setTemporaryFollowing(next); }
  }

  function reset() {
    setQuery(""); setLetter(""); setFollowingOnly(false); setSort("az");
  }

  return <main className="min-w-0 flex-1 bg-[#fdfcf9]">
    <section aria-labelledby="brands-title" className="relative isolate overflow-hidden bg-[#ede5dc]">
      <div className="absolute inset-y-0 right-0 -z-20 w-[62%] sm:w-[58%] lg:w-[55%]">
        <picture>
          <source media="(min-width: 1024px)" srcSet={desktopHeroProps.srcSet} sizes={desktopHeroProps.sizes} />
          <Image src={heroImage} alt="SIDRA jewellery editorial image" fill fetchPriority="high" sizes="(min-width: 1024px) 55vw, 62vw" className="object-cover object-[65%_center]" />
        </picture>
      </div>
      <div className="brand-hero-blend pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#f3eee7] via-[#f3eee7]/85 to-transparent sm:via-[#f3eee7]/50" />
      <div className="relative mx-auto min-h-[240px] max-w-[1440px] px-4 pt-5 pb-6 sm:min-h-[280px] sm:px-6 lg:min-h-[315px] lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-5 hidden items-center gap-1 text-[11px] text-ink-soft sm:flex"><Link href="/" className="hover:underline">Home</Link><ChevronRightIcon width={12} height={12} /><span aria-current="page">Brands</span></nav>
        <h1 id="brands-title" className="font-serif text-[30px] leading-tight sm:text-[38px] lg:text-[52px]">Jewellery Brands</h1>
        <p className="mt-2 max-w-[265px] text-[12px] leading-relaxed text-ink-soft sm:max-w-[340px] sm:text-[13px] lg:max-w-[540px] lg:text-[16px]">Explore the brands currently listed on SIDRA.</p>
        <div role="search" className="relative mt-5 max-w-[540px] sm:max-w-[410px] lg:max-w-[540px]">
          <SearchIcon width={17} height={17} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input aria-label="Search brands" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search brands..." className="h-11 w-full rounded-full border border-line bg-white pr-4 pl-11 text-[12px] placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-sand-400 lg:h-12" />
        </div>
        <span className="mt-2 block text-[10px] text-ink-soft">Jewellery image: SIDRA editorial</span>
      </div>
    </section>

    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4">
        <p className="text-[12px] text-ink-soft">{directory.status === "ready" ? `${brands.length} brands` : "Brand directory"}</p>
        <label className="flex items-center gap-2 text-[12px] text-ink-soft">Sort
          <select aria-label="Sort brands" value={sort} onChange={(event) => setSort(event.target.value as "az" | "za")} className="rounded-md border border-line bg-white px-3 py-2"><option value="az">A–Z</option><option value="za">Z–A</option></select>
        </label>
      </div>
      <div aria-label="Filter by first letter" className="flex w-full gap-1 overflow-x-auto py-3 [scrollbar-width:none] sm:gap-0 lg:justify-between">
        {ALPHABET.map((initial) => <button key={initial} type="button" aria-pressed={letter === initial} onClick={() => setLetter(letter === initial ? "" : initial)} className={`grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-[11px] sm:size-9 ${letter === initial ? "bg-ink text-white" : "hover:bg-cream-200"}`}>{initial}</button>)}
        <button type="button" aria-label="Show all letters" onClick={() => setLetter("")} className="grid size-8 shrink-0 cursor-pointer place-items-center text-[11px] sm:size-9">#</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-[12px]"><input type="checkbox" checked={followingOnly} onChange={(event) => setFollowingOnly(event.target.checked)} className="size-4 accent-ink" />Brands saved in this browser ({following.length})</label>
        {hasFilters && <button type="button" onClick={reset} className="cursor-pointer text-[12px] underline underline-offset-4">Clear filters</button>}
      </div>

      <section id="all-brands" aria-labelledby="directory-title" className="scroll-mt-24 pb-12">
        <div className="mb-4 flex items-center justify-between gap-3"><h2 id="directory-title" className="font-serif text-[23px] sm:text-[26px]">All Brands (A – Z)</h2>{directory.status === "ready" && <p role="status" className="text-[11px] text-muted">{results.length} brands shown</p>}</div>
        {directory.status === "loading" && <div role="status" className="rounded-lg border border-line bg-cream-100 px-5 py-10 text-center text-[13px]">Loading brands…</div>}
        {directory.status === "error" && <div role="alert" className="rounded-lg border border-line bg-cream-100 px-5 py-10 text-center"><p className="text-[13px]">{directory.message}</p><button type="button" onClick={() => { setDirectory({ status: "loading" }); setAttempt((value) => value + 1); }} className="mt-4 rounded-full border border-line bg-white px-5 py-2 text-[12px] hover:border-sand-400">Retry</button></div>}
        {directory.status === "ready" && (results.length ? <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((initial) => <section key={initial} aria-label={`Brands starting with ${initial}`} className="mb-6 break-inside-avoid"><h3 className="mb-2 border-b border-line pb-1 text-[14px] font-semibold">{initial}</h3><ul>{results.filter((brand) => (normalise(brand.name)[0]?.toUpperCase() || "#") === initial).map((brand) => <li key={brand.id} className="flex min-h-10 items-center justify-between gap-2 border-b border-line/60 py-1.5 text-[12px] text-ink-soft"><span className="min-w-0 truncate">{brand.name}</span><button type="button" aria-pressed={following.includes(brand.id)} aria-label={`${following.includes(brand.id) ? "Remove" : "Save"} ${brand.name} in this browser`} onClick={() => toggleFollow(brand.id)} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-cream-200"><HeartIcon width={16} height={16} fill={following.includes(brand.id) ? "currentColor" : "none"} /></button></li>)}</ul></section>)}
        </div> : <div className="rounded-lg border border-line bg-cream-100 px-5 py-10 text-center"><h3 className="font-serif text-xl">{brands.length === 0 ? "No named brands available yet" : "No brands found"}</h3><p className="mt-2 text-[12px] text-muted">{brands.length === 0 ? "The directory will show brands when sellers add a brand name." : "Try a different search or clear your filters."}</p>{hasFilters && <button type="button" onClick={reset} className="mt-4 cursor-pointer text-[12px] underline">Show all brands</button>}</div>)}
      </section>
      <div className="border-t border-line py-6 text-center text-[11px] text-muted"><Link href="/" className="inline-flex items-center gap-2 hover:text-rose-gold-dark">Explore jewellery <ArrowRightIcon width={13} height={13} /></Link></div>
    </div>
  </main>;
}
