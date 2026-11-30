"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TopBar } from "../layout/TopBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  ArrowRightIcon,
  CheckIcon,
  CreditCardIcon,
  HeartIcon,
  MapPinIcon,
  ShieldCheckIcon,
  StarIcon,
  TruckIcon,
} from "@/components/Icons";
import { useCartWishlist, ProductItem } from "@/context/CartWishlistContext";
import { fetchOrderByIdApi } from "@/lib/api/checkout";
import { fetchProducts } from "@/lib/api/products";
import type { BackendProduct } from "@/lib/api/types";

import orderConfirmedHero from "@/app/images/orderConfirmedHero.png";
import orderPhone from "@/app/images/orderPhone.png";

import ring1 from "@/app/images/ring1.png";
import ring2 from "@/app/images/ring2.png";
import ring3 from "@/app/images/ring3.png";
import ring4 from "@/app/images/ring4.png";
import ring5 from "@/app/images/ring5.png";
import ring6 from "@/app/images/ring6.png";
import pearis from "@/app/images/pearis.png";
import diamondsImg from "@/app/images/diamonds.png";
import gemstonesImg from "@/app/images/gemstones.png";

function resolveProductImage(item: any, cartList?: any[], fallbackIdx: number = 0): any {
  if (item?.image) {
    if (typeof item.image === "string" && item.image.trim().length > 0) return item.image;
    if (typeof item.image === "object" && item.image?.src) return item.image;
  }
  if (Array.isArray(cartList) && cartList.length > 0) {
    const matched = cartList.find(
      (c: any) =>
        (c.id && item?.id && c.id === item.id) ||
        (c.name && item?.name && c.name.toLowerCase().trim() === item.name.toLowerCase().trim())
    );
    if (matched?.image) return matched.image;
  }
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
  const fallbacks = [ring1, ring4, ring2, ring5, ring3, pearis, ring6, diamondsImg];
  return fallbacks[fallbackIdx % fallbacks.length];
}

/* ------------------------------------------------------------------ */
/* Helper Inline SVGs for Timeline and Cards                           */
/* ------------------------------------------------------------------ */
function PackageBoxIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function OutForDeliveryIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <rect x="1" y="3" width="15" height="13" rx="2" />
      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  );
}

function DeliveredCheckIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function ClipboardDocIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <line x1="9" y1="12" x2="15" y2="12" />
      <line x1="9" y1="16" x2="13" y2="16" />
    </svg>
  );
}

function LockSecurityIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function RefreshCircleIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
    </svg>
  );
}

function VerifiedGemIcon({ className = "w-4 h-4", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M6 3h12l4 6-10 12L2 9l4-6Z" />
      <path d="M11 3 8 9l4 12 4-12-1-6" />
    </svg>
  );
}

function MailNewsletterIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function MessageChatIcon({ className = "w-5 h-5", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable "Save Your Order" Banner Component                         */
/* ------------------------------------------------------------------ */
function SaveOrderBanner({ className = "" }: { className?: string }) {
  return (
    <div className={`relative rounded-2xl border border-line/70 bg-[#faf6f0] overflow-hidden shadow-2xs min-h-[220px] sm:min-h-[250px] flex items-center ${className}`}>
      {/* Background artwork: ONLY visible on desktop (hidden on tablet and mobile) */}
      <div className="hidden lg:block absolute inset-0 z-0 pointer-events-none">
        <Image
          src={orderPhone}
          alt="Sidra Mobile App Preview"
          fill
          priority
          sizes="50vw"
          className="object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#faf6f0] via-[#faf6f0]/95 to-transparent w-[58%]" />
      </div>

      {/* Content: on tablet and mobile, button and link are side by side */}
      <div className="relative z-10 p-5 sm:p-7 lg:p-9 max-w-md">
        <h2 className="font-serif text-[20px] sm:text-[23px] lg:text-[26px] font-normal text-ink leading-tight">
          Save your order and <br />
          track everything in one place
        </h2>
        <p className="mt-2 text-[12px] sm:text-[13px] text-ink-soft leading-relaxed">
          Create an account to view your orders, save your favourite items, and get personalised recommendations.
        </p>

        <div className="mt-5 flex items-center gap-4 flex-row flex-wrap">
          <Link
            href="/create-account"
            className="rounded-lg bg-ink text-white px-5 sm:px-6 py-2.5 sm:py-3 text-[12.5px] sm:text-[13px] font-semibold hover:bg-neutral-800 transition-colors shadow-2xs shrink-0"
          >
            Create Account
          </Link>

          <button
            type="button"
            className="text-[12.5px] sm:text-[13px] text-ink underline underline-offset-2 hover:text-black font-medium cursor-pointer shrink-0"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Recommendations Data ("You May Also Like")                         */
/* ------------------------------------------------------------------ */
const RECOMMENDED_PRODUCTS: ProductItem[] = [
  {
    id: "rec-1",
    name: "Marquise Diamond Ring",
    specs: "18K Gold • Diamond",
    price: 1680,
    image: ring1,
    category: "Rings",
    brand: "Maison Éclat",
  },
  {
    id: "rec-2",
    name: "Tennis Bracelet",
    specs: "18K Gold • Diamond",
    price: 2900,
    image: ring4,
    category: "Bracelets",
    brand: "Lumière Studio",
  },
  {
    id: "rec-3",
    name: "Pear Drop Earrings",
    specs: "18K Gold • Diamond",
    price: 1760,
    image: pearis,
    category: "Earrings",
    brand: "Aurora Fine",
  },
  {
    id: "rec-4",
    name: "Heart Pendant",
    specs: "18K Gold • Diamond",
    price: 1320,
    image: diamondsImg,
    category: "Necklaces",
    brand: "Éclat Atelier",
  },
];

/* ------------------------------------------------------------------ */
/* Default Order Confirmed Data (exact match for visual fidelity)     */
/* ------------------------------------------------------------------ */
const DEFAULT_ORDER_DATA = {
  orderId: "SID-284731",
  orderDate: "17 Sep 2026",
  expectedDelivery: "25 – 28 Sep",
  email: "you@email.com",
  address: {
    fullName: "John Doe",
    streetAddress: "Yıldız Mah, Çırağan Cad. No:12 Daire:5",
    city: "Beşiktaş",
    stateProvince: "Istanbul",
    postalCode: "34349",
    countryLabel: "Türkiye",
  },
  deliveryMethod: "Standard Insured Delivery",
  payment: {
    method: "card",
    cardBrand: "mastercard",
    cardLast4: "3456",
  },
  items: [
    {
      id: "ord-item-1",
      brand: "Maison Éclat",
      name: "Solitaire Diamond Ring",
      specs: "18K Gold • Diamond",
      size: "Size: 7",
      quantity: 1,
      price: 1250,
      image: ring1,
    },
    {
      id: "ord-item-2",
      brand: "Maison Éclat",
      name: "Éclat Hoop Earrings",
      specs: "18K Gold",
      size: "Size: One size",
      quantity: 1,
      price: 1240,
      image: ring3,
    },
    {
      id: "ord-item-3",
      brand: "Veluna",
      name: "Clover Necklace",
      specs: "18K Gold • Malachite",
      size: "Length: 42 cm",
      quantity: 1,
      price: 1420,
      image: pearis,
    },
  ],
  subtotal: 3910,
  deliveryFee: 0,
  estimatedTaxes: 312,
  total: 4222,
};

/* ================================================================== */
/* MAIN COMPONENT                                                     */
/* ================================================================== */
export function OrderConfirmedPage() {
  const searchParams = useSearchParams();
  const { addToCart, toggleWishlist, isInWishlist } = useCartWishlist();

  // Dynamic order state
  const [order, setOrder] = useState(DEFAULT_ORDER_DATA);
  const [dynamicRecommended, setDynamicRecommended] = useState<ProductItem[]>(RECOMMENDED_PRODUCTS);

  // Newsletter subscription
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // Feedback rating
  const [starRating, setStarRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Fetch real recommended products
  useEffect(() => {
    let isMounted = true;
    fetchProducts().then((backendProducts) => {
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
      if (mapped.length > 0) {
        setDynamicRecommended(mapped);
      }
    }).catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Load dynamic order from localStorage & backend if available
  useEffect(() => {
    const queryOrderId = searchParams.get("orderId");
    const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;

    if (queryOrderId && token) {
      fetchOrderByIdApi(queryOrderId, token).then((res) => {
        if (res.success && res.order) {
          const bo = res.order;
          setOrder((prev) => ({
            ...prev,
            orderId: bo.orderNumber || `SID-${bo.id || queryOrderId}`,
            orderDate: bo.createdAt
              ? new Date(bo.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
              : prev.orderDate,
            subtotal: typeof bo.subtotal === "number" ? bo.subtotal : prev.subtotal,
            deliveryFee: typeof bo.deliveryFee === "number" ? bo.deliveryFee : prev.deliveryFee,
            total: typeof bo.total === "number" ? bo.total : prev.total,
            items: Array.isArray(bo.items) && bo.items.length > 0
              ? bo.items.map((it: any, idx: number) => ({
                  id: String(it.productId || it.id || idx),
                  brand: it.sellerName || "SIDRA",
                  name: it.productName || it.name || "Fine Jewellery",
                  specs: it.specifications || "18K Gold",
                  size: it.size || "Standard",
                  quantity: it.quantity || 1,
                  price: it.unitPrice || it.price || 0,
                  image: resolveProductImage(it, undefined, idx),
                }))
              : prev.items,
          }));
        }
      }).catch(() => {});
    }

    try {
      // 1. Try to load confirmed order payload
      const confirmedRaw = localStorage.getItem("sidra_confirmed_order");
      if (confirmedRaw) {
        const p = JSON.parse(confirmedRaw);
        setOrder((prev) => ({
          ...prev,
          orderId: p.orderId || prev.orderId,
          orderDate: p.orderDate || prev.orderDate,
          expectedDelivery: p.expectedDelivery || prev.expectedDelivery,
          email: p.email || prev.email,
          address: p.address || prev.address,
          payment: p.payment || prev.payment,
          items: Array.isArray(p.items) && p.items.length > 0 ? p.items : prev.items,
          subtotal: typeof p.subtotal === "number" ? p.subtotal : prev.subtotal,
          deliveryFee: typeof p.deliveryFee === "number" ? p.deliveryFee : prev.deliveryFee,
          estimatedTaxes: typeof p.estimatedTaxes === "number" ? p.estimatedTaxes : prev.estimatedTaxes,
          total: typeof p.total === "number" ? p.total : prev.total,
        }));
        return;
      }

      // 2. Otherwise try loading previous checkout session pieces
      const savedAddress = localStorage.getItem("sidra_checkout_address");
      const savedPayment = localStorage.getItem("sidra_payment_method");
      const savedDelivery = localStorage.getItem("sidra_delivery_summary");

      if (savedAddress || savedPayment || savedDelivery) {
        let addr = DEFAULT_ORDER_DATA.address;
        if (savedAddress) {
          const parsedAddr = JSON.parse(savedAddress);
          addr = {
            fullName: parsedAddr.fullName || (parsedAddr.firstName && parsedAddr.lastName ? `${parsedAddr.firstName} ${parsedAddr.lastName}` : addr.fullName),
            streetAddress: parsedAddr.streetAddress || addr.streetAddress,
            city: parsedAddr.city || addr.city,
            stateProvince: parsedAddr.stateProvince || addr.stateProvince,
            postalCode: parsedAddr.postalCode || addr.postalCode,
            countryLabel: parsedAddr.countryLabel || parsedAddr.country || addr.countryLabel,
          };
        }

        let pay = DEFAULT_ORDER_DATA.payment;
        if (savedPayment) {
          const parsedPay = JSON.parse(savedPayment);
          pay = {
            method: parsedPay.method || "card",
            cardBrand: parsedPay.cardBrand || "mastercard",
            cardLast4: parsedPay.cardLast4 || "3456",
          };
        }

        let items = DEFAULT_ORDER_DATA.items;
        let subtotal = DEFAULT_ORDER_DATA.subtotal;
        let deliveryFee = DEFAULT_ORDER_DATA.deliveryFee;
        let estimatedTaxes = DEFAULT_ORDER_DATA.estimatedTaxes;

        if (savedDelivery) {
          const parsedDel = JSON.parse(savedDelivery);
          if (Array.isArray(parsedDel.sellers) && parsedDel.sellers.length > 0) {
            const flattened: any[] = [];
            let totalSub = 0;
            let totalFee = 0;
            let totalTax = 0;

            parsedDel.sellers.forEach((s: any, sIdx: number) => {
              totalFee += typeof s.deliveryFee === "number" ? s.deliveryFee : 0;
              (s.items || []).forEach((it: any, iIdx: number) => {
                totalSub += (it.price || 0) * (it.quantity || 1);
                flattened.push({
                  id: it.id || `dyn-item-${sIdx}-${iIdx}`,
                  brand: s.sellerName || "SIDRA Seller",
                  name: it.name || "Fine Jewellery Item",
                  specs: it.specs || "18K Gold",
                  size: it.size || "Standard",
                  quantity: it.quantity || 1,
                  price: it.price || 1200,
                  image: resolveProductImage(it, undefined, sIdx * 3 + iIdx),
                });
              });
            });

            if (flattened.length > 0) {
              items = flattened;
              subtotal = totalSub;
              deliveryFee = totalFee;
              estimatedTaxes = Math.round(totalSub * 0.08); // 8% estimated taxes
            }
          }
        }

        setOrder({
          orderId: `SID-${Math.floor(200000 + Math.random() * 800000)}`,
          orderDate: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
          expectedDelivery: "25 – 28 Sep",
          email: "you@email.com",
          address: addr,
          deliveryMethod: "Standard Insured Delivery",
          payment: pay,
          items,
          subtotal,
          deliveryFee,
          estimatedTaxes,
          total: subtotal + deliveryFee + estimatedTaxes,
        });
      }
    } catch {
      // fallback to DEFAULT_ORDER_DATA
    }
  }, []);

  const totalItemCount = useMemo(() => {
    return order.items.reduce((acc, it) => acc + (it.quantity || 1), 0);
  }, [order.items]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newsletterEmail.trim();
    if (!cleanEmail) return;
    setNewsletterSubscribed(true);
    try {
      await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
    } catch {}
  };

  const handleStarClick = (rating: number) => {
    setStarRating(rating);
    setFeedbackSubmitted(true);
  };

  return (
    <>
      <TopBar />
      <Header />

      <main className="min-h-screen bg-[#faf8f5]">
        {/* ====================================================== */}
        {/* HERO SECTION                                            */}
        {/* ====================================================== */}
        <section className="relative w-full bg-[#f6eee3] overflow-hidden border-b border-line/50 min-h-[300px] sm:min-h-[360px] lg:min-h-[440px] flex items-center">
          {/* Background Image: ONLY Desktop (hidden on mobile and tablet) */}
          <div className="hidden lg:block absolute inset-0 z-0">
            <Image
              src={orderConfirmedHero}
              alt="Order Confirmed Hero"
              fill
              priority
              sizes="100vw"
              className="object-cover object-right"
            />
            {/* Soft gradient mask for text readability */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#fbf8f4] via-[#fbf8f4]/90 to-transparent w-[60%]" />
          </div>

          {/* Hero Content */}
          <div className="relative z-10 mx-auto max-w-[1440px] w-full px-4 sm:px-6 lg:px-10 py-8 sm:py-12 lg:py-14">
            <div className="max-w-xl">
              {/* Success Icon on the left, Title on the right across all devices */}
              <div className="flex items-start gap-3.5 sm:gap-4">
                <div className="size-10 sm:size-12 rounded-full bg-[#ead9c3] border border-[#d6bf9f] flex items-center justify-center text-ink shadow-sm shrink-0 mt-0.5 sm:mt-1">
                  <CheckIcon width={18} height={18} className="stroke-[2.5]" />
                </div>
                <h1 className="font-serif text-[26px] sm:text-[34px] lg:text-[42px] font-normal text-ink leading-[1.14] tracking-tight">
                  Thank You, <br />
                  Your Order Is Confirmed
                </h1>
              </div>

              {/* Confirmation email note */}
              <p className="mt-3.5 text-[12.5px] sm:text-[13.5px] text-ink-soft leading-relaxed">
                A confirmation email has been sent to{" "}
                <span className="font-medium text-ink">{order.email}</span>
                <br />
                We&apos;ll keep you updated on your order status.
              </p>

              {/* Order # and Expected Delivery */}
              <div className="mt-3.5 text-[13px] sm:text-[13.5px] text-ink space-y-0.5">
                <p className="font-bold text-ink">
                  Order #{order.orderId}
                </p>
                <p className="text-ink-soft text-[12.5px] sm:text-[13px]">
                  Expected delivery:{" "}
                  <span className="font-medium text-ink">{order.expectedDelivery}</span>
                </p>
              </div>

              {/* Buttons: side by side on tablet & desktop, stacked full width on mobile */}
              <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("order-status-card");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="w-full sm:w-auto rounded-lg bg-ink text-white px-6 py-3 text-[13.5px] font-semibold flex items-center justify-center gap-2 hover:bg-neutral-800 transition-all active:scale-[0.99] shadow-sm cursor-pointer"
                >
                  <span>Track Order</span>
                  <ArrowRightIcon width={14} height={14} />
                </button>

                <Link
                  href="/collections"
                  className="w-full sm:w-auto rounded-lg bg-white/95 hover:bg-white border border-line text-ink px-6 py-3 text-[13.5px] font-semibold text-center transition-all active:scale-[0.99] shadow-2xs"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================== */}
        {/* MAIN 2-COLUMN SECTION                                   */}
        {/* ====================================================== */}
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-start">

            {/* ==================================================== */}
            {/* LEFT COLUMN (lg:col-span-8)                          */}
            {/* ==================================================== */}
            <div className="lg:col-span-8 space-y-6">

              {/* -------------------------------------------------- */}
              {/* 1. ORDER STATUS TIMELINE CARD                      */}
              {/* -------------------------------------------------- */}
              <div
                id="order-status-card"
                className="rounded-2xl border border-line/70 bg-white p-5 sm:p-7 shadow-2xs"
              >
                {/* 5-Step Visual Timeline */}
                <div className="relative">
                  <div className="grid grid-cols-5 items-start text-center relative z-10">

                    {/* Step 1: Order confirmed (ACTIVE) */}
                    <div className="flex flex-col items-center">
                      <div className="size-8 sm:size-9 rounded-full bg-ink text-white flex items-center justify-center shadow-xs">
                        <CheckIcon width={14} height={14} className="stroke-[2.5]" />
                      </div>
                      <span className="text-[11.5px] sm:text-[12.5px] font-bold text-ink mt-2 leading-tight">
                        Order confirmed
                      </span>
                      <span className="text-[10.5px] sm:text-[11px] text-muted mt-0.5">
                        {order.orderDate}
                      </span>
                    </div>

                    {/* Step 2: Preparing */}
                    <div className="flex flex-col items-center">
                      <div className="size-8 sm:size-9 rounded-full bg-white border border-line text-muted flex items-center justify-center">
                        <PackageBoxIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                      </div>
                      <span className="text-[11.5px] sm:text-[12.5px] font-medium text-muted mt-2 leading-tight">
                        Preparing
                      </span>
                    </div>

                    {/* Step 3: Shipped */}
                    <div className="flex flex-col items-center">
                      <div className="size-8 sm:size-9 rounded-full bg-white border border-line text-muted flex items-center justify-center">
                        <TruckIcon width={17} height={17} />
                      </div>
                      <span className="text-[11.5px] sm:text-[12.5px] font-medium text-muted mt-2 leading-tight">
                        Shipped
                      </span>
                    </div>

                    {/* Step 4: Out for delivery */}
                    <div className="flex flex-col items-center">
                      <div className="size-8 sm:size-9 rounded-full bg-white border border-line text-muted flex items-center justify-center">
                        <OutForDeliveryIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                      </div>
                      <span className="text-[11.5px] sm:text-[12.5px] font-medium text-muted mt-2 leading-tight">
                        Out for delivery
                      </span>
                    </div>

                    {/* Step 5: Delivered */}
                    <div className="flex flex-col items-center">
                      <div className="size-8 sm:size-9 rounded-full bg-white border border-line text-muted flex items-center justify-center">
                        <DeliveredCheckIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                      </div>
                      <span className="text-[11.5px] sm:text-[12.5px] font-medium text-muted mt-2 leading-tight">
                        Delivered
                      </span>
                    </div>
                  </div>

                  {/* Horizontal Connector Line behind the steps */}
                  <div className="absolute top-4 sm:top-4.5 left-[10%] right-[10%] h-[1.5px] bg-line/80 z-0" />
                </div>

                {/* Status Message below timeline */}
                <div className="mt-8 pt-5 border-t border-line/40 text-center">
                  <p className="text-[12.5px] sm:text-[13px] text-ink font-medium">
                    Your order has been received and is being prepared.
                  </p>
                  <p className="text-[12px] text-muted mt-0.5">
                    We&apos;ll notify you as soon as it ships.
                  </p>
                </div>
              </div>

              {/* -------------------------------------------------- */}
              {/* 2. 2x2 GRID OF DETAIL CARDS                        */}
              {/* -------------------------------------------------- */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Card 1: Delivery Address */}
                <div className="rounded-2xl border border-line/70 bg-white p-5 shadow-2xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="text-ink mt-0.5 shrink-0">
                        <MapPinIcon width={18} height={18} />
                      </div>
                      <div>
                        <h3 className="text-[14px] font-semibold text-ink">
                          Delivery Address
                        </h3>
                        <div className="mt-2 text-[12.5px] sm:text-[13px] text-ink-soft space-y-0.5 leading-relaxed">
                          <p className="font-medium text-ink">{order.address.fullName}</p>
                          <p>{order.address.streetAddress}</p>
                          <p>
                            {order.address.city}, {order.address.stateProvince} {order.address.postalCode}, {order.address.countryLabel}
                          </p>
                        </div>
                      </div>
                    </div>
                    <Link
                      href="/checkout"
                      className="text-[12px] font-medium text-ink underline underline-offset-2 hover:text-black shrink-0"
                    >
                      Edit
                    </Link>
                  </div>
                </div>

                {/* Card 2: Delivery Method */}
                <div className="rounded-2xl border border-line/70 bg-white p-5 shadow-2xs">
                  <div className="flex items-start gap-3">
                    <div className="text-ink mt-0.5 shrink-0">
                      <TruckIcon width={18} height={18} />
                    </div>
                    <div>
                      <h3 className="text-[14px] font-semibold text-ink">
                        Delivery Method
                      </h3>
                      <div className="mt-2 text-[12.5px] sm:text-[13px] text-ink-soft space-y-0.5 leading-relaxed">
                        <p className="font-medium text-ink">{order.deliveryMethod}</p>
                        <p className="font-semibold text-ink">{order.expectedDelivery}</p>
                        <p className="text-[12px] text-muted pt-0.5">
                          Tracking updates will be shared via email.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 3: Payment Method */}
                <div className="rounded-2xl border border-line/70 bg-white p-5 shadow-2xs">
                  <div className="flex items-start gap-3">
                    <div className="text-ink mt-0.5 shrink-0">
                      <CreditCardIcon width={18} height={18} />
                    </div>
                    <div>
                      <h3 className="text-[14px] font-semibold text-ink">
                        Payment Method
                      </h3>
                      <div className="mt-2.5 flex items-center gap-2">
                        {/* Mastercard Visual Dots */}
                        <div className="flex items-center gap-[3px]">
                          <span className="w-3 h-3 rounded-full bg-[#EB001B]" />
                          <span className="w-3 h-3 rounded-full bg-[#F79E1B] -ml-1.5 opacity-90" />
                        </div>
                        <span className="text-[13px] font-medium text-ink tracking-wider ml-1">
                          •••• {order.payment.cardLast4}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 4: Order Updates */}
                <div className="rounded-2xl border border-line/70 bg-white p-5 shadow-2xs">
                  <div className="flex items-start gap-3">
                    <div className="text-ink mt-0.5 shrink-0">
                      <ClipboardDocIcon className="w-[18px] h-[18px]" />
                    </div>
                    <div>
                      <h3 className="text-[14px] font-semibold text-ink">
                        Order Updates
                      </h3>
                      <div className="mt-2 text-[12.5px] sm:text-[13px] text-ink-soft space-y-0.5 leading-relaxed">
                        <p>We&apos;ll send all updates to</p>
                        <p className="font-medium text-ink underline underline-offset-2">
                          {order.email}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* -------------------------------------------------- */}
              {/* 3. SAVE YOUR ORDER / APP PROMO BANNER (Desktop)     */}
              {/* -------------------------------------------------- */}
              <SaveOrderBanner className="hidden lg:flex" />

            </div>

            {/* ==================================================== */}
            {/* RIGHT COLUMN: Order Summary & Trust Badges (4 cols)  */}
            {/* ==================================================== */}
            <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
              <div className="rounded-2xl border border-line/70 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                {/* Header */}
                <div>
                  <h3 className="font-serif text-[19px] sm:text-[20px] font-normal text-ink">
                    Order Summary
                  </h3>
                  <p className="text-[12px] text-muted mt-0.5">
                    {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
                  </p>
                </div>

                {/* Products List */}
                <div className="space-y-4 pt-1">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3.5">
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        {/* Thumbnail: NO padding */}
                        <div className="relative size-14 sm:size-16 rounded-lg bg-[#f7f3ec] border border-line/40 overflow-hidden flex items-center justify-center shrink-0">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="64px"
                            className="object-contain"
                          />
                        </div>

                        {/* Details */}
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] text-muted truncate">
                            {item.brand}
                          </p>
                          <h4 className="text-[13px] font-semibold text-ink leading-snug truncate">
                            {item.name}
                          </h4>
                          <p className="text-[11px] text-muted mt-0.5">
                            {item.specs}
                          </p>
                          {item.size && (
                            <p className="text-[11px] text-muted">
                              {item.size}
                            </p>
                          )}
                          <p className="text-[11px] text-muted">
                            Qty: {item.quantity || 1}
                          </p>
                        </div>
                      </div>

                      {/* Item Price */}
                      <span className="font-semibold text-ink text-[13.5px] sm:text-[14px] shrink-0 self-center">
                        ${((item.price || 0) * (item.quantity || 1)).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Subtotals breakdown */}
                <div className="border-t border-line/50 pt-4 space-y-2 text-[12.5px] sm:text-[13px]">
                  <div className="flex justify-between text-ink-soft">
                    <span>Subtotal ({totalItemCount} items)</span>
                    <span className="font-medium text-ink">${order.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>Delivery</span>
                    <span className="font-medium text-ink">
                      {order.deliveryFee === 0 ? "FREE" : `$${order.deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>Estimated taxes</span>
                    <span className="font-medium text-ink">${order.estimatedTaxes.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-baseline border-t border-line/50 pt-3 mt-2">
                    <span className="text-[14px] font-semibold text-ink">Total (USD)</span>
                    <span className="font-serif text-xl sm:text-[22px] font-bold text-ink">
                      ${order.total.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* 4 Trust Badges: Desktop (Stacked with descriptions) */}
                <div className="hidden lg:block border-t border-line/50 pt-5 space-y-3.5">
                  {/* Badge 1: Secure Payments */}
                  <div className="flex items-start gap-3">
                    <div className="text-ink mt-0.5 shrink-0">
                      <LockSecurityIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink leading-tight">
                        Secure Payments
                      </p>
                      <p className="text-[11px] text-muted mt-0.5">
                        Your information is encrypted
                      </p>
                    </div>
                  </div>

                  {/* Badge 2: Insured Global Delivery */}
                  <div className="flex items-start gap-3">
                    <div className="text-ink mt-0.5 shrink-0">
                      <TruckIcon width={16} height={16} />
                    </div>
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink leading-tight">
                        Insured Global Delivery
                      </p>
                      <p className="text-[11px] text-muted mt-0.5">
                        To 100+ countries
                      </p>
                    </div>
                  </div>

                  {/* Badge 3: Easy Returns */}
                  <div className="flex items-start gap-3">
                    <div className="text-ink mt-0.5 shrink-0">
                      <RefreshCircleIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink leading-tight">
                        Easy Returns
                      </p>
                      <p className="text-[11px] text-muted mt-0.5">
                        Hassle-free within 30 days
                      </p>
                    </div>
                  </div>

                  {/* Badge 4: Authenticity Guaranteed */}
                  <div className="flex items-start gap-3">
                    <div className="text-ink mt-0.5 shrink-0">
                      <VerifiedGemIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink leading-tight">
                        Authenticity Guaranteed
                      </p>
                      <p className="text-[11px] text-muted mt-0.5">
                        Every piece is verified
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4 Trust Badges: Mobile & Tablet (Horizontal side-by-side, ONLY titles, no descriptions) */}
                <div className="block lg:hidden border-t border-line/50 pt-4">
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <LockSecurityIcon className="w-4 h-4 text-ink shrink-0" />
                      <span className="text-[10px] sm:text-[11.5px] font-semibold text-ink leading-tight">Secure Payments</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <TruckIcon width={16} height={16} className="text-ink shrink-0" />
                      <span className="text-[10px] sm:text-[11.5px] font-semibold text-ink leading-tight">Insured Delivery</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <RefreshCircleIcon className="w-4 h-4 text-ink shrink-0" />
                      <span className="text-[10px] sm:text-[11.5px] font-semibold text-ink leading-tight">Easy Returns</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <VerifiedGemIcon className="w-4 h-4 text-ink shrink-0" />
                      <span className="text-[10px] sm:text-[11.5px] font-semibold text-ink leading-tight">Authenticity Guaranteed</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Mobile & Tablet: "Save your order" banner placed directly ABOVE "You May Also Like" */}
          <SaveOrderBanner className="flex lg:hidden mt-8" />

          {/* ====================================================== */}
          {/* "YOU MAY ALSO LIKE" SECTION                             */}
          {/* ====================================================== */}
          <div className="mt-12 sm:mt-14 pt-8 sm:pt-10 border-t border-line/60">
            <div className="flex items-center justify-between mb-5 sm:mb-6">
              <h2 className="font-serif text-2xl sm:text-[28px] font-normal text-ink">
                You May Also Like
              </h2>
              <Link
                href="/collections"
                className="text-[12.5px] sm:text-[13px] font-medium text-ink hover:text-black flex items-center gap-1 group"
              >
                <span>View all</span>
                <ArrowRightIcon width={13} height={13} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            {/* Desktop: 4-Column Grid */}
            <div className="hidden lg:grid grid-cols-4 gap-5">
              {dynamicRecommended.map((product) => {
                const inWishlist = isInWishlist(product.id);

                return (
                  <div
                    key={product.id}
                    className="group rounded-2xl border border-line/70 bg-white p-3 sm:p-3.5 flex flex-col justify-between hover:shadow-xs transition-all"
                  >
                    <div>
                      {/* Image & Wishlist Button (NO padding on image) */}
                      <div className="relative aspect-[4/3] w-full rounded-xl bg-[#f7f3ec] border border-line/40 overflow-hidden flex items-center justify-center">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="25vw"
                          className="object-cover transition-transform duration-300"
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
                        <p className="text-[11px] text-muted mt-0.5">
                          {product.specs}
                        </p>
                        <p className="font-semibold text-ink text-[13.5px] mt-1">
                          ${product.price.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Add to Bag Button */}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => addToCart(product, 1)}
                        className="w-full rounded-lg border border-line/80 bg-white hover:bg-ink hover:text-white hover:border-ink text-ink text-[12px] font-medium py-1.5 px-3 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PackageBoxIcon className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </button>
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
                    className="group rounded-2xl border border-line/70 bg-white p-3.5 flex flex-col justify-between shrink-0 w-[230px] sm:w-[250px] snap-start hover:shadow-xs transition-all"
                  >
                    <div>
                      {/* Image & Wishlist Button (NO padding on image) */}
                      <div className="relative aspect-[4/3] w-full rounded-xl bg-[#f7f3ec] border border-line/40 overflow-hidden flex items-center justify-center">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="250px"
                          className="object-cover transition-transform duration-300"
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
                        <p className="text-[11px] text-muted mt-0.5">
                          {product.specs}
                        </p>
                        <p className="font-semibold text-ink text-[13.5px] mt-1">
                          ${product.price.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Add to Bag Button */}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => addToCart(product, 1)}
                        className="w-full rounded-lg border border-line/80 bg-white hover:bg-ink hover:text-white hover:border-ink text-ink text-[12px] font-medium py-1.5 px-3 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PackageBoxIcon className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ====================================================== */}
          {/* DUAL BOTTOM CARDS (Newsletter & Shopping Feedback)      */}
          {/* ====================================================== */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Left Card: Newsletter (Horizontal: icon, text, input in one row) */}
            <div className="rounded-2xl border border-line/70 bg-white p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 max-w-sm">
                <div className="text-ink shrink-0 mt-0.5">
                  <MailNewsletterIcon className="w-5 h-5 text-ink" />
                </div>
                <div>
                  <h3 className="text-[14px] sm:text-[14.5px] font-semibold text-ink leading-tight">
                    Get the latest from Sidra
                  </h3>
                  <p className="text-[11.5px] sm:text-[12px] text-muted mt-1 leading-snug">
                    Be the first to know about new arrivals, exclusive offers and that make jewellery live further.
                  </p>
                </div>
              </div>

              {/* Email Form with transparent arrow icon INSIDE the input */}
              <div className="w-full sm:w-60 md:w-56 lg:w-64 shrink-0">
                {newsletterSubscribed ? (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12px] font-medium text-emerald-800 flex items-center gap-1.5">
                    <CheckIcon width={13} height={13} className="stroke-[2.5]" />
                    <span>Thank you for subscribing!</span>
                  </div>
                ) : (
                  <form onSubmit={handleNewsletterSubmit} className="relative w-full">
                    <input
                      type="email"
                      required
                      placeholder="Your email address"
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      className="w-full rounded-lg border border-line bg-white pr-9 pl-3 py-2 text-[12.5px] text-ink placeholder:text-muted focus:outline-hidden focus:border-ink transition-colors"
                    />
                    <button
                      type="submit"
                      aria-label="Subscribe"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink hover:text-black bg-transparent border-0 cursor-pointer transition-colors"
                    >
                      <ArrowRightIcon width={13} height={13} />
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Right Card: Shopping Experience Rating */}
            <div className="rounded-2xl border border-line/70 bg-white p-5 sm:p-6 shadow-2xs flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <div className="text-ink shrink-0 mt-0.5">
                  <MessageChatIcon className="w-5 h-5 text-ink" />
                </div>
                <div>
                  <h3 className="text-[14px] sm:text-[14.5px] font-semibold text-ink leading-tight">
                    How was your shopping experience?
                  </h3>
                  <p className="text-[11.5px] sm:text-[12px] text-muted mt-1 leading-snug">
                    Help us improve with one quick question.
                  </p>
                </div>
              </div>

              {/* 5-Star interactive buttons with YELLOW border */}
              <div className="mt-3.5 flex items-center gap-1 pl-8">
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = (hoverRating || starRating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => handleStarClick(star)}
                      aria-label={`Rate ${star} star`}
                      className="p-1 cursor-pointer transition-transform hover:scale-115"
                    >
                      <StarIcon
                        width={20}
                        height={20}
                        className={`transition-colors ${
                          isFilled
                            ? "fill-amber-400 text-amber-400"
                            : "fill-transparent text-amber-400 hover:fill-amber-100"
                        }`}
                      />
                    </button>
                  );
                })}
                {feedbackSubmitted && (
                  <span className="text-[12px] font-medium text-emerald-700 ml-2 animate-fade-in">
                    Thank you!
                  </span>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
