"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TopBar } from "../layout/TopBar";
import { Header } from "../layout/Header";
import { Footer } from "../layout/Footer";
import { ImpactBanner } from "../home/ImpactBanner";
import { GridIcon, ListIcon, SlidersIcon } from "../Icons";

import { HERO_PILLS, RingProduct } from "./data";
import { FilterState, INITIAL_FILTERS, SortOption } from "./types";
import { CollectionsHero } from "./CollectionsHero";
import { CollectionsFilterSidebar } from "./CollectionsFilterSidebar";
import { CollectionsMobileFilterDrawer } from "./CollectionsMobileFilterDrawer";
import { CollectionsProductCard } from "./CollectionsProductCard";
import { CollectionsPromoBanner } from "./CollectionsPromoBanner";
import { CollectionsPagination } from "./CollectionsPagination";
import {
  fetchCategoryAdvertisementsApi,
  fetchFilterOptionsApi,
  fetchProducts,
  fetchSortOptionsApi,
  fetchSubCategories,
  type BackendAdvertisement,
  type BackendFilterOptions,
  type BackendSortOption,
} from "@/lib/api/products";
import type { BackendProduct } from "@/lib/api/types";
import { useCartWishlist } from "@/context/CartWishlistContext";

const ITEMS_PER_PAGE = 8;

