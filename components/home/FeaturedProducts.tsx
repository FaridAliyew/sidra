"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
} from "../Icons";
import { fetchProducts, fetchSubCategories } from "@/lib/api/products";
import { fetchHomeData } from "@/lib/api/home";
import type { BackendProduct, HomeData, HomeProductItem } from "@/lib/api/types";
import { useCartWishlist } from "@/context/CartWishlistContext";

type Product = {
  id: string;
  name: string;
  category: string;
  material: string;
  price: string;
  originalPrice?: string;
  discountBadge?: string;
  numericPrice: number;
  variants: string;
  badge?: "Bestseller" | "New" | "Trending" | "Sale";
  image: string;
};

const TABS = [
  "All",
  "Famous",
  "Discounted",
  "Most Favorite",
  "Flash Products",
  "Recommended",
];

function mapHomeProductToItem(
  hp: HomeProductItem,
  defaultCategory = "Jewellery",
  defaultBadge?: "Bestseller" | "New" | "Trending" | "Sale"
): Product {
  const priceVal = hp.discountedPrice || hp.originalPrice || 0;
  const hasDiscount = Boolean(
    hp.discountedPrice && hp.originalPrice && hp.originalPrice > hp.discountedPrice
  );
  const discountPercent = hasDiscount
    ? Math.round(((hp.originalPrice - hp.discountedPrice) / hp.originalPrice) * 100)
    : 0;

  return {
    id: String(hp.id),
    name: hp.name,
    category: defaultCategory,
    material: hp.description || "18K Gold · Fine Jewellery",
    price: `$${Math.round(priceVal).toLocaleString()}`,
    originalPrice: hasDiscount ? `$${Math.round(hp.originalPrice).toLocaleString()}` : undefined,
    discountBadge: hasDiscount ? `${discountPercent}% OFF` : undefined,
    numericPrice: Math.round(priceVal),
    variants: "1 variant",
    badge: hasDiscount ? "Sale" : defaultBadge || "Bestseller",
    image: hp.imageUrl,
  };
}

