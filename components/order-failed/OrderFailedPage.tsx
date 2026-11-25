"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TopBar } from "../layout/TopBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  CheckIcon,
  CreditCardIcon,
  HeartIcon,
  MapPinIcon,
  TruckIcon,
  ShieldCheckIcon,
} from "@/components/Icons";
import { useCartWishlist, ProductItem } from "@/context/CartWishlistContext";
import { checkPaymentStatusApi } from "@/lib/api/checkout";
import { fetchProducts } from "@/lib/api/products";
import type { BackendProduct } from "@/lib/api/types";

import weddingImg from "@/app/images/wedding.png";
import ring1 from "@/app/images/ring1.png";
import ring2 from "@/app/images/ring2.png";
import ring3 from "@/app/images/ring3.png";
import ring4 from "@/app/images/ring4.png";
import ring5 from "@/app/images/ring5.png";
import ring6 from "@/app/images/ring6.png";
import pearis from "@/app/images/pearis.png";
import diamondsImg from "@/app/images/diamonds.png";
import gemstonesImg from "@/app/images/gemstones.png";

/* ------------------------------------------------------------------ */
/* Intelligent Product Image Resolver (matches cart & exact designs)  */
/* ------------------------------------------------------------------ */
function resolveProductImage(item: any, cartList?: any[], fallbackIdx: number = 0) {
  // 1. If item already has a valid image object or string
  if (item?.image) {
    if (typeof item.image === "string" && item.image.trim().length > 0) {
      return item.image;
    }
    if (typeof item.image === "object" && item.image?.src) {
      return item.image;
    }
  }

  // 2. Try matching from current active cart items
  if (Array.isArray(cartList) && cartList.length > 0) {
    const matchedCart = cartList.find(
      (c) =>
        (c.id && item?.id && c.id === item.id) ||
        (c.name && item?.name && c.name.toLowerCase().trim() === item.name.toLowerCase().trim())
    );
    if (matchedCart?.image) {
      return matchedCart.image;
    }
  }

  // 3. Match by product name keywords to guarantee exact fidelity
  const name = (item?.name || "").toLowerCase().trim();
  if (name.includes("ruby") || name.includes("cluster")) return ring1;
  if (name.includes("emerald signet") || name.includes("signet") || name.includes("bold")) return ring4;
  if (name.includes("tennis") || name.includes("bracelet")) return ring2;
  if (name.includes("heart") || name.includes("pendant")) return ring5;
  if (name.includes("solitaire")) return ring1;
  if (name.includes("drop") || name.includes("pearl") || name.includes("earring")) return pearis;
  if (name.includes("clover") || name.includes("malachite")) return ring3;
  if (name.includes("stack") || name.includes("curved") || name.includes("band")) return ring6;
  if (name.includes("necklace")) return gemstonesImg;
  if (name.includes("diamond")) return diamondsImg;

  // 4. Distinct rotating fallbacks so adjacent items never duplicate
  const fallbacks = [ring1, ring4, ring2, ring5, ring3, pearis, ring6, diamondsImg];
  return fallbacks[fallbackIdx % fallbacks.length];
}

/* ------------------------------------------------------------------ */
/* Helper Inline SVGs                                                 */
/* ------------------------------------------------------------------ */
function ExclamationIcon({ className = "w-6 h-6", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <line x1="12" y1="4" x2="12" y2="13" />
      <circle cx="12" cy="19.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

function RetryArrowIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
    </svg>
  );
}

function SyncArrowsIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

function HeadphonesIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
    </svg>
  );
}

function ClockIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* "You May Also Like" Products (matching Screenshot)                 */
/* ------------------------------------------------------------------ */
const YOU_MAY_ALSO_LIKE_ITEMS: ProductItem[] = [
  {
    id: "rec-order-1",
    name: "Oval Diamond Ring",
    specs: "18K Gold • Diamond",
    price: 1680,
    image: ring1,
    category: "Rings",
    brand: "Lumea Jewellery",
  },
  {
    id: "rec-order-2",
    name: "Emerald Earrings",
    specs: "18K Gold • Green Emerald",
    price: 1420,
    image: pearis,
    category: "Earrings",
    brand: "Maison Gold",
  },
  {
    id: "rec-order-3",
    name: "Tennis Bracelet",
    specs: "18K Gold • 2.00 ct",
    price: 2300,
    image: gemstonesImg,
    category: "Bracelets",
    brand: "Royal Gems",
  },
  {
    id: "rec-order-4",
    name: "Gold Necklace Ring",
    specs: "18K Gold • Diamond",
    price: 1720,
    image: ring3,
    category: "Rings",
    brand: "Éclat Design",
  },
];

