"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAllBrandsApi,
  fetchBrandBySlugApi,
  fetchBrandExclusiveProductsApi,
  fetchBrandProductsApi,
  fetchFollowedBrandsApi,
  followBrandApi,
  unfollowBrandApi,
} from "@/lib/api/account";
import Image from "next/image";
import Link from "next/link";
import { Bodoni_Moda } from "next/font/google";
import { TopBar } from "../layout/TopBar";
import { Header } from "../layout/Header";
import { Footer } from "../layout/Footer";
import {
  ArrowRightIcon,
  CreditCardIcon,
  DiamondIcon,
  GlobeIcon,
  HeartIcon,
  LeafIcon,
  RefreshArrowsIcon,
  TruckIcon,
} from "../Icons";
import {
  BRAND_DETAILS,
  type BrandDetailProduct,
  type BrandDetail,
} from "./brandDetailsData";
import heroSecImg from "@/app/images/heroSecImg.jpeg";
import about1 from "@/app/images/about1.png";
import craftedImg from "@/app/images/craftedImg.png";
import eclatLumiereImg from "@/app/images/eclatLumiereImg.png";
import signature1 from "@/app/images/signature1.png";
import signature2 from "@/app/images/signature2.png";
import signature3 from "@/app/images/signature3.png";
import { useCartWishlist } from "@/context/CartWishlistContext";
import "./brands.css";

