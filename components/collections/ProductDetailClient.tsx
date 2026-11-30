"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RingProduct, RING_PRODUCTS } from "./data";
import { ProductDetailView } from "./ProductDetailView";
import { fetchProductById, mapBackendProductToRingProduct } from "@/lib/api/products";
import { TopBar } from "../layout/TopBar";
import { Header } from "../layout/Header";
import { Footer } from "../layout/Footer";

interface ProductDetailClientProps {
  initialProduct: RingProduct | null;
  productId: string;
}

export function ProductDetailClient({ initialProduct, productId }: ProductDetailClientProps) {
  const [product, setProduct] = useState<RingProduct | null>(initialProduct);
  const [isLoading, setIsLoading] = useState<boolean>(!initialProduct);
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    // If we already have the product from server SSR, do nothing
    if (initialProduct) {
      setProduct(initialProduct);
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function fetchFromClient() {
      setIsLoading(true);
      setHasError(false);

      try {
        // 1. Fetch from backend seller API (client browser is not blocked by Cloudflare)
        const raw = await fetchProductById(productId);
        if (!isMounted) return;

        if (raw) {
          const mapped = mapBackendProductToRingProduct(raw);
          setProduct(mapped);
          setIsLoading(false);
          return;
        }

        // 2. Fallback to local mock data
        const localMock = RING_PRODUCTS.find((p) => p.id === productId);
        if (localMock) {
          setProduct(localMock);
          setIsLoading(false);
          return;
        }

        // 3. Neither found
        setHasError(true);
        setIsLoading(false);
      } catch (err) {
        console.error("Client fetch error:", err);
        if (isMounted) {
          setHasError(true);
          setIsLoading(false);
        }
      }
    }

    fetchFromClient();

    return () => {
      isMounted = false;
    };
  }, [productId, initialProduct]);

  // If product is ready, render the full detail view
  if (product) {
    return <ProductDetailView product={product} />;
  }

  // Loading state (Skeleton)
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex flex-col font-sans">
        <TopBar />
        <Header />

        <main className="flex-1 max-w-[1340px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          {/* Breadcrumb Skeleton */}
          <div className="flex items-center gap-2 mb-6">
            <div className="h-4 w-16 bg-[#F3EDE2] rounded animate-pulse" />
            <span className="text-[#C5A265]">/</span>
            <div className="h-4 w-24 bg-[#F3EDE2] rounded animate-pulse" />
            <span className="text-[#C5A265]">/</span>
            <div className="h-4 w-32 bg-[#F3EDE2] rounded animate-pulse" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* Gallery Skeleton */}
            <div className="lg:col-span-7 space-y-4">
              <div className="aspect-square w-full rounded-2xl bg-[#F3EDE2] animate-pulse" />
              <div className="grid grid-cols-5 gap-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="aspect-square rounded-lg bg-[#F3EDE2] animate-pulse" />
                ))}
              </div>
            </div>

            {/* Info Skeleton */}
            <div className="lg:col-span-5 space-y-5">
              <div className="h-4 w-24 bg-[#F3EDE2] rounded animate-pulse" />
              <div className="h-8 w-3/4 bg-[#F3EDE2] rounded animate-pulse" />
              <div className="h-6 w-32 bg-[#F3EDE2] rounded animate-pulse" />
              <div className="h-16 w-full bg-[#F3EDE2] rounded-xl animate-pulse" />

              <div className="space-y-3 pt-4">
                <div className="h-5 w-28 bg-[#F3EDE2] rounded animate-pulse" />
                <div className="grid grid-cols-4 gap-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-10 bg-[#F3EDE2] rounded-lg animate-pulse" />
                  ))}
                </div>
              </div>

              <div className="h-12 w-full bg-[#C5A265]/30 rounded-xl animate-pulse mt-6" />
            </div>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  // Not found / Error state
  if (hasError) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex flex-col font-sans">
        <TopBar />
        <Header />

        <main className="flex-1 max-w-xl mx-auto w-full px-4 py-20 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-[#F3EDE2] flex items-center justify-center text-[#C5A265] text-2xl mb-4 font-serif">
            !
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#1A1A1A] mb-3">
            Məhsul tapılmadı
          </h1>
          <p className="text-sm text-[#736B5E] mb-8 leading-relaxed max-w-md">
            Axtardığınız zərgərlik nümunəsi mövcud deyil, satışdan çıxarılıb və ya link yanlışdır.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Link
              href="/category"
              className="px-6 py-3 bg-[#1A1A1A] hover:bg-[#C5A265] text-white text-xs tracking-wider uppercase rounded-full transition-colors"
            >
              Kolleksiyaya qayıt
            </Link>
            <Link
              href="/"
              className="px-6 py-3 border border-[#E5DFD5] hover:border-[#1A1A1A] text-[#1A1A1A] text-xs tracking-wider uppercase rounded-full transition-colors"
            >
              Əsas səhifə
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  return null;
}