export function FeaturedProducts() {
  const [activeTab, setActiveTab] = useState("All");
  const { isInWishlist, toggleWishlist: contextToggleWishlist } = useCartWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  // Fetch real products from backend APIs
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [backendProducts, subCategories, homeRes] = await Promise.all([
          fetchProducts().catch(() => []),
          fetchSubCategories().catch(() => []),
          fetchHomeData().catch(() => null),
        ]);

        if (!isMounted) return;

        if (homeRes) {
          setHomeData(homeRes);
        }

        // Map subCategoryId -> category name (e.g. 1 -> Rings, 2 -> Earrings, 3 -> Necklaces, 4 -> Bracelets)
        const subCatMap: Record<number, string> = {};
        subCategories.forEach((sc) => {
          subCatMap[sc.id] = sc.name;
        });

        let mapped: Product[] = [];

        if (Array.isArray(backendProducts) && backendProducts.length > 0) {
          mapped = backendProducts
            .filter((bp: BackendProduct) => bp.colorAndSizes?.[0]?.imageUrls?.[0])
            .map((bp: BackendProduct, idx: number) => {
              const categoryName = subCatMap[bp.subCategoryId] || "Jewellery";
              const imageUrl = bp.colorAndSizes[0].imageUrls[0];

              const materialParts = [
                bp.specifications?.purity,
                bp.specifications?.material,
                bp.specifications?.stone && bp.specifications.stone !== "None" ? bp.specifications.stone : null,
              ].filter(Boolean);
              const material = materialParts.length ? materialParts.join(" · ") : "18K Gold";

              const priceVal = bp.discountedPrice || bp.originalPrice || 0;
              const hasDiscount = Boolean(
                bp.discountedPrice && bp.originalPrice && bp.originalPrice > bp.discountedPrice
              );
              const discountPercent = hasDiscount
                ? Math.round(((bp.originalPrice - bp.discountedPrice) / bp.originalPrice) * 100)
                : 0;

              const variantCount = Math.max(
                bp.colorAndSizes?.length || 1,
                Object.keys(bp.colorAndSizes?.[0]?.sizeStockMap || {}).length || 1
              );

              return {
                id: String(bp.id),
                name: bp.name,
                category: categoryName,
                material,
                price: `$${Math.round(priceVal).toLocaleString()}`,
                originalPrice: hasDiscount ? `$${Math.round(bp.originalPrice).toLocaleString()}` : undefined,
                discountBadge: hasDiscount ? `${discountPercent}% OFF` : undefined,
                numericPrice: Math.round(priceVal),
                variants: `${variantCount} variant${variantCount > 1 ? "s" : ""}`,
                badge: hasDiscount ? "Sale" : bp.salesCount > 0 ? "Bestseller" : idx === 0 ? "New" : undefined,
                image: imageUrl,
              };
            });
        }

        // If backend catalog products are empty, populate from homeData
        if (mapped.length === 0 && homeRes?.famousProducts) {
          mapped = homeRes.famousProducts.map((hp) =>
            mapHomeProductToItem(hp, "Jewellery", "Bestseller")
          );
        }

        setProducts(mapped);
      } catch (err) {
        console.error("Backend products load error:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter products based on active tab matching backend home keys
  let filtered: Product[] = [];
  if (activeTab === "Famous") {
    filtered = (homeData?.famousProducts || []).map((hp) =>
      mapHomeProductToItem(hp, "Famous", "Bestseller")
    );
  } else if (activeTab === "Discounted") {
    filtered = (homeData?.discountedProducts || []).map((hp) =>
      mapHomeProductToItem(hp, "Discounted", "Sale")
    );
  } else if (activeTab === "Most Favorite") {
    filtered = (homeData?.mostFavoriteProducts || []).map((hp) =>
      mapHomeProductToItem(hp, "Most Favorite", "Trending")
    );
  } else if (activeTab === "Flash Products") {
    filtered = (homeData?.flashProducts || []).map((hp) =>
      mapHomeProductToItem(hp, "Flash Products", "Sale")
    );
  } else if (activeTab === "Recommended") {
    filtered = (homeData?.recommendedProducts || []).map((hp) =>
      mapHomeProductToItem(hp, "Recommended", "New")
    );
  } else {
    // "All" - merge all unique products
    if (products.length > 0) {
      filtered = products;
    } else if (homeData) {
      const allUnique = new Map<string, Product>();
      [
        ...(homeData.famousProducts || []),
        ...(homeData.discountedProducts || []),
        ...(homeData.mostFavoriteProducts || []),
        ...(homeData.flashProducts || []),
        ...(homeData.recommendedProducts || []),
      ].forEach((hp) => {
        const id = String(hp.id);
        if (!allUnique.has(id)) {
          allUnique.set(id, mapHomeProductToItem(hp, "Jewellery"));
        }
      });
      filtered = Array.from(allUnique.values());
    }
  }

  // Fallback to products if specific list is empty
  if (filtered.length === 0 && products.length > 0) {
    filtered = products;
  }

  const handleToggleWishlist = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    contextToggleWishlist({
      id: product.id,
      name: product.name,
      price: product.numericPrice,
      image: product.image,
      category: product.category,
      metal: product.material,
      brand: "SIDRA",
      rating: 5,
      reviewsCount: 124,
      stockStatus: "in_stock",
      stockText: "In Stock",
    });
  };

  const updateScrollState = () => {
    const track = trackRef.current;
    if (!track) return;
    setCanScrollPrev(track.scrollLeft > 4);
    setCanScrollNext(
      track.scrollLeft + track.clientWidth < track.scrollWidth - 4
    );
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: 0 });
    updateScrollState();
  }, [activeTab, products, homeData]);

  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <section aria-labelledby="featured-products-title" className="pb-12 sm:py-5">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Header & Tabs */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
            <h2
              id="featured-products-title"
              className="font-serif text-2xl text-ink sm:text-[32px]"
            >
              Featured Products
            </h2>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-6 overflow-x-auto pb-1 sm:gap-7">
              {TABS.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`relative cursor-pointer pb-1 text-[13px] font-medium transition-colors sm:text-[14px] ${
                      isActive
                        ? "font-semibold text-ink after:absolute after:bottom-0 after:inset-x-0 after:h-[2px] after:bg-ink"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <Link
            href="/category"
            className="group flex cursor-pointer items-center gap-1 self-start text-[12.5px] font-medium text-ink-soft transition-colors hover:text-ink sm:self-auto"
          >
            <span>View All</span>
            <ArrowRightIcon
              width={14}
              height={14}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        {/* Products Carousel */}
        <div className="relative mt-8">
          <div
            ref={trackRef}
            onScroll={updateScrollState}
            className="scrollbar-none grid grid-flow-col auto-cols-[calc((100%-1.5rem)/2.2)] gap-3.5 overflow-x-auto scroll-smooth snap-x snap-mandatory sm:auto-cols-[calc((100%-3rem)/3.3)] md:auto-cols-[calc((100%-4rem)/4)] md:gap-5 lg:auto-cols-[calc((100%-5rem)/5)]"
          >
            {/* Loading State: Clean matching skeleton placeholders */}
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex snap-start flex-col animate-pulse">
                  <div className="aspect-[4/3] w-full rounded-xl bg-[#efe4d9] sm:aspect-[4/3.1] sm:rounded-2xl" />
                  <div className="mt-3.5 space-y-2">
                    <div className="h-4 w-3/4 rounded-sm bg-[#efe4d9]" />
                    <div className="h-3 w-1/2 rounded-sm bg-[#efe4d9]/70" />
                    <div className="h-4 w-1/3 rounded-sm bg-[#efe4d9]" />
                  </div>
                </div>
              ))}

            {/* Real Backend Products */}
            {!isLoading &&
              filtered.map((product) => {
                const isLiked = isInWishlist(product.id);
                return (
                  <div
                    key={product.id}
                    className="group relative flex snap-start flex-col transition-all duration-300"
                  >
                    {/* Product Image Frame */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#efe4d9] sm:aspect-[4/3.1] sm:rounded-2xl">
                      {/* Badge */}
                      {product.badge && (
                        <span
                          className={`absolute top-2.5 left-2.5 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-medium tracking-wide uppercase shadow-2xs sm:top-3 sm:left-3 ${
                            product.badge === "Sale"
                              ? "bg-[#fae8e2] text-[#9c4b37] ring-1 ring-[#9c4b37]/30"
                              : product.badge === "Bestseller"
                                ? "bg-[#faf0e6] text-rose-gold-dark ring-1 ring-rose-gold/30"
                                : product.badge === "New"
                                  ? "bg-cream-200 text-ink-soft"
                                  : "bg-sand-200 text-ink"
                          }`}
                        >
                          {product.badge}
                        </span>
                      )}

                      {/* Product Image Link */}
                      <Link href={`/category/${product.id}`} className="absolute inset-0 block cursor-pointer">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 18vw"
                          className="object-contain p-1.5 sm:p-2 transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>

                      {/* Wishlist Button - Connected to Global CartWishlistContext */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleWishlist(product, e)}
                        aria-label={isLiked ? "Remove from wishlist" : "Add to wishlist"}
                        className="absolute top-2.5 right-2.5 z-20 grid size-8 cursor-pointer place-items-center rounded-full bg-white/85 text-ink shadow-2xs backdrop-blur-xs transition-all hover:bg-white hover:text-[#b74134] active:scale-125"
                      >
                        <HeartIcon
                          width={17}
                          height={17}
                          className={`transition-colors ${isLiked ? "fill-[#b74134] text-[#b74134]" : "text-ink"}`}
                        />
                      </button>
                    </div>

                    {/* Product Info below the image */}
                    <div className="mt-3.5 flex flex-1 flex-col">
                      <Link href={`/category/${product.id}`} className="cursor-pointer">
                        <h3 className="line-clamp-1 text-[13.5px] font-medium text-ink transition-colors group-hover:text-rose-gold-dark sm:text-[14.5px]">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="mt-0.5 text-[12px] text-muted line-clamp-1">
                        {product.material}
                      </p>

                      <div className="mt-2.5 flex items-baseline justify-between">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[15px] font-semibold text-ink sm:text-[16px]">
                            {product.price}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[12px] text-muted line-through">
                              {product.originalPrice}
                            </span>
                          )}
                        </div>
                        {product.discountBadge ? (
                          <span className="rounded bg-[#fae8e2] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#9c4b37]">
                            {product.discountBadge}
                          </span>
                        ) : (
                          <span className="text-[11.5px] text-muted">
                            {product.variants}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Carousel Navigation */}
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            aria-label="Previous products"
            className={`absolute top-[38%] left-0 z-20 grid size-10 -translate-x-1/3 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-line bg-white/95 text-ink shadow-md transition-all duration-300 hover:bg-cream-100 sm:size-11 ${
              canScrollPrev ? "opacity-100" : "opacity-40 cursor-not-allowed"
            }`}
          >
            <ChevronLeftIcon width={18} height={18} />
          </button>

          <button
            type="button"
            onClick={() => scrollByPage(1)}
            aria-label="Next products"
            className={`absolute top-[38%] right-0 z-20 grid size-10 translate-x-1/3 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-line bg-white/95 text-ink shadow-md transition-all duration-300 hover:bg-cream-100 sm:size-11 ${
              canScrollNext ? "opacity-100" : "opacity-40 cursor-not-allowed"
            }`}
          >
            <ChevronRightIcon width={18} height={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