/* ------------------------------------------------------------------ */
/* Default Order Items matching Screenshot                            */
/* ------------------------------------------------------------------ */
const DEFAULT_FAILED_ITEMS = [
  {
    id: "order-fail-1",
    name: "Solitaire Diamond Ring",
    specs: "18K Gold • Size 54",
    sellerName: "Aurora Jewellery",
    quantity: 1,
    price: 1250,
    image: ring1,
  },
  {
    id: "order-fail-2",
    name: "Emerald Drop Earrings",
    specs: "18K Gold • Green Emerald",
    sellerName: "Maison Gold",
    quantity: 1,
    price: 980,
    image: pearis,
  },
  {
    id: "order-fail-3",
    name: "Tennis Bracelet",
    specs: "18K Gold • 2.00 ct",
    sellerName: "Royal Gems",
    quantity: 1,
    price: 2300,
    image: ring2,
  },
];

export function OrderFailedPage() {
  const searchParams = useSearchParams();
  const { cart, toggleWishlist, isInWishlist } = useCartWishlist();
  const [dynamicYouMayAlsoLike, setDynamicYouMayAlsoLike] = useState<ProductItem[]>(YOU_MAY_ALSO_LIKE_ITEMS);
  const [paymentStatusLabel, setPaymentStatusLabel] = useState<string>("verifying");

  useEffect(() => {
    let isMounted = true;
    const orderNumber = searchParams.get("orderNumber") || undefined;
    const invoiceUuid = searchParams.get("invoiceUuid") || undefined;
    const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;

    if (orderNumber || invoiceUuid) {
      checkPaymentStatusApi({ orderNumber, invoiceUuid }, token || undefined)
        .then((res) => {
          if (isMounted && res.success && res.status?.paymentStatus) {
            setPaymentStatusLabel(res.status.paymentStatus.toLowerCase());
          }
        })
        .catch(() => {});
    }

    fetchProducts()
      .then((backendProducts) => {
        if (!isMounted || !Array.isArray(backendProducts) || backendProducts.length === 0) return;
        const mapped: ProductItem[] = backendProducts
          .filter((bp: BackendProduct) => bp.colorAndSizes?.[0]?.imageUrls?.[0])
          .slice(0, 4)
          .map((bp: BackendProduct) => {
            const img = bp.colorAndSizes[0].imageUrls[0];
            const price = bp.discountedPrice || bp.originalPrice || 250;
            const purity = bp.specifications?.purity || "18K";
            const mat = bp.specifications?.material || "Gold";
            const stone = bp.specifications?.stone && bp.specifications.stone !== "None" ? bp.specifications.stone : "Diamond";
            return {
              id: String(bp.id),
              name: bp.name,
              price: Math.round(price),
              specs: `${purity} ${mat} • ${stone}`,
              image: img,
              category: bp.gender || "Jewellery",
              brand: "SIDRA",
            };
          });
        if (mapped.length > 0) setDynamicYouMayAlsoLike(mapped);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  // Dynamic state loaded from localStorage
  const [address, setAddress] = useState({
    fullName: "Aliyev Huseyn",
    streetAddress: "Nizami Street 123, Apt 45,",
    city: "Baku",
    postalCode: "AZ1000",
    countryLabel: "Azerbaijan",
  });

  const [deliveryMethod, setDeliveryMethod] = useState({
    name: "Standard Shipping",
    duration: "5–7 business days",
    priceText: "Free",
  });

  const [payment, setPayment] = useState({
    cardBrand: "visa",
    cardLast4: "4242",
    expiryDate: "04/27",
  });

  const [orderItems, setOrderItems] = useState(DEFAULT_FAILED_ITEMS);

  // Load dynamically from localStorage if present
  useEffect(() => {
    try {
      const savedAddress = localStorage.getItem("sidra_checkout_address");
      if (savedAddress) {
        const p = JSON.parse(savedAddress);
        setAddress({
          fullName: p.fullName || (p.firstName && p.lastName ? `${p.firstName} ${p.lastName}` : "Aliyev Huseyn"),
          streetAddress: p.streetAddress ? `${p.streetAddress},` : "Nizami Street 123, Apt 45,",
          city: p.city || "Baku",
          postalCode: p.postalCode || "AZ1000",
          countryLabel: p.countryLabel || p.country || "Azerbaijan",
        });
      }

      const savedPayment = localStorage.getItem("sidra_payment_method");
      if (savedPayment) {
        const p = JSON.parse(savedPayment);
        setPayment({
          cardBrand: p.cardBrand || "visa",
          cardLast4: p.cardLast4 || "4242",
          expiryDate: p.expiryDate || "04/27",
        });
      }

      // Try loading delivery summary
      const savedDelivery = localStorage.getItem("sidra_delivery_summary");
      if (savedDelivery) {
        const p = JSON.parse(savedDelivery);
        if (Array.isArray(p.sellers) && p.sellers.length > 0) {
          const loaded: any[] = [];
          p.sellers.forEach((s: any, sIdx: number) => {
            if (s.shippingName && sIdx === 0) {
              setDeliveryMethod({
                name: s.shippingName || "Standard Shipping",
                duration: "3–5 business days",
                priceText: s.deliveryFee === 0 ? "Free" : `$${s.deliveryFee}`,
              });
            }
            (s.items || []).forEach((it: any, iIdx: number) => {
              loaded.push({
                id: it.id || `fail-it-${sIdx}-${iIdx}`,
                name: it.name || "Fine Jewellery Item",
                specs: it.specs || "18K Gold",
                sellerName: s.sellerName || "SIDRA Seller",
                quantity: it.quantity || 1,
                price: it.price || 1200,
                image: resolveProductImage(it, cart, sIdx * 3 + iIdx),
              });
            });
          });
          if (loaded.length > 0) {
            setOrderItems(loaded);
            return;
          }
        }
      }

      // Fallback to active cart
      if (cart && cart.length > 0) {
        setOrderItems(
          cart.map((c, idx) => ({
            id: c.id,
            name: c.name,
            specs: c.specs || "18K Gold",
            sellerName: c.brand || "SIDRA Partner",
            quantity: c.quantity || 1,
            price: c.price,
            image: resolveProductImage(c, cart, idx),
          }))
        );
      }
    } catch {
      // Keep defaults
    }
  }, [cart]);

  // Totals calculations
  const subtotal = useMemo(() => {
    return orderItems.reduce((acc, it) => acc + (it.price || 0) * (it.quantity || 1), 0);
  }, [orderItems]);

  const totalItemCount = useMemo(() => {
    return orderItems.reduce((acc, it) => acc + it.quantity, 0);
  }, [orderItems]);

  const total = subtotal; // matching screenshot $4,530 where shipping is Free and Tax is $0

  // Drag-to-scroll support for carousel
  const carouselRef = useRef<HTMLDivElement>(null);
  const isDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!carouselRef.current) return;
    isDownRef.current = true;
    startXRef.current = e.pageX - carouselRef.current.offsetLeft;
    scrollLeftRef.current = carouselRef.current.scrollLeft;
  };

  const handleMouseLeaveOrUp = () => {
    isDownRef.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDownRef.current || !carouselRef.current) return;
    e.preventDefault();
    const x = e.pageX - carouselRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    carouselRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  return (
    <>
      <TopBar />
      <Header />

      <main className="min-h-screen bg-[#faf8f5] text-ink pb-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8">

          {/* ====================================================== */}
          {/* 4-STEP INDICATOR (1, 2, 3 Tick completed; 4 Black Review) */}
          {/* ====================================================== */}
          <div className="flex items-center justify-center py-4 mb-6">
            <div className="flex items-center gap-3 sm:gap-6">
              {/* Step 1: Cart (Tick completed) */}
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full border border-line bg-white flex items-center justify-center text-[11px] font-semibold text-ink shadow-2xs">
                  <CheckIcon className="w-3.5 h-3.5 text-ink stroke-[2.5]" />
                </span>
                <span className="text-[12.5px] font-medium text-ink-soft hidden sm:inline">Cart</span>
              </div>
              <div className="w-8 sm:w-12 h-px bg-line/80" />

              {/* Step 2: Delivery (Tick completed) */}
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full border border-line bg-white flex items-center justify-center text-[11px] font-semibold text-ink shadow-2xs">
                  <CheckIcon className="w-3.5 h-3.5 text-ink stroke-[2.5]" />
                </span>
                <span className="text-[12.5px] font-medium text-ink-soft hidden sm:inline">Delivery</span>
              </div>
              <div className="w-8 sm:w-12 h-px bg-line/80" />

              {/* Step 3: Payment (Tick completed) */}
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full border border-line bg-white flex items-center justify-center text-[11px] font-semibold text-ink shadow-2xs">
                  <CheckIcon className="w-3.5 h-3.5 text-ink stroke-[2.5]" />
                </span>
                <span className="text-[12.5px] font-medium text-ink-soft hidden sm:inline">Payment</span>
              </div>
              <div className="w-8 sm:w-12 h-px bg-line/80" />

              {/* Step 4: Review (Active Black Circle with '4') */}
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-ink text-white flex items-center justify-center text-[11px] font-bold shadow-xs">
                  4
                </span>
                <span className="text-[12.5px] font-semibold text-ink">Review</span>
              </div>
            </div>
          </div>

          {/* ====================================================== */}
          {/* HERO BANNER SECTION (Image in top-right with reddish fade) */}
          {/* ====================================================== */}
          <section className="rounded-2xl border border-[#ebd2c7] bg-[#fbf1ec] p-6 sm:p-8 lg:p-10 shadow-xs relative overflow-hidden">
            {/* Upper row: Left Text + Right-Top Rings Image */}
            <div className="relative flex flex-col md:flex-row items-start justify-between gap-6 min-h-[150px] sm:min-h-[170px]">
              {/* Left Content */}
              <div className="relative z-10 flex items-start gap-4 sm:gap-5 max-w-2xl">
                {/* Red/Coral Exclamation Badge */}
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#e8665c] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <ExclamationIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>

                <div>
                  <h1 className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-normal text-ink leading-tight tracking-tight">
                    We Couldn’t Place Your Order
                  </h1>
                  <p className="text-ink font-medium text-[14px] sm:text-[15px] mt-1.5 leading-snug">
                    Something interrupted checkout. Your order has not been created.
                  </p>
                  <p className="text-ink-soft text-[12.5px] sm:text-[13px] leading-relaxed mt-2.5 max-w-xl">
                    Your payment may have been authorized and is currently being verified. No duplicate order will be created, and you will not be charged again if the payment is still processing.
                  </p>
                </div>
              </div>

              {/* Right-Top Rings Image: strictly in the top-right empty space */}
              <div className="absolute right-[-24px] sm:right-[-32px] lg:right-[-40px] top-[-24px] sm:top-[-32px] lg:top-[-40px] w-[260px] sm:w-[340px] md:w-[420px] lg:w-[480px] h-[190px] sm:h-[220px] md:h-[250px] pointer-events-none overflow-hidden select-none">
                <Image
                  src={weddingImg}
                  alt="Fine Jewellery Rings"
                  fill
                  priority
                  className="object-cover object-center sm:object-right-top"
                  sizes="(max-width: 768px) 300px, 480px"
                />
                {/* Reddish/blush gradient mask: solid blush on the left, smoothly fading out towards the rings on the right */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#fbf1ec] via-[#fbf1ec]/85 via-25% sm:via-35% to-transparent" />
                {/* Bottom fade so it doesn't bleed into the cards below */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#fbf1ec]" />
              </div>
            </div>

            {/* 3 Guarantees Row (White Cards) */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4 mt-6 sm:mt-8 pt-6 border-t border-[#ebd2c7]/70">
              {/* Guarantee 1: No duplicate order */}
              <div className="rounded-xl bg-white/95 border border-[#eedad0] p-4 sm:p-4.5 flex items-start gap-3.5 shadow-2xs">
                <div className="p-2 rounded-lg bg-[#faf5f1] text-[#9c6a49] shrink-0 mt-0.5">
                  <ShieldCheckIcon width={18} height={18} className="text-[#9c6a49]" />
                </div>
                <div>
                  <h3 className="font-semibold text-ink text-[13px] sm:text-[13.5px] leading-snug">
                    No duplicate order
                  </h3>
                  <p className="text-muted text-[11.5px] sm:text-[12px] mt-0.5 leading-relaxed">
                    Retrying will not create a duplicate order.
                  </p>
                </div>
              </div>

              {/* Guarantee 2: No additional charge */}
              <div className="rounded-xl bg-white/95 border border-[#eedad0] p-4 sm:p-4.5 flex items-start gap-3.5 shadow-2xs">
                <div className="p-2 rounded-lg bg-[#faf5f1] text-[#9c6a49] shrink-0 mt-0.5">
                  <CreditCardIcon width={18} height={18} className="text-[#9c6a49]" />
                </div>
                <div>
                  <h3 className="font-semibold text-ink text-[13px] sm:text-[13.5px] leading-snug">
                    No additional charge
                  </h3>
                  <p className="text-muted text-[11.5px] sm:text-[12px] mt-0.5 leading-relaxed">
                    We will not charge you again if the payment is still being confirmed.
                  </p>
                </div>
              </div>

              {/* Guarantee 3: Automatic reconciliation */}
              <div className="rounded-xl bg-white/95 border border-[#eedad0] p-4 sm:p-4.5 flex items-start gap-3.5 shadow-2xs">
                <div className="p-2 rounded-lg bg-[#faf5f1] text-[#9c6a49] shrink-0 mt-0.5">
                  <SyncArrowsIcon className="w-4.5 h-4.5 text-[#9c6a49]" />
                </div>
                <div>
                  <h3 className="font-semibold text-ink text-[13px] sm:text-[13.5px] leading-snug">
                    Automatic reconciliation
                  </h3>
                  <p className="text-muted text-[11.5px] sm:text-[12px] mt-0.5 leading-relaxed">
                    We will reconcile the payment and order status before creating your order.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ====================================================== */}
          {/* MAIN 2-COLUMN SECTION: Left Summary & Right Actions    */}
          {/* ====================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8 lg:mt-10 items-start">

            {/* ================================================== */}
            {/* LEFT COLUMN: Order Summary & You May Also Like     */}
            {/* ================================================== */}
            <div className="lg:col-span-7 space-y-8">

              {/* Order Summary Card */}
              <div className="rounded-2xl border border-line/80 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                {/* Header */}
                <div className="flex items-baseline justify-between border-b border-line/50 pb-3.5">
                  <div>
                    <h2 className="font-serif text-[19px] sm:text-[20px] font-normal text-ink">
                      Order Summary <span className="text-[13px] font-sans font-normal text-muted">({totalItemCount} items)</span>
                    </h2>
                  </div>
                  <Link
                    href="/cart"
                    className="text-[12px] sm:text-[12.5px] font-medium text-ink underline underline-offset-2 hover:text-black cursor-pointer"
                  >
                    View Cart
                  </Link>
                </div>

                {/* Items List */}
                <div className="divide-y divide-line/40">
                  {orderItems.map((item) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-3.5 sm:gap-4">
                      {/* Product Thumbnail with zero padding (p-0) */}
                      <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-lg bg-[#f7f5f2] border border-line/60 overflow-hidden shrink-0 flex items-center justify-center p-0">
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={72}
                          height={72}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-ink text-[13.5px] sm:text-[14px] leading-snug truncate">
                          {item.name}
                        </h3>
                        <p className="text-[11.5px] sm:text-[12px] text-muted mt-0.5">
                          {item.specs}
                        </p>
                        <p className="text-[11.5px] sm:text-[12px] text-muted">
                          Seller: {item.sellerName}
                        </p>
                      </div>

                      {/* Price & Qty on Right */}
                      <div className="text-right shrink-0">
                        <p className="font-semibold text-ink text-[14px] sm:text-[15px]">
                          ${item.price.toLocaleString()}
                        </p>
                        <p className="text-[11.5px] sm:text-[12px] text-muted mt-0.5">
                          Qty: {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Price Breakdown */}
                <div className="border-t border-line/60 pt-4 space-y-2 text-[13px]">
                  <div className="flex justify-between text-ink-soft">
                    <span>Subtotal</span>
                    <span className="font-medium text-ink">${subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>Shipping</span>
                    <span className="font-medium text-ink">{deliveryMethod.priceText}</span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>Tax (Included)</span>
                    <span className="font-medium text-ink">$0</span>
                  </div>

                  <div className="border-t border-line/60 pt-3 flex justify-between items-baseline">
                    <span className="font-serif text-lg sm:text-xl font-normal text-ink">Total</span>
                    <span className="font-serif text-xl sm:text-2xl font-normal text-ink">
                      ${total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* ================================================== */}
              {/* YOU MAY ALSO LIKE (Placed under Left Column, not full width) */}
              {/* ================================================== */}
              <div>
                <h3 className="font-serif text-[22px] sm:text-2xl font-normal text-ink mb-4">
                  You May Also Like
                </h3>

                {/* Carousel container on mobile/tablet, 4-col grid on desktop */}
                <div
                  ref={carouselRef}
                  onMouseDown={handleMouseDown}
                  onMouseLeave={handleMouseLeaveOrUp}
                  onMouseUp={handleMouseLeaveOrUp}
                  onMouseMove={handleMouseMove}
                  className="flex lg:grid lg:grid-cols-4 gap-3.5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {dynamicYouMayAlsoLike.map((product) => {
                    const inWishlist = isInWishlist(product.id);
                    return (
                      <div
                        key={product.id}
                        className="shrink-0 w-[180px] sm:w-[195px] lg:w-auto snap-start group"
                      >
                        <div className="rounded-xl border border-line/60 bg-white p-3 hover:shadow-xs transition-shadow">
                          {/* Image Thumbnail with NO padding (p-0) */}
                          <div className="relative aspect-square w-full rounded-lg bg-[#f7f5f2] border border-line/40 overflow-hidden flex items-center justify-center p-0">
                            <Link href={`/category/${product.id}`} className="absolute inset-0 block">
                              <Image
                                src={product.image}
                                alt={product.name}
                                fill
                                sizes="(max-width: 768px) 195px, 220px"
                                className="object-contain group-hover:scale-105 transition-transform duration-300"
                              />
                            </Link>
                            {/* Wishlist Button */}
                            <button
                              type="button"
                              onClick={() => toggleWishlist(product)}
                              aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                              className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-xs transition-colors cursor-pointer z-10 ${
                                inWishlist
                                  ? "bg-rose-50 text-rose-600"
                                  : "bg-white/80 text-ink/70 hover:text-ink hover:bg-white"
                              }`}
                            >
                              <HeartIcon width={14} height={14} className={inWishlist ? "fill-rose-600 text-rose-600" : ""} />
                            </button>
                          </div>

                          {/* Info */}
                          <div className="mt-2.5">
                            <Link href={`/category/${product.id}`}>
                              <h4 className="text-[12.5px] sm:text-[13px] font-semibold text-ink leading-snug line-clamp-1 hover:text-[#C5A265] transition-colors">
                                {product.name}
                              </h4>
                            </Link>
                            <p className="font-semibold text-ink text-[13px] sm:text-[13.5px] mt-0.5">
                              ${product.price.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* ================================================== */}
            {/* RIGHT COLUMN: Address, Method, Payment & Actions   */}
            {/* ================================================== */}
            <div className="lg:col-span-5 space-y-4">

              {/* Delivery Address Card */}
              <div className="rounded-2xl border border-line/80 bg-white p-5 sm:p-6 shadow-2xs">
                <div className="flex items-center justify-between pb-3 border-b border-line/50">
                  <h3 className="font-serif text-[17px] font-normal text-ink">
                    Delivery Address
                  </h3>
                  <Link
                    href="/delivery"
                    className="text-[12px] font-medium text-ink underline underline-offset-2 hover:text-black cursor-pointer"
                  >
                    Change
                  </Link>
                </div>
                <div className="mt-3.5 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-[#faf6f1] text-ink shrink-0 mt-0.5">
                    <MapPinIcon width={16} height={16} />
                  </div>
                  <div className="text-[12.5px] sm:text-[13px] leading-relaxed">
                    <p className="font-semibold text-ink">{address.fullName}</p>
                    <p className="text-ink-soft">{address.streetAddress}</p>
                    <p className="text-ink-soft">{address.city}, {address.postalCode}</p>
                    <p className="text-ink-soft">{address.countryLabel}</p>
                  </div>
                </div>
              </div>

              {/* Delivery Method Card */}
              <div className="rounded-2xl border border-line/80 bg-white p-5 sm:p-6 shadow-2xs">
                <div className="flex items-center justify-between pb-3 border-b border-line/50">
                  <h3 className="font-serif text-[17px] font-normal text-ink">
                    Delivery Method
                  </h3>
                  <Link
                    href="/delivery"
                    className="text-[12px] font-medium text-ink underline underline-offset-2 hover:text-black cursor-pointer"
                  >
                    Change
                  </Link>
                </div>
                <div className="mt-3.5 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-[#faf6f1] text-ink shrink-0 mt-0.5">
                    <TruckIcon width={16} height={16} />
                  </div>
                  <div className="text-[12.5px] sm:text-[13px]">
                    <p className="font-semibold text-ink">{deliveryMethod.name}</p>
                    <p className="text-muted text-[12px]">{deliveryMethod.duration}</p>
                    <p className="text-ink-soft font-medium text-[12px] mt-0.5">{deliveryMethod.priceText}</p>
                  </div>
                </div>
              </div>

              {/* Payment Method Card */}
              <div className="rounded-2xl border border-line/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-line/50">
                  <h3 className="font-serif text-[17px] font-normal text-ink">
                    Payment Method
                  </h3>
                  <Link
                    href="/payment"
                    className="text-[12px] font-medium text-ink underline underline-offset-2 hover:text-black cursor-pointer"
                  >
                    Change
                  </Link>
                </div>

                {/* Card details */}
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-[#faf6f1] text-ink shrink-0 mt-0.5">
                    <CreditCardIcon width={16} height={16} />
                  </div>
                  <div className="text-[12.5px] sm:text-[13px]">
                    <p className="font-semibold text-ink capitalize">
                      {payment.cardBrand} ending in {payment.cardLast4}
                    </p>
                    <p className="text-muted text-[12px]">
                      Expires {payment.expiryDate}
                    </p>
                  </div>
                </div>

                {/* Yellow / Amber Payment Status Verification Box */}
                <div className="rounded-xl bg-[#fdf5ea] border border-[#f5dfb8] p-3.5 sm:p-4 flex items-start gap-3">
                  <div className="p-1 rounded-full bg-[#fce8cf] text-[#a55e1b] shrink-0 mt-0.5">
                    <ClockIcon className="w-4 h-4 text-[#a55e1b]" />
                  </div>
                  <div>
                    <h4 className="text-[12.5px] sm:text-[13px] font-bold text-[#8c4b12] leading-tight">
                      Payment status: {paymentStatusLabel}
                    </h4>
                    <p className="text-[11.5px] sm:text-[12px] text-[#7d501d] leading-relaxed mt-1">
                      Your payment has been authorized and is being confirmed. No final charge has been made yet.
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2.5 pt-2">
                  {/* Try Again Button */}
                  <Link
                    href="/review"
                    className="w-full h-11 sm:h-12 bg-ink hover:bg-black text-white rounded-full font-medium text-[13.5px] sm:text-[14px] flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
                  >
                    <RetryArrowIcon className="w-4 h-4" />
                    <span>Try Again</span>
                  </Link>

                  {/* Back to Review Button */}
                  <Link
                    href="/review"
                    className="w-full h-11 sm:h-12 bg-white hover:bg-[#faf7f3] border border-ink/40 text-ink rounded-full font-medium text-[13.5px] sm:text-[14px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>←</span>
                    <span>Back to Review</span>
                  </Link>

                  {/* Contact Support Link */}
                  <div className="pt-2 text-center">
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 text-ink hover:text-black text-[12.5px] sm:text-[13px] font-medium cursor-pointer transition-colors"
                    >
                      <HeadphonesIcon className="w-4 h-4 text-ink" />
                      <span>Contact Support</span>
                    </Link>
                  </div>
                </div>

              </div>

            </div>

          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