const brandsDisplay = Bodoni_Moda({
  variable: "--font-brands-display",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const FOLLOW_KEY = "sidra.brands.following";
const FOLLOW_EVENT = "sidra-brands-follow-change";

function subscribeToFollowing(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(FOLLOW_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(FOLLOW_EVENT, callback);
  };
}

function readFollowingSnapshot(): string {
  try {
    return window.localStorage.getItem(FOLLOW_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function readFollowingServerSnapshot(): string {
  return "[]";
}

const TABS = ["New", "Jewellery", "Collections", "Best Sellers", "About"] as const;
type Tab = (typeof TABS)[number];

const CATEGORY_FILTERS = [
  "All",
  "Rings",
  "Earrings",
  "Necklaces",
  "Bracelets",
  "Diamonds",
] as const;

// 4 Perks directly beneath the hero tabs
const TRUST_PERKS = [
  {
    icon: (
      <DiamondIcon width={22} height={22} className="shrink-0 text-[#1c1815]" />
    ),
    title: "Verified Brand",
    subtitle: "Authentic & certified",
  },
  {
    icon: (
      <TruckIcon width={22} height={22} className="shrink-0 text-[#1c1815]" />
    ),
    title: "Ships to 80+ Countries",
    subtitle: "Global delivery",
  },
  {
    icon: (
      <RefreshArrowsIcon width={22} height={22} className="shrink-0 text-[#1c1815]" />
    ),
    title: "Easy Returns",
    subtitle: "Hassle-free",
  },
  {
    icon: (
      <svg className="size-5 shrink-0 text-[#1c1815]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
    title: "Authenticity Guaranteed",
    subtitle: "Every piece is verified",
  },
];

// 5 Trust badges above footer
const FOOTER_TRUST = [
  { icon: DiamondIcon, mobileIcon: DiamondIcon, title: "Authenticity Guaranteed", text: "Every piece is verified" },
  { icon: TruckIcon, mobileIcon: LeafIcon, title: "Global Delivery", text: "To 100+ countries" },
  { icon: RefreshArrowsIcon, mobileIcon: RefreshArrowsIcon, title: "Easy Returns", text: "Hassle-free" },
  { icon: CreditCardIcon, mobileIcon: GlobeIcon, title: "Secure Payments", text: "Multiple options" },
  { icon: LeafIcon, mobileIcon: LeafIcon, title: "A More Sustainable Future", text: "For generations to come." },
];

export function BrandDetailPage({ slug }: { slug: string }) {
  const fallbackBrand: BrandDetail = BRAND_DETAILS[slug] || BRAND_DETAILS["maison-eclat"];
  const [brand, setBrand] = useState<BrandDetail>(fallbackBrand);
  const { currentUser, isReady } = useAuth();
  const [backendBrandId, setBackendBrandId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("New");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<string>("Relevance");

  useEffect(() => {
    let cancelled = false;

    async function loadBrand() {
      const detailRes = await fetchBrandBySlugApi(slug);
      if (cancelled) return;

      if (detailRes.ok && detailRes.data) {
        const dto = detailRes.data;
        setBackendBrandId(dto.id);

        const [prodRes] = await Promise.all([
          fetchBrandProductsApi(dto.id),
          fetchBrandExclusiveProductsApi(dto.id),
        ]);

        if (cancelled) return;

        const backendProds: BrandDetailProduct[] | null =
          prodRes.ok && Array.isArray(prodRes.data?.products) && prodRes.data!.products.length > 0
            ? prodRes.data!.products.map((p: any, idx: number) => ({
                id: String(p.id || idx),
                name: p.name || p.productName || "Fine Jewellery",
                category: (p.category || p.subCategoryName || "Rings") as BrandDetailProduct["category"],
                specs: p.material || p.specs || "18K Gold",
                price: Number(p.price ?? p.discountedPrice ?? p.originalPrice ?? 0),
                variants: Number(p.variants ?? 1),
                image: p.imageUrl || p.image || fallbackBrand.products[0]?.image,
                badge: p.badge,
              }))
            : null;

        const initials = (dto.name || fallbackBrand.name)
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || "")
          .join("");

        setBrand({
          ...fallbackBrand,
          name: dto.name || fallbackBrand.name,
          initials: initials || fallbackBrand.initials,
          slug: dto.slug || slug,
          tagline: dto.description || fallbackBrand.tagline,
          aboutText: dto.description || fallbackBrand.aboutText,
          foundedYear: dto.foundedYear ? String(dto.foundedYear) : fallbackBrand.foundedYear,
          designOrigin: dto.country || fallbackBrand.designOrigin,
          products: backendProds || fallbackBrand.products,
        });
      } else {
        const list = await fetchAllBrandsApi();
        if (cancelled) return;
        const match = list.find(
          (b) =>
            b.slug?.toLowerCase() === slug.toLowerCase() ||
            b.name.toLowerCase() === fallbackBrand.name.toLowerCase()
        );
        if (match) setBackendBrandId(match.id);
      }
    }

    loadBrand();
    return () => {
      cancelled = true;
    };
  }, [slug, fallbackBrand]);

  useEffect(() => {
    if (!isReady) return;
    const token =
      currentUser?.accessToken ||
      (typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null);
    if (!token) return;

    fetchFollowedBrandsApi(token).then((res) => {
      if (res.ok && res.data?.brands) {
        const names = res.data.brands.map((b) => b.name).filter(Boolean);
        try {
          window.localStorage.setItem(FOLLOW_KEY, JSON.stringify(names));
          window.dispatchEvent(new Event(FOLLOW_EVENT));
        } catch {}
      }
    });
  }, [isReady, currentUser?.accessToken]);

  const followingRaw = useSyncExternalStore(
    subscribeToFollowing,
    readFollowingSnapshot,
    readFollowingServerSnapshot
  );

  let following: string[] = [];
  try {
    const parsed = JSON.parse(followingRaw);
    if (Array.isArray(parsed)) {
      following = parsed.filter((item): item is string => typeof item === "string");
    }
  } catch {}

  const isFollowing = following.includes(brand.name);

  const toggleFollow = async () => {
    try {
      const next = isFollowing
        ? following.filter((item) => item !== brand.name)
        : [...following, brand.name];
      window.localStorage.setItem(FOLLOW_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(FOLLOW_EVENT));
    } catch {
      // fallback
    }

    const token =
      currentUser?.accessToken ||
      (typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null);
    if (token && backendBrandId) {
      if (isFollowing) {
        await unfollowBrandApi(token, backendBrandId);
      } else {
        await followBrandApi(token, backendBrandId);
      }
    }
  };

  const { isInWishlist, toggleWishlist } = useCartWishlist();

  // Filter products by selected category
  const filteredProducts = brand.products
    .filter((prod) => {
      if (selectedCategory === "All") return true;
      if (selectedCategory === "Diamonds") {
        return (
          prod.category === "Diamonds" ||
          prod.specs.toLowerCase().includes("diamond") ||
          prod.specs.toLowerCase().includes("ct")
        );
      }
      return prod.category === selectedCategory;
    })
    .sort((a, b) => {
      if (sortBy === "Price: Low to High") return a.price - b.price;
      if (sortBy === "Price: High to Low") return b.price - a.price;
      return 0;
    });

  const handleTabClick = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === "Collections") {
      document.getElementById("signature-collections")?.scrollIntoView({ behavior: "smooth" });
    } else if (tab === "About") {
      document.getElementById("about-brand")?.scrollIntoView({ behavior: "smooth" });
    } else {
      document.getElementById("shop-brand")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className={`${brandsDisplay.variable} brands-design flex min-h-screen min-w-0 flex-col bg-[#fdfcf9]`}>
      <TopBar showOnMobile />
      <Header hideMobileTagline />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section aria-label={`${brand.name} Hero`} className="relative isolate overflow-hidden bg-[#ede5dc] border-b border-[#e2d6c8]">
          {/* Background image on right with smooth seamless gradient to cream on left */}
          <div className="absolute inset-y-0 right-0 -z-20 w-full sm:w-[65%] lg:w-[54%]">
            <Image
              src={heroSecImg}
              alt={`${brand.name} jewellery banner`}
              fill
              priority
              sizes="(min-width: 1024px) 54vw, (min-width: 640px) 65vw, 100vw"
              className="object-cover object-right"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#ede5dc] via-[#ede5dc]/90 sm:via-[#ede5dc]/80 to-transparent sm:to-[#ede5dc]/10" />

          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-5 hidden lg:flex items-center gap-1.5 text-[11px] text-muted">
              <Link href="/" className="hover:text-ink transition-colors">Home</Link>
              <span>&gt;</span>
              <Link href="/brands" className="hover:text-ink transition-colors">Brands</Link>
              <span>&gt;</span>
              <span className="text-ink font-medium">{brand.name}</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              {/* Identity: Monogram + text lines + buttons (Centered on mobile/tablet, left-aligned on lg desktop) */}
              <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-4 max-w-xl mx-auto lg:mx-0">
                {/* Monogram Box + 3 text lines */}
                <div className="flex flex-col items-center text-center lg:flex-row lg:items-center lg:text-left gap-4 sm:gap-5">
                  {/* Monogram Box */}
                  <div className="flex size-18 sm:size-20 shrink-0 items-center justify-center rounded-sm border border-[#cfbaa7] bg-white/70 shadow-2xs backdrop-blur-xs">
                    <span className="font-serif text-2xl sm:text-3xl font-normal tracking-wider text-[#1c1815]">
                      {brand.initials}
                    </span>
                  </div>

                  {/* 3 Text Lines */}
                  <div className="space-y-1">
                    {/* Line 1: Title + Black circular verified check badge */}
                    <div className="flex items-center justify-center lg:justify-start gap-2">
                      <h1 className="font-serif text-2xl sm:text-3xl text-[#1c1815] uppercase tracking-wide font-normal">
                        {brand.name}
                      </h1>
                      <span className="inline-flex size-4.5 items-center justify-center rounded-full bg-[#1c1815] text-white" title="Verified Brand">
                        <svg className="size-2.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </span>
                    </div>

                    {/* Line 2: Tagline */}
                    <p className="text-[12px] sm:text-[13px] text-[#4d443d]">
                      {brand.tagline}
                    </p>

                    {/* Line 3: Stats */}
                    <div className="flex items-center justify-center lg:justify-start gap-2 text-[12px] text-muted pt-0.5">
                      <span className="text-[#1c1815]">{brand.followers} followers</span>
                      <span className="text-sand-400">|</span>
                      <span className="inline-flex items-center gap-1 text-[#1c1815]">
                        <span className="text-[#1c1815]">★</span>
                        <span>{brand.rating}</span>
                        <span className="text-muted">· {brand.reviewsCount} reviews</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Buttons starting from a NEW ROW directly aligned with center on mobile, left on desktop */}
                <div className="flex items-center justify-center lg:justify-start gap-3 pt-1 w-full">
                  <button
                    type="button"
                    aria-pressed={isFollowing}
                    onClick={toggleFollow}
                    className="inline-flex h-9 min-w-28 cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#1c1815] bg-white px-4 text-[12px] font-medium text-[#1c1815] hover:bg-[#faf7f3] transition-colors"
                  >
                    <span>{isFollowing ? "Following" : "Follow"}</span>
                    <HeartIcon width={13} height={13} fill={isFollowing ? "currentColor" : "none"} />
                  </button>

                  <a
                    href="#shop-brand"
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-sm bg-[#1c1815] px-5 text-[12px] font-medium text-white hover:bg-ink-soft transition-colors"
                  >
                    <span>Shop New Arrivals</span>
                    <ArrowRightIcon width={12} height={12} />
                  </a>
                </div>
              </div>

              {/* Far Right Text: TIMELESS BEYOND TRENDS (Standard horizontal text stacked in 3 lines with a line below) */}
              <div className="hidden lg:flex flex-col items-end justify-center pr-2">
                <div className="text-right">
                  <p className="text-[11px] font-normal uppercase tracking-[0.22em] text-[#3d3630] leading-tight select-none">
                    TIMELESS<br />BEYOND<br />TRENDS
                  </p>
                  <span className="mt-2 block h-[1px] w-8 bg-[#3d3630]/60 ml-auto" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 NAVIGATION TABS */}
        <section aria-label="Brand navigation" className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur-md">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar py-3">
              {TABS.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleTabClick(tab)}
                    className={`relative whitespace-nowrap text-[13px] font-medium transition-colors cursor-pointer pb-1 ${
                      isActive ? "text-[#1c1815]" : "text-muted hover:text-ink"
                    }`}
                  >
                    {tab}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1c1815]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4 TRUST / PERK BADGES (Horizontal scrollable on mobile/tablet, grid on lg desktop) */}
        <section aria-label="Brand perks" className="border-b border-line bg-white py-4">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar lg:grid lg:grid-cols-4 lg:gap-6 py-1">
              {TRUST_PERKS.map((perk, idx) => (
                <div key={idx} className="flex shrink-0 items-center gap-3">
                  <div className="flex size-7 shrink-0 items-center justify-center">
                    {perk.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-[#1c1815] whitespace-nowrap lg:truncate">{perk.title}</p>
                    <p className="text-[11px] text-muted whitespace-nowrap lg:truncate">{perk.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURE BANNER: Éclat Lumière (Hidden on mobile and tablet, visible on lg desktop) */}
        <section aria-label="Feature collection banner" className="hidden lg:block mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10">
          <div className="relative isolate min-h-[220px] sm:min-h-[240px] overflow-hidden rounded-xs bg-[#e8ded3] border border-[#e2d5c5]">
            <Image
              src={eclatLumiereImg}
              alt={brand.featureBanner.title}
              fill
              className="object-cover object-right sm:object-center"
              sizes="(min-width: 1440px) 1360px, 100vw"
            />
            {/* Soft cream fade on left */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#ebdcd0]/95 via-[#ebdcd0]/80 to-transparent sm:w-[55%]" />

            <div className="relative z-10 flex h-full flex-col justify-center p-6 sm:p-8 lg:p-10 max-w-md">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#1c1815]">
                {brand.featureBanner.title}
              </h2>
              <p className="mt-1 text-[13px] text-[#2c2621] font-medium">
                {brand.featureBanner.tagline}
              </p>
              <p className="mt-1.5 text-[11px] sm:text-[12px] text-[#554b42] leading-relaxed">
                {brand.featureBanner.description}
              </p>
              <div className="mt-4">
                <a
                  href="#signature-collections"
                  className="inline-flex h-9 items-center gap-2 rounded-sm bg-[#1c1815] px-4 text-[12px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  <span>Explore Collection</span>
                  <ArrowRightIcon width={12} height={12} />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* SHOP [BRAND NAME] SECTION (Compact cards, height reduced) */}
        <section id="shop-brand" aria-labelledby="shop-heading" className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10 scroll-mt-14">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-line pb-3">
            <div>
              <h2 id="shop-heading" className="font-serif text-2xl sm:text-3xl text-[#1c1815]">
                Shop {brand.name}
              </h2>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-muted">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                className="h-8 rounded-md border border-line bg-white px-2.5 text-[12px] text-ink focus:border-ink focus:outline-none cursor-pointer"
              >
                <option value="Relevance">Relevance</option>
                <option value="Price: Low to High">Price: Low to High</option>
                <option value="Price: High to Low">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-3">
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-7 rounded-full px-3.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1c1815] text-white"
                      : "border border-line bg-white text-[#524941] hover:border-ink"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* 8 Product Grid (4 columns × 2 rows, reduced card height) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-4 pt-1">
            {filteredProducts.map((prod) => {
              const inWishlist = isInWishlist(prod.id);
              return (
                <article
                  key={prod.id}
                  className="group relative flex flex-col overflow-hidden rounded-xs border border-[#eee7de] bg-[#fbf9f6] transition-shadow hover:shadow-sm"
                >
                  {/* Image Container with compact height */}
                  <div className="relative aspect-[4/3] w-full">
                    <Image
                      src={prod.image}
                      alt={prod.name}
                      fill
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                      className="object-cover"
                    />

                    {/* Badge */}
                    {prod.badge && (
                      <span className={`absolute top-2 left-2 rounded-xs px-2 py-0.5 text-[10px] font-medium tracking-wide ${
                        prod.badge === "Bestseller" ? "bg-[#fbe4be] text-[#6b4715]" : "bg-[#fef3c7] text-[#785b1c]"
                      }`}>
                        {prod.badge}
                      </span>
                    )}

                    {/* Wishlist Heart Button */}
                    <button
                      type="button"
                      aria-label={`${inWishlist ? "Remove from" : "Add to"} wishlist: ${prod.name}`}
                      onClick={(e) => {
                        e.preventDefault();
                        toggleWishlist({
                          id: prod.id,
                          name: prod.name,
                          price: prod.price,
                          image: prod.image,
                          category: prod.category,
                          specs: prod.specs,
                          brand: brand.name,
                        });
                      }}
                      className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-white/80 text-ink shadow-2xs backdrop-blur-xs transition-transform hover:scale-110 cursor-pointer"
                    >
                      <HeartIcon
                        width={13}
                        height={13}
                        fill={inWishlist ? "#b83232" : "none"}
                        className={inWishlist ? "text-[#b83232]" : "text-ink"}
                      />
                    </button>
                  </div>

                  {/* Product Details */}
                  <div className="flex flex-1 flex-col p-3">
                    <h3 className="font-serif text-[14px] text-[#1c1815] font-normal group-hover:text-rose-gold-dark transition-colors line-clamp-1">
                      {prod.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-muted line-clamp-1">{prod.specs}</p>

                    <div className="mt-2 flex items-center justify-between pt-1 border-t border-[#f0eae1]">
                      <span className="text-[13px] font-semibold text-[#1c1815]">
                        ${prod.price.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-muted">
                        {prod.variants} variants
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* CRAFTED WITH INTENTION BANNER */}
        <section aria-label="Crafted with intention" className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10">
          <div className="relative isolate overflow-hidden rounded-xs bg-[#f6ede4] border border-[#e5d8cb] min-h-[160px] sm:min-h-[175px] flex items-center">
            {/* Image extending across left half */}
            <div className="absolute inset-y-0 left-0 w-full sm:w-[50%] lg:w-[60%]">
              <Image
                src={craftedImg}
                alt="Jewellery crafted with intention"
                fill
                sizes="(min-width: 1024px) 45vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover object-left sm:object-center"
              />
            </div>
            {/* Seamless gradient fade into cream */}
            <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-transparent via-[#f6ede4]/60 to-[#f6ede4] sm:from-transparent sm:via-[#f6ede4]/75 sm:to-[#f6ede4]" />

            <div className="relative z-10 flex w-full flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 sm:p-6 lg:p-8">
              {/* Left spacer so text is nicely positioned */}
              <div className="hidden sm:block sm:w-[32%] lg:w-[35%] shrink-0" />

              {/* Center Content */}
              <div className="flex-1 max-w-md">
                <h2 className="font-serif text-2xl sm:text-3xl text-[#1c1815] font-normal leading-tight">
                  Crafted with intention
                </h2>
                <p className="mt-1 text-[12px] sm:text-[13px] text-[#4d443d]">
                  Fine jewellery. A brighter tomorrow.
                </p>
                <div className="mt-3">
                  <a
                    href="#about-brand"
                    className="inline-flex h-9 items-center gap-2 rounded-sm bg-[#1c1815] px-4 text-[12px] font-medium text-white transition-opacity hover:opacity-90"
                  >
                    <span>Discover the Story</span>
                    <ArrowRightIcon width={12} height={12} />
                  </a>
                </div>
              </div>

              {/* Right Decorative Text: PEOPLE CRAFT COMMUNITY A BRIGHTER TOMORROW */}
              <div className="hidden lg:flex items-center justify-end pr-4 sm:pr-8 shrink-0 select-none">
                <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] leading-relaxed text-[#4d443d] font-light text-left">
                  PEOPLE<br />
                  CRAFT<br />
                  COMMUNITY<br />
                  A BRIGHTER<br />
                  TOMORROW
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SIGNATURE COLLECTIONS (Horizontal scrollable on mobile/tablet, grid on lg desktop) */}
        <section id="signature-collections" aria-labelledby="sig-heading" className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10 scroll-mt-14">
          <div className="mb-3">
            <h2 id="sig-heading" className="font-serif text-2xl sm:text-2xl text-[#1c1815]">
              Signature Collections
            </h2>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 sm:pb-3 lg:grid lg:grid-cols-3 lg:overflow-visible">
            {brand.signatureCollections.map((col, idx) => {
              const colImage = idx === 0 ? signature1 : idx === 1 ? signature2 : signature3;
              return (
                <div
                  key={col.id}
                  className="group relative isolate flex flex-col justify-between overflow-hidden rounded-xs border border-[#eee5da] bg-[#f7efe6] min-h-[145px] sm:min-h-[155px] p-5 transition-shadow hover:shadow-sm shrink-0 w-[270px] sm:w-[320px] lg:w-auto"
                >
                  {/* Image seamlessly filling right side of card */}
                  <div className="w-full">
                    <Image
                      src={colImage}
                      alt={col.title}
                      fill
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 40vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  {/* Soft gradient from cream to transparent */}
                  <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#f7efe6] via-[#f7efe6]/90 to-transparent w-[68%]" />

                  {/* Text on top of card */}
                  <div className="relative z-10 max-w-[55%]">
                    <h3 className="font-serif text-lg sm:text-xl text-[#1c1815] group-hover:text-rose-gold-dark transition-colors font-normal">
                      {col.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] sm:text-[12px] text-[#4d443d]">
                      {col.subtitle}
                    </p>
                  </div>

                  <div className="relative z-10 pt-3">
                    <a
                      href="#shop-brand"
                      className="inline-flex items-center gap-1 text-[11px] sm:text-[12px] font-medium text-[#1c1815] hover:text-rose-gold-dark"
                    >
                      <span>Explore</span>
                      <ArrowRightIcon width={11} height={11} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ABOUT [BRAND NAME] SECTION (Centered on mobile/tablet, single horizontal row on lg desktop) */}
        <section id="about-brand" aria-labelledby="about-heading" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 scroll-mt-14">
          <div className="mb-3 text-center lg:text-left">
            <h2 id="about-heading" className="font-serif text-2xl sm:text-2xl text-[#1c1815]">
              About {brand.name}
            </h2>
          </div>

          <div className="flex flex-col items-center text-center lg:flex-row lg:items-center lg:justify-between lg:text-left gap-5 sm:gap-6 py-2">
            {/* Landscape Rectangular Image (about1) */}
            <div className="relative w-full sm:w-64 lg:w-56 h-36 sm:h-40 lg:h-30 shrink-0 overflow-hidden rounded-xs bg-[#222]">
              <Image
                src={about1}
                alt={`${brand.name} atelier`}
                fill
                sizes="(min-width: 1024px) 224px, 100vw"
                className="object-cover object-center contrast-105"
              />
            </div>

            {/* Story Text + Black Button (Centered on mobile/tablet) */}
            <div className="flex-1 max-w-xl flex flex-col items-center lg:items-start">
              <p className="text-[12px] sm:text-[13px] leading-relaxed text-[#4d443d]">
                {brand.aboutText}
              </p>
              <div className="mt-3">
                <a
                  href="#shop-brand"
                  className="inline-flex h-9 items-center gap-2 rounded-sm bg-[#1c1815] px-4 text-[12px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  <span>Read Brand Story</span>
                  <ArrowRightIcon width={12} height={12} />
                </a>
              </div>
            </div>

            {/* 4 Horizontal Stat/Metric Items (Centered on mobile/tablet, aligned on lg desktop) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#eee5da] w-full lg:w-auto justify-items-center lg:justify-items-start">
              {/* Item 1: Calendar */}
              <div className="flex items-center gap-2.5 text-left">
                <svg className="size-5 shrink-0 text-[#1c1815]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <div className="text-[11px] leading-tight">
                  <p className="text-muted">Founded</p>
                  <p className="font-medium text-[#1c1815]">{brand.foundedYear}</p>
                </div>
              </div>

              {/* Item 2: Monument / Eiffel Tower */}
              <div className="flex items-center gap-2.5 text-left">
                <svg className="size-5 shrink-0 text-[#1c1815]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                  <path d="M12 2v20M6 22l6-18 6 18M7.5 17h9M9 12h6" />
                </svg>
                <div className="text-[11px] leading-tight">
                  <p className="text-muted">Paris-inspired</p>
                  <p className="font-medium text-[#1c1815]">design</p>
                </div>
              </div>

              {/* Item 3: Leaf */}
              <div className="flex items-center gap-2.5 text-left">
                <LeafIcon width={19} height={19} className="shrink-0 text-[#1c1815]" />
                <div className="text-[11px] leading-tight">
                  <p className="text-muted">Responsible</p>
                  <p className="font-medium text-[#1c1815]">sourcing</p>
                </div>
              </div>

              {/* Item 4: People / Community */}
              <div className="flex items-center gap-2.5 text-left">
                <svg className="size-5 shrink-0 text-[#1c1815]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <div className="text-[11px] leading-tight">
                  <p className="text-muted">A more</p>
                  <p className="font-medium text-[#1c1815]">inclusive future</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 BOTTOM TRUST BADGES */}
        <section aria-label="Why choose Sidra" className="border-t border-line bg-white mt-4">
          <ul className="mx-auto grid max-w-[1440px] grid-cols-4 gap-2 px-4 py-6 sm:gap-5 sm:px-6 lg:grid-cols-5 lg:px-10">
            {FOOTER_TRUST.map(({ icon: Icon, mobileIcon: MobileIcon, title, text }, index) => (
              <li
                key={title}
                className={`min-w-0 flex-col items-center gap-2 text-center lg:flex-row lg:gap-3 lg:text-left ${
                  index === 4 ? "hidden lg:flex" : "flex"
                }`}
              >
                <MobileIcon width={25} height={25} className="shrink-0 lg:hidden text-[#8b6f4e]" />
                <Icon width={24} height={24} className="hidden shrink-0 lg:block text-[#8b6f4e]" />
                <div>
                  <p className="max-w-[90px] text-[10px] font-medium leading-snug sm:text-[11px] lg:max-w-none text-[#1c1815]">
                    {title}
                  </p>
                  <p className="mt-0.5 hidden text-[10px] text-muted lg:block">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  );
}
