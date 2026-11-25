"use client";

import React, { useState, useEffect, useMemo } from "react";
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
} from "@/components/Icons";
import { useCartWishlist, ProductItem } from "@/context/CartWishlistContext";
import { checkPaymentStatusApi } from "@/lib/api/checkout";
import { fetchProducts } from "@/lib/api/products";
import type { BackendProduct } from "@/lib/api/types";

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

  // 3. Match by product name keywords to guarantee exact fidelity with Cart/Delivery design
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

  // 4. Distinct rotating fallbacks so adjacent items NEVER share identical images
  const fallbacks = [ring1, ring4, ring2, ring5, ring3, pearis, ring6, diamondsImg];
  return fallbacks[fallbackIdx % fallbacks.length];
}

/* ------------------------------------------------------------------ */
/* Helper Inline SVGs                                                 */
/* ------------------------------------------------------------------ */
function ExclamationIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <line x1="12" y1="4" x2="12" y2="13" />
      <circle cx="12" cy="20" r="0.4" fill="currentColor" />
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

function HeadphonesIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
    </svg>
  );
}

function CircleXIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

function InfoCircleIcon({ className = "w-3.5 h-3.5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function VisaBadge() {
  return (
    <span className="inline-flex items-center justify-center font-black tracking-widest text-[#1a1f71] text-[13px] italic bg-[#f4f4f7] border border-line/60 rounded px-2 py-0.5 select-none">
      VISA
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Recommendations Data ("You May Also Like")                         */
/* ------------------------------------------------------------------ */
const RECOMMENDED_PRODUCTS: ProductItem[] = [
  {
    id: "rec-fail-1",
    name: "Oval Diamond Ring",
    specs: "18K Gold • Diamond",
    price: 1680,
    image: ring1,
    category: "Rings",
    brand: "Aurora Jewellery",
  },
  {
    id: "rec-fail-2",
    name: "Emerald Earrings",
    specs: "18K Gold • Emerald",
    price: 1420,
    image: ring2,
    category: "Earrings",
    brand: "Maison Gold",
  },
  {
    id: "rec-fail-3",
    name: "Tennis Bracelet",
    specs: "18K Gold • 2.00 ct",
    price: 2300,
    image: ring4,
    category: "Bracelets",
    brand: "Royal Gems",
  },
  {
    id: "rec-fail-4",
    name: "Gold Necklace",
    specs: "18K Gold • Diamond",
    price: 980,
    image: diamondsImg,
    category: "Necklaces",
    brand: "Lumière Atelier",
  },
  {
    id: "rec-fail-5",
    name: "Halo Diamond Ring",
    specs: "18K Gold • Diamond",
    price: 1720,
    image: ring3,
    category: "Rings",
    brand: "Éclat Design",
  },
];

/* ------------------------------------------------------------------ */
/* Defaults matching the screenshot                                   */
/* ------------------------------------------------------------------ */
const DEFAULT_FAILED_ITEMS = [
  {
    id: "fail-item-1",
    name: "Solitaire Diamond Ring",
    specs: "18K Gold • Size 54",
    sellerName: "Aurora Jewellery",
    quantity: 1,
    price: 1250,
    image: ring1,
  },
  {
    id: "fail-item-2",
    name: "Emerald Drop Earrings",
    specs: "18K Gold • Green Emerald",
    sellerName: "Maison Gold",
    quantity: 1,
    price: 980,
    image: pearis,
  },
  {
    id: "fail-item-3",
    name: "Tennis Bracelet",
    specs: "18K Gold • 2.00 ct",
    sellerName: "Royal Gems",
    quantity: 1,
    price: 2300,
    image: ring2,
  },
];

/* ================================================================== */
/* MAIN COMPONENT                                                     */
/* ================================================================== */
export function PaymentFailedPage() {
  const searchParams = useSearchParams();
  const { cart, addToCart, toggleWishlist, isInWishlist } = useCartWishlist();
  const [dynamicRecommended, setDynamicRecommended] = useState<ProductItem[]>(RECOMMENDED_PRODUCTS);
  const [failureDetail, setFailureDetail] = useState<string | null>(null);

  // Check payment status from backend if orderNumber or invoiceUuid is present, and load real products
  useEffect(() => {
    let isMounted = true;
    const orderNumber = searchParams.get("orderNumber") || undefined;
    const invoiceUuid = searchParams.get("invoiceUuid") || undefined;
    const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;

    if (orderNumber || invoiceUuid) {
      checkPaymentStatusApi({ orderNumber, invoiceUuid }, token || undefined)
        .then((res) => {
          if (isMounted && res.success && res.status) {
            const msg = res.status.failureReason || res.status.message;
            if (msg) setFailureDetail(msg);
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
        if (mapped.length > 0) setDynamicRecommended(mapped);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  // Dynamic user data states
  const [address, setAddress] = useState({
    fullName: "Aliyev Huseyn",
    streetAddress: "Nizami Street 123, Apt 45",
    city: "Baku",
    postalCode: "AZ1000",
    countryLabel: "Azerbaijan",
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
          streetAddress: p.streetAddress || "Nizami Street 123, Apt 45",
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

      // Try loading seller summary items if available
      const savedDelivery = localStorage.getItem("sidra_delivery_summary");
      if (savedDelivery) {
        const p = JSON.parse(savedDelivery);
        if (Array.isArray(p.sellers) && p.sellers.length > 0) {
          const loaded: any[] = [];
          p.sellers.forEach((s: any, sIdx: number) => {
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
          }
        }
      } else if (cart && cart.length > 0) {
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
      // fallback to defaults
    }
  }, [cart]);

  // Totals calculation
  const subtotal = useMemo(() => {
    return orderItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
  }, [orderItems]);

  const uniqueSellersCount = useMemo(() => {
    const sellers = new Set(orderItems.map((it) => it.sellerName));
    return sellers.size || 2;
  }, [orderItems]);

  const totalItemCount = useMemo(() => {
    return orderItems.reduce((acc, it) => acc + it.quantity, 0);
  }, [orderItems]);

  const shippingFee = 0; // Free
  const tax = 0;
  const grandTotal = subtotal + shippingFee + tax;

  return (
    <>
      <TopBar />
      <Header />

      <main className="min-h-screen bg-[#faf8f5] pb-16">
        {/* ====================================================== */}
        {/* 4-STEP INDICATOR (Step 3: Payment is Active)           */}
        {/* ====================================================== */}
        <section className="bg-[#faf8f5] pt-8 sm:pt-10 pb-6 border-b border-line/40">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
            <div className="flex items-center justify-center">
              {[
                { step: 1, label: "Cart", href: "/cart", status: "completed" },
                { step: 2, label: "Delivery", href: "/delivery", status: "completed" },
                { step: 3, label: "Payment", href: "/payment", status: "active" },
                { step: 4, label: "Review", href: "/review", status: "upcoming" },
              ].map((item, idx) => (
                <React.Fragment key={item.label}>
                  <div className="flex flex-col items-center">
                    {item.status === "completed" ? (
                      <Link
                        href={item.href}
                        className="size-7 sm:size-8 rounded-full border border-ink bg-white text-ink flex items-center justify-center transition-colors hover:bg-neutral-100"
                        title={item.label}
                      >
                        <CheckIcon width={12} height={12} className="stroke-[2.5]" />
                      </Link>
                    ) : item.status === "active" ? (
                      <div className="size-7 sm:size-8 rounded-full bg-ink text-white flex items-center justify-center text-[12px] sm:text-[13px] font-bold shadow-xs">
                        {item.step}
                      </div>
                    ) : (
                      <div className="size-7 sm:size-8 rounded-full border border-line bg-cream-50 text-muted flex items-center justify-center text-[12px] sm:text-[13px] font-medium">
                        {item.step}
                      </div>
                    )}
                    <span
                      className={`text-[11px] sm:text-[12px] mt-1.5 ${
                        item.status === "active"
                          ? "font-bold text-ink"
                          : item.status === "completed"
                          ? "font-medium text-ink"
                          : "text-muted"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>

                  {idx < 3 && (
                    <div
                      className={`w-8 sm:w-16 lg:w-20 h-[1.5px] mb-5 mx-1.5 sm:mx-2.5 ${
                        idx < 2 ? "bg-ink" : "bg-line/70"
                      }`}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>

        {/* ====================================================== */}
        {/* MAIN CONTAINER                                         */}
        {/* ====================================================== */}
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-8 sm:pt-10">

          {/* ==================================================== */}
          {/* HERO ERROR BANNER                                     */}
          {/* ==================================================== */}
          <section className="rounded-2xl bg-[#fff6f5] border border-[#fbdcd9] p-5 sm:p-7 lg:p-8 shadow-2xs">
            {/* Top Row: Red icon + Title + Subtitle */}
            <div className="flex items-start gap-4">
              <div className="size-11 sm:size-12 rounded-full bg-[#e35d5b] text-white flex items-center justify-center font-bold shrink-0 mt-0.5 shadow-xs">
                <ExclamationIcon className="w-7 h-7 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <h1 className="font-serif text-[24px] sm:text-[30px] lg:text-[34px] font-normal text-ink leading-tight tracking-tight">
                  Payment Couldn&apos;t Be Completed
                </h1>
                <p className="mt-2 text-[13px] sm:text-[14px] text-ink-soft leading-relaxed max-w-2xl">
                  {failureDetail || "We were unable to process your payment. Your card was declined by the bank. Please try again or use a different payment method."}
                </p>
              </div>
            </div>

            {/* Bottom Row inside banner: Declined card badge (left) & 3 info bullets (right) */}
            <div className="mt-6 pt-5 border-t border-[#f7cfca] grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              {/* Left mini-card: Card details & Declined state */}
              <div className="md:col-span-5 rounded-xl bg-white border border-[#f5d0cc] p-3.5 sm:p-4 flex items-center gap-3.5 shadow-2xs">
                <div className="shrink-0">
                  <VisaBadge />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] sm:text-[13.5px] font-semibold text-ink leading-snug">
                    Visa ending in {payment.cardLast4}
                  </p>
                  <p className="text-[12px] font-medium text-[#e35d5b] flex items-center gap-1 mt-0.5">
                    <span>Declined by your bank</span>
                    <InfoCircleIcon className="w-3.5 h-3.5" />
                  </p>
                </div>
              </div>

              {/* Right: 3 reassuring status bullets */}
              <div className="md:col-span-7 space-y-1.5 text-[12px] sm:text-[12.5px] text-ink-soft pl-0 md:pl-4">
                <div className="flex items-center gap-2">
                  <CircleXIcon className="w-4 h-4 text-[#e35d5b] shrink-0" />
                  <span>
                    Your order <strong className="font-semibold text-ink">has not</strong> been placed
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CircleXIcon className="w-4 h-4 text-[#e35d5b] shrink-0" />
                  <span>No amount has been charged</span>
                </div>
                <div className="flex items-center gap-2">
                  <CircleXIcon className="w-4 h-4 text-[#e35d5b] shrink-0" />
                  <span>
                    You can <strong className="font-semibold text-ink">try again</strong> or choose another payment method
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* ==================================================== */}
          {/* 2-COLUMN MAIN CONTENT                                */}
          {/* ==================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-start mt-8 lg:mt-10">

            {/* ================================================== */}
            {/* LEFT COLUMN: Order Summary (lg:col-span-7)         */}
            {/* ================================================== */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-line/80 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                {/* Header */}
                <div className="flex items-baseline justify-between border-b border-line/50 pb-3.5">
                  <div>
                    <h2 className="font-serif text-[19px] sm:text-[20px] font-normal text-ink">
                      Order Summary
                    </h2>
                    <p className="text-[12px] text-muted mt-0.5">
                      {totalItemCount} {totalItemCount === 1 ? "item" : "items"} from {uniqueSellersCount} sellers
                    </p>
                  </div>
                  <Link
                    href="/cart"
                    className="text-[12px] sm:text-[12.5px] font-medium text-ink underline underline-offset-2 hover:text-black cursor-pointer"
                  >
                    View Cart
                  </Link>
                </div>

                {/* Items List */}
                <div className="space-y-4 pt-1">
                  {orderItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3.5">
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        {/* Thumbnail: NO padding */}
                        <div className="relative size-16 sm:size-[90px] rounded-lg bg-[#f7f3ec] border border-line/40 overflow-hidden flex items-center justify-center shrink-0">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="70px"
                            className="object-contain"
                          />
                        </div>

                        {/* Details */}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-[13.5px] font-semibold text-ink leading-snug truncate">
                            {item.name}
                          </h4>
                          <p className="text-[11.5px] text-muted mt-0.5">
                            {item.specs}
                          </p>
                          <p className="text-[11px] text-muted">
                            Seller: {item.sellerName}
                          </p>
                          <p className="text-[11px] text-muted">
                            Qty: {item.quantity}
                          </p>
                        </div>
                      </div>

                      {/* Price */}
                      <span className="font-semibold text-ink text-[14px] shrink-0 self-center">
                        ${(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Totals Breakdown */}
                <div className="border-t border-line/50 pt-4 space-y-2 text-[13px]">
                  <div className="flex justify-between text-ink-soft">
                    <span>Subtotal</span>
                    <span className="font-medium text-ink">${subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>Shipping</span>
                    <span className="font-medium text-ink">Free</span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>Tax (Included)</span>
                    <span className="font-medium text-ink">${tax}</span>
                  </div>
                  <div className="flex justify-between items-baseline border-t border-line/50 pt-3.5 mt-2">
                    <span className="font-semibold text-ink text-[15px]">Total</span>
                    <span className="font-serif text-xl sm:text-[23px] font-bold text-ink">
                      ${grandTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ================================================== */}
            {/* RIGHT COLUMN: Payment & Address (lg:col-span-5)    */}
            {/* ================================================== */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              {/* Payment Method Card */}
              <div className="rounded-2xl border border-line/80 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[14.5px] font-semibold text-ink">Payment Method</h3>
                  <Link
                    href="/payment"
                    className="text-[12.5px] font-medium text-ink underline underline-offset-2 hover:text-black cursor-pointer"
                  >
                    Change
                  </Link>
                </div>
                <div className="flex items-center gap-3">
                  <VisaBadge />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">
                      Visa ending in {payment.cardLast4}
                    </p>
                    <p className="text-[11.5px] text-muted">
                      Expires {payment.expiryDate}
                    </p>
                  </div>
                </div>
              </div>

              {/* Delivery Address Card */}
              <div className="rounded-2xl border border-line/80 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-[14.5px] font-semibold text-ink">Delivery Address</h3>
                  <Link
                    href="/checkout"
                    className="text-[12.5px] font-medium text-ink underline underline-offset-2 hover:text-black cursor-pointer"
                  >
                    Change
                  </Link>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPinIcon width={17} height={17} className="text-ink mt-0.5 shrink-0" />
                  <div className="text-[12.5px] sm:text-[13px] text-ink-soft space-y-0.5 leading-relaxed">
                    <p className="font-semibold text-ink">{address.fullName}</p>
                    <p>{address.streetAddress},</p>
                    <p>{address.city}, {address.postalCode}</p>
                    <p>{address.countryLabel}</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 space-y-3">
                {/* 1. Retry Payment */}
                <Link
                  href="/payment"
                  className="w-full rounded-full py-3.5 px-6 bg-ink text-white font-semibold text-[13.5px] sm:text-[14px] flex items-center justify-center gap-2 hover:bg-neutral-800 transition-colors shadow-sm cursor-pointer"
                >
                  <RetryArrowIcon className="w-4 h-4" />
                  <span>Retry Payment</span>
                </Link>

                {/* 2. Choose Another Payment Method */}
                <Link
                  href="/payment"
                  className="w-full rounded-full py-3.5 px-6 bg-white border border-line text-ink font-semibold text-[13.5px] sm:text-[14px] flex items-center justify-center gap-2 hover:bg-neutral-50 transition-colors shadow-2xs cursor-pointer"
                >
                  <CreditCardIcon className="w-4 h-4 text-ink" />
                  <span>Choose Another Payment Method</span>
                </Link>

                {/* 3. Contact Support */}
                <Link
                  href="/contact"
                  className="w-full flex items-center justify-center gap-2 text-[12.5px] sm:text-[13px] font-medium text-ink-soft hover:text-ink pt-1 transition-colors cursor-pointer"
                >
                  <HeadphonesIcon className="w-4 h-4 text-ink" />
                  <span>Contact Support</span>
                </Link>
              </div>
            </div>

          </div>

          {/* ==================================================== */}
          {/* "YOU MAY ALSO LIKE" SECTION                           */}
          {/* ==================================================== */}
          <div className="mt-14 pt-10 border-t border-line/60">
            <h2 className="font-serif text-2xl sm:text-[28px] font-normal text-ink mb-6">
              You May Also Like
            </h2>

            {/* Desktop: 5-Column Grid */}
            <div className="hidden lg:grid grid-cols-5 gap-4">
              {dynamicRecommended.map((product) => {
                const inWishlist = isInWishlist(product.id);

                return (
                  <div
                    key={product.id}
                    className="group rounded-2xl border border-line/70 bg-white p-3.5 flex flex-col justify-between hover:shadow-xs transition-all"
                  >
                    <div>
                      {/* Image & Wishlist Button (NO PADDING) */}
                      <div className="relative aspect-[4/3] w-full rounded-xl bg-[#f7f3ec] border border-line/40 overflow-hidden flex items-center justify-center">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="20vw"
                          className="object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => toggleWishlist(product)}
                          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-xs transition-colors cursor-pointer ${
                            inWishlist
                              ? "bg-rose-50 text-rose-600"
                              : "bg-white/80 text-ink/70 hover:text-ink hover:bg-white"
                          }`}
                        >
                          <HeartIcon width={15} height={15} className={inWishlist ? "fill-rose-600 text-rose-600" : ""} />
                        </button>
                      </div>

                      {/* Product Info */}
                      <div className="mt-2.5">
                        <h4 className="text-[13px] font-semibold text-ink leading-snug line-clamp-1">
                          {product.name}
                        </h4>
                        <p className="font-semibold text-ink text-[13.5px] mt-1">
                          ${product.price.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile & Tablet: Horizontal Swipeable Carousel */}
            <div className="flex lg:hidden overflow-x-auto pb-4 pt-1 snap-x snap-mandatory gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4 sm:-mx-6 sm:px-6">
              {dynamicRecommended.map((product) => {
                const inWishlist = isInWishlist(product.id);

                return (
                  <div
                    key={`carousel-${product.id}`}
                    className="group rounded-2xl border border-line/70 bg-white p-3.5 flex flex-col justify-between shrink-0 w-[210px] sm:w-[240px] snap-start hover:shadow-xs transition-all"
                  >
                    <div>
                      {/* Image & Wishlist Button (NO PADDING) */}
                      <div className="relative aspect-[4/3] w-full rounded-xl bg-[#f7f3ec] border border-line/40 overflow-hidden flex items-center justify-center">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="240px"
                          className="object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                        <button
                          type="button"
                          onClick={() => toggleWishlist(product)}
                          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-xs transition-colors cursor-pointer ${
                            inWishlist
                              ? "bg-rose-50 text-rose-600"
                              : "bg-white/80 text-ink/70 hover:text-ink hover:bg-white"
                          }`}
                        >
                          <HeartIcon width={15} height={15} className={inWishlist ? "fill-rose-600 text-rose-600" : ""} />
                        </button>
                      </div>

                      {/* Product Info */}
                      <div className="mt-2.5">
                        <h4 className="text-[13px] font-semibold text-ink leading-snug line-clamp-1">
                          {product.name}
                        </h4>
                        <p className="font-semibold text-ink text-[13.5px] mt-1">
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
      </main>

      <Footer />
    </>
  );
}