export function CollectionsPage() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q") || "";
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>("relevance");
  const [viewMode, setViewMode] = useState<"grid" | "compact">("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const { isInWishlist } = useCartWishlist();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Real backend products state
  const [products, setProducts] = useState<RingProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterOptions, setFilterOptions] = useState<BackendFilterOptions | null>(null);
  const [sortOptions, setSortOptions] = useState<BackendSortOption[]>([]);
  const [heroBanner, setHeroBanner] = useState<BackendAdvertisement | null>(null);
  const [heroPills, setHeroPills] = useState(HERO_PILLS);

  // Fetch real products from backend and map to RingProduct
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [backendProducts, subCategories, fOpts, sOpts, ads] = await Promise.all([
          fetchProducts(),
          fetchSubCategories(),
          fetchFilterOptionsApi(),
          fetchSortOptionsApi(),
          fetchCategoryAdvertisementsApi(),
        ]);

        if (!isMounted) return;

        if (fOpts) setFilterOptions(fOpts);
        if (sOpts?.options?.length) setSortOptions(sOpts.options);
        if (ads.length > 0) setHeroBanner(ads[0]);

        if (subCategories.length > 0) {
          const mergedPills = subCategories.slice(0, 7).map((sc, idx) => {
            const matchedPill = HERO_PILLS.find(
              (p) => p.name.toLowerCase() === sc.name.toLowerCase()
            );
            return {
              name: sc.name,
              category: sc.name,
              image: matchedPill?.image || HERO_PILLS[idx % HERO_PILLS.length].image,
            };
          });
          setHeroPills(mergedPills);
        }

        const subCatMap: Record<number, string> = {};
        subCategories.forEach((sc) => {
          subCatMap[sc.id] = sc.name;
        });

        const mapped: RingProduct[] = backendProducts
          .filter((bp: BackendProduct) => bp.colorAndSizes?.[0]?.imageUrls?.[0])
          .map((bp: BackendProduct, idx: number) => {
            const categoryName = subCatMap[bp.subCategoryId] || "Rings";
            const imageUrl = bp.colorAndSizes[0].imageUrls[0];
            const galleryUrls = bp.colorAndSizes.flatMap((cs) => cs.imageUrls || []);

            const purity = bp.specifications?.purity || "18K";
            const mat = bp.specifications?.material || "Gold";
            const stone = bp.specifications?.stone && bp.specifications.stone !== "None" ? bp.specifications.stone : "Diamond";
            const style = bp.specifications?.style || "Classic";

            const priceVal = bp.discountedPrice || bp.originalPrice || 250;
            const originalPriceVal = bp.originalPrice > priceVal ? bp.originalPrice : undefined;

            // Extract numeric sizes if available
            const sizeKeys = Object.keys(bp.colorAndSizes?.[0]?.sizeStockMap || {});
            const numericSizes = sizeKeys
              .map((s) => parseFloat(s))
              .filter((n) => !isNaN(n));

            const variantCount = Math.max(
              bp.colorAndSizes?.length || 1,
              sizeKeys.length || 1
            );

            return {
              id: String(bp.id),
              name: bp.name,
              category: categoryName,
              material: `${purity} ${mat}`,
              materialDetail: `${purity} ${mat} · ${stone}`,
              gemstone: stone,
              style: style,
              price: Math.round(priceVal),
              originalPrice: originalPriceVal ? Math.round(originalPriceVal) : undefined,
              discount: originalPriceVal ? `${Math.round(((originalPriceVal - priceVal) / originalPriceVal) * 100)}% OFF` : undefined,
              subtitle: bp.description || "Handcrafted fine jewellery",
              rating: bp.rating || 4.9,
              reviewsCount: 124,
              variants: variantCount,
              badge: bp.salesCount > 0 ? "Bestseller" : idx === 0 ? "New" : undefined,
              inStock: bp.totalStock > 0,
              readyToShip: bp.totalStock > 0,
              sizes: numericSizes.length ? numericSizes : [16, 17, 18],
              image: imageUrl,
              gallery: galleryUrls.length ? galleryUrls : [imageUrl],
              description: bp.description,
              gender: bp.gender,
              detailsList: [
                `Certified ${purity} ${mat}`,
                `Genuine ${stone} gemstone`,
                `Handcrafted artisanal setting`,
                `Complimentary insured shipping & 30-day returns`,
              ],
            };
          });

        setProducts(mapped);
      } catch (err) {
        console.error("Error loading products on category page:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Sync URL search params with filters on initial load / navigation
  useEffect(() => {
    const paramCat = searchParams.get("category");
    const paramStyle = searchParams.get("style");
    const paramGender = searchParams.get("gender");
    const paramMinPrice = searchParams.get("minPrice");
    const paramMaxPrice = searchParams.get("maxPrice");
    const paramOccasion = searchParams.get("occasion");
    const paramMaterial = searchParams.get("material");
    const paramGemstone = searchParams.get("gemstone");

    if (
      paramCat ||
      paramStyle ||
      paramGender ||
      paramMinPrice ||
      paramMaxPrice ||
      paramOccasion ||
      paramMaterial ||
      paramGemstone
    ) {
      setFilters((prev) => ({
        ...prev,
        categories: paramCat ? [paramCat] : prev.categories,
        styles: paramStyle ? [paramStyle] : prev.styles,
        gender: paramGender || prev.gender,
        minPrice: paramMinPrice ? Number(paramMinPrice) : prev.minPrice,
        maxPrice: paramMaxPrice ? Number(paramMaxPrice) : prev.maxPrice,
        occasion: paramOccasion || prev.occasion,
        materials: paramMaterial ? [paramMaterial] : prev.materials,
        gemstones: paramGemstone ? [paramGemstone] : prev.gemstones,
      }));
    }
  }, [searchParams]);


  // Toggle hero pill filter
  const handleToggleHeroPill = (pillName: string, category?: string) => {
    setCurrentPage(1);
    if (category) {
      const exists = filters.categories.includes(category);
      handleFilterChange({
        ...filters,
        categories: exists
          ? filters.categories.filter((c) => c !== category)
          : [...filters.categories, category],
      });
    } else if (pillName === "Diamond") {
      const exists = filters.gemstones.includes("Diamond");
      handleFilterChange({
        ...filters,
        gemstones: exists
          ? filters.gemstones.filter((g) => g !== "Diamond")
          : [...filters.gemstones, "Diamond"],
      });
    }
  };

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Search query filter
      if (searchQuery) {
        const queryTerms = searchQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
        const matchesAll = queryTerms.every((term) => {
          const inName = product.name.toLowerCase().includes(term);
          const inCategory = product.category.toLowerCase().includes(term);
          const inMaterial = product.material.toLowerCase().includes(term);
          const inMaterialDetail = (product.materialDetail || "").toLowerCase().includes(term);
          const inGemstone = product.gemstone.toLowerCase().includes(term);
          const inStyle = product.style.toLowerCase().includes(term);
          const inBadge = (product.badge || "").toLowerCase().includes(term);
          return inName || inCategory || inMaterial || inMaterialDetail || inGemstone || inStyle || inBadge;
        });

        if (!matchesAll) {
          const matchesAny = queryTerms.some((term) => {
            const inName = product.name.toLowerCase().includes(term);
            const inCategory = product.category.toLowerCase().includes(term);
            const inMaterial = product.material.toLowerCase().includes(term);
            const inMaterialDetail = (product.materialDetail || "").toLowerCase().includes(term);
            const inGemstone = product.gemstone.toLowerCase().includes(term);
            const inStyle = product.style.toLowerCase().includes(term);
            const inBadge = (product.badge || "").toLowerCase().includes(term);
            return inName || inCategory || inMaterial || inMaterialDetail || inGemstone || inStyle || inBadge;
          });
          if (!matchesAny) return false;
        }
      }
      // Category filter
      if (
        filters.categories.length > 0 &&
        !filters.categories.includes(product.category)
      ) {
        return false;
      }

      // Material filter
      if (filters.materials.length > 0) {
        const matchesMaterial = filters.materials.some((m) => {
          const mLower = m.toLowerCase();
          const pLower = (product.material || "").toLowerCase();
          return pLower.includes(mLower) || mLower.includes(pLower);
        });
        if (!matchesMaterial) return false;
      }

      // Gemstone filter
      if (filters.gemstones.length > 0) {
        const matchesGemstone = filters.gemstones.some((g) => {
          const gLower = g.toLowerCase();
          const pStone = (product.gemstone || "").toLowerCase();
          const pDetail = (product.materialDetail || "").toLowerCase();
          return pStone.includes(gLower) || pDetail.includes(gLower);
        });
        if (!matchesGemstone) return false;
      }

      // Style filter
      if (
        filters.styles.length > 0 &&
        !filters.styles.some((s) => s.toLowerCase() === (product.style || "").toLowerCase())
      ) {
        return false;
      }

      // Gender filter
      if (filters.gender && product.gender) {
        const fg = filters.gender.toUpperCase();
        const pg = product.gender.toUpperCase();
        if (fg !== pg && pg !== "UNISEX") {
          return false;
        }
      }

      // Occasion filter (smart matching)
      if (filters.occasion) {
        const occ = filters.occasion.toLowerCase();
        if (occ.includes("wedding")) {
          const isWeddingRelated =
            product.category.toLowerCase().includes("ring") ||
            (product.style || "").toLowerCase().includes("classic") ||
            (product.style || "").toLowerCase().includes("romantic") ||
            (product.gemstone || "").toLowerCase().includes("diamond");
          if (!isWeddingRelated) return false;
        } else if (occ.includes("anniversary")) {
          const isAnniversaryRelated =
            (product.style || "").toLowerCase().includes("romantic") ||
            (product.style || "").toLowerCase().includes("luxury") ||
            (product.gemstone || "").toLowerCase().includes("diamond") ||
            (product.gemstone || "").toLowerCase().includes("emerald");
          if (!isAnniversaryRelated) return false;
        } else if (occ.includes("graduation")) {
          const isGraduationRelated =
            (product.style || "").toLowerCase().includes("modern") ||
            (product.style || "").toLowerCase().includes("minimal") ||
            product.price <= 350;
          if (!isGraduationRelated) return false;
        } else if (occ.includes("celebration")) {
          const isCelebrationRelated =
            (product.style || "").toLowerCase().includes("luxury") ||
            (product.style || "").toLowerCase().includes("bold") ||
            product.price >= 200;
          if (!isCelebrationRelated) return false;
        } else if (occ.includes("just")) {
          const isJustBecauseRelated =
            (product.style || "").toLowerCase().includes("minimal") ||
            product.price <= 250;
          if (!isJustBecauseRelated) return false;
        }
      }

      // Ring size filter
      if (
        filters.sizes.length > 0 &&
        !product.sizes.some((sz) => filters.sizes.includes(sz))
      ) {
        return false;
      }

      // Price range
      if (
        product.price < filters.minPrice ||
        product.price > filters.maxPrice
      ) {
        return false;
      }

      // Bestseller only quick filter
      if (bestsellerOnly && product.badge !== "Bestseller") {
        return false;
      }

      // Availability
      if (filters.inStockOnly && !product.inStock) {
        return false;
      }
      if (filters.readyToShipOnly && !product.readyToShip) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      if (sort === "newest") {
        if (a.badge === "New") return -1;
        if (b.badge === "New") return 1;
      }
      return 0; // relevance
    });
  }, [products, filters, sort, bestsellerOnly, searchQuery]);

  // Dynamic pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  // Handle filter changes
  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
    setCurrentPage(1); // reset to page 1 on filter change
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setBestsellerOnly(false);
    setCurrentPage(1);
  };

  // Category counts from real products
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Dynamic available categories from backend data
  const availableCategories = useMemo(() => {
    const fromCounts = Object.keys(categoryCounts).filter((k) => k && categoryCounts[k] > 0);
    if (fromCounts.length > 0) return fromCounts;
    return ["Rings", "Earrings", "Necklaces", "Bracelets"];
  }, [categoryCounts]);

  // Total active filter count for mobile badge
  const activeFilterCount =
    filters.categories.length +
    filters.materials.length +
    filters.gemstones.length +
    filters.styles.length +
    filters.sizes.length +
    (filters.minPrice > 0 || filters.maxPrice < 5000 ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0) +
    (filters.readyToShipOnly ? 1 : 0) +
    (bestsellerOnly ? 1 : 0) +
    (filters.gender ? 1 : 0) +
    (filters.occasion ? 1 : 0);

  // Dynamic applied filters chips
  const appliedChips = useMemo(() => {
    const chips: { id: string; label: string; onRemove: () => void }[] = [];

    filters.categories.forEach((cat) => {
      chips.push({
        id: `cat-${cat}`,
        label: cat,
        onRemove: () =>
          handleFilterChange({
            ...filters,
            categories: filters.categories.filter((c) => c !== cat),
          }),
      });
    });

    filters.materials.forEach((mat) => {
      chips.push({
        id: `mat-${mat}`,
        label: mat,
        onRemove: () =>
          handleFilterChange({
            ...filters,
            materials: filters.materials.filter((m) => m !== mat),
          }),
      });
    });

    filters.gemstones.forEach((gem) => {
      chips.push({
        id: `gem-${gem}`,
        label: gem,
        onRemove: () =>
          handleFilterChange({
            ...filters,
            gemstones: filters.gemstones.filter((g) => g !== gem),
          }),
      });
    });

    filters.styles.forEach((st) => {
      chips.push({
        id: `style-${st}`,
        label: st,
        onRemove: () =>
          handleFilterChange({
            ...filters,
            styles: filters.styles.filter((s) => s !== st),
          }),
      });
    });

    filters.sizes.forEach((sz) => {
      chips.push({
        id: `size-${sz}`,
        label: `Size ${sz}`,
        onRemove: () =>
          handleFilterChange({
            ...filters,
            sizes: filters.sizes.filter((s) => s !== sz),
          }),
      });
    });

    if (filters.minPrice > 0 || filters.maxPrice < 5000) {
      const priceLabel =
        filters.minPrice > 0 && filters.maxPrice < 5000
          ? `€${filters.minPrice} – €${filters.maxPrice}`
          : filters.minPrice > 0
          ? `Over €${filters.minPrice}`
          : `Under €${filters.maxPrice}`;
      chips.push({
        id: "price-range",
        label: priceLabel,
        onRemove: () =>
          handleFilterChange({
            ...filters,
            minPrice: 0,
            maxPrice: 5000,
          }),
      });
    }

    if (filters.gender) {
      chips.push({
        id: `gender-${filters.gender}`,
        label:
          filters.gender.toUpperCase() === "FEMALE"
            ? "For Her"
            : filters.gender.toUpperCase() === "MALE"
            ? "For Him"
            : "For Someone Special",
        onRemove: () =>
          handleFilterChange({
            ...filters,
            gender: undefined,
          }),
      });
    }

    if (filters.occasion) {
      chips.push({
        id: `occasion-${filters.occasion}`,
        label: `Occasion: ${filters.occasion.charAt(0).toUpperCase() + filters.occasion.slice(1).replace(/-/g, " ")}`,
        onRemove: () =>
          handleFilterChange({
            ...filters,
            occasion: undefined,
          }),
      });
    }

    if (bestsellerOnly) {
      chips.push({
        id: "bestseller-only",
        label: "Bestsellers",
        onRemove: () => setBestsellerOnly(false),
      });
    }

    if (filters.inStockOnly) {
      chips.push({
        id: "in-stock-only",
        label: "In Stock",
        onRemove: () =>
          handleFilterChange({
            ...filters,
            inStockOnly: false,
          }),
      });
    }

    return chips;
  }, [filters, bestsellerOnly]);

  return (
    <div className="flex min-h-screen flex-col bg-[#fdfcf9]">
      <TopBar showOnMobile />
      <Header />

      <main className="flex-1">
        {/* Collections Hero Banner */}
        <CollectionsHero
          filters={filters}
          onTogglePill={handleToggleHeroPill}
          searchQuery={searchQuery}
          resultCount={filteredProducts.length}
          pills={heroPills}
          banner={heroBanner}
        />

        {/* Main Content Area: Sidebar + Products */}
        <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-12 sm:px-6 sm:pt-6 sm:pb-16 lg:px-10 lg:pt-8 lg:pb-20">
          <div className="flex gap-8 lg:gap-10">
            {/* Desktop Filter Sidebar */}
            <div className="hidden lg:block">
              <CollectionsFilterSidebar
                filters={filters}
                onChange={handleFilterChange}
                onClear={handleClearFilters}
                categoryCounts={categoryCounts}
                totalCount={products.length}
                availableCategories={availableCategories}
                filterOptions={filterOptions}
              />
            </div>

            {/* Products Main Area */}
            <div className="flex-1 min-w-0">
              {/* TOP TOOLBAR */}

              {/* 1. Mobile Toolbar */}
              <div className="mb-3 lg:hidden">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileFilterOpen(true)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink shadow-xs transition-colors hover:border-sand-400"
                    >
                      <SlidersIcon width={14} height={14} />
                      <span>Filters</span>
                      {activeFilterCount > 0 && (
                        <span className="ml-1 grid size-4.5 place-items-center rounded-full bg-ink text-[9.5px] font-semibold text-white">
                          {activeFilterCount}
                        </span>
                      )}
                    </button>

                    <div className="text-[12.5px] font-medium text-ink tabular-nums">
                      {filteredProducts.length} results
                    </div>
                  </div>

                  <div className="flex items-center">
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value as SortOption)}
                      className="cursor-pointer rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px] font-medium text-ink shadow-xs focus:border-sand-400 focus:outline-none"
                    >
                      <option value="relevance">Sort: Relevance</option>
                      {sortOptions.map((o) => (
                        <option key={o.code} value={o.code}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {appliedChips.length > 0 && (
                  <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1.5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {appliedChips.map((chip) => (
                      <span
                        key={chip.id}
                        className="inline-flex shrink-0 snap-start items-center gap-1.5 rounded-lg border border-sand-300 bg-[#faeed6] px-2.5 py-1 text-[12px] font-medium text-ink shadow-2xs"
                      >
                        <span>{chip.label}</span>
                        <button
                          type="button"
                          onClick={chip.onRemove}
                          aria-label={`Remove ${chip.label} filter`}
                          className="ml-0.5 cursor-pointer text-muted transition-colors hover:text-ink font-bold text-[11px]"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Desktop Toolbar */}
              <div className="mb-6 hidden flex-col gap-3 border-b border-line pb-4 lg:flex">
                <div className="flex items-center justify-between">
                  <div className="text-[14px] font-medium text-ink">
                    <span className="font-semibold tabular-nums">
                      {filteredProducts.length}
                    </span>{" "}
                    results
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 text-[13px] text-muted">
                      <span>Sort by:</span>
                      <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value as SortOption)}
                        className="cursor-pointer rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-ink focus:border-sand-400 focus:outline-none"
                      >
                        <option value="relevance">Relevance</option>
                        {sortOptions.map((o) => (
                          <option key={o.code} value={o.code}>{o.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewMode("grid")}
                        aria-label="Grid view (4 columns)"
                        className={`grid size-8 cursor-pointer place-items-center rounded-lg border transition-colors ${
                          viewMode === "grid"
                            ? "border-ink bg-ink text-white"
                            : "border-line bg-white text-muted hover:text-ink"
                        }`}
                      >
                        <GridIcon width={15} height={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("compact")}
                        aria-label="Compact view"
                        className={`grid size-8 cursor-pointer place-items-center rounded-lg border transition-colors ${
                          viewMode === "compact"
                            ? "border-ink bg-ink text-white"
                            : "border-line bg-white text-muted hover:text-ink"
                        }`}
                      >
                        <ListIcon width={15} height={15} />
                      </button>
                    </div>
                  </div>
                </div>

                {appliedChips.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <span className="text-[12px] text-muted">Filters:</span>
                    {appliedChips.map((chip) => (
                      <span
                        key={chip.id}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sand-300 bg-[#faeed6] px-2.5 py-1 text-[12px] font-medium text-ink shadow-2xs"
                      >
                        <span>{chip.label}</span>
                        <button
                          type="button"
                          onClick={chip.onRemove}
                          aria-label={`Remove ${chip.label} filter`}
                          className="ml-0.5 cursor-pointer text-muted transition-colors hover:text-ink font-bold text-[11px]"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Grid / Skeleton Loading */}
              {isLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6 animate-pulse">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="flex flex-col">
                      <div className="aspect-square w-full rounded-xl bg-[#efe4d9]" />
                      <div className="mt-3 space-y-2">
                        <div className="h-4 w-3/4 rounded-sm bg-[#efe4d9]" />
                        <div className="h-3 w-1/2 rounded-sm bg-[#efe4d9]/70" />
                        <div className="h-4 w-1/3 rounded-sm bg-[#efe4d9]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : paginatedProducts.length > 0 ? (
                <div
                  className={`grid gap-3.5 sm:gap-5 lg:gap-6 ${
                    viewMode === "grid"
                      ? "grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
                      : "grid-cols-2 md:grid-cols-2 xl:grid-cols-3"
                  }`}
                >
                  {paginatedProducts.map((product) => (
                    <CollectionsProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={isInWishlist(product.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="my-16 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-cream-100/50 p-12 text-center">
                  <p className="font-serif text-xl text-ink">
                    {searchQuery ? `No results found for “${searchQuery}”` : "No products match your filters"}
                  </p>
                  <p className="mt-1 text-[13px] text-muted">
                    {searchQuery
                      ? "Try checking your spelling or searching for a different keyword like “diamond”, “gold”, or “earrings”."
                      : "Try clearing some filters or expanding your price range."}
                  </p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="mt-5 rounded-full bg-ink px-5 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-ink-soft cursor-pointer"
                  >
                    {searchQuery ? "View All Products" : "Clear All Filters"}
                  </button>
                </div>
              )}

              {/* Middle Promo Banner */}
              <CollectionsPromoBanner />

              {/* Pagination with dynamic product count logic */}
              <CollectionsPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(p) => {
                  setCurrentPage(p);
                  window.scrollTo({ top: 320, behavior: "smooth" });
                }}
              />
            </div>
          </div>
        </div>

        {/* Global Impact Banner */}
        <ImpactBanner />
      </main>

      {/* Mobile Filter Drawer */}
      <CollectionsMobileFilterDrawer
        isOpen={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        filters={filters}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
        categoryCounts={categoryCounts}
        filteredCount={filteredProducts.length}
        availableCategories={availableCategories}
      />

      <Footer />
    </div>
  );
}
