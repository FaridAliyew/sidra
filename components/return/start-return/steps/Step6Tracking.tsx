"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  ExternalLinkIcon,
  PackageIcon,
} from "@/components/Icons";

import heroSecImg from "@/app/images/heroSecImg.jpeg";
import { PostReturnStatusBar } from "../components/PostReturnStatusBar";
import { ReturnItemDetailsCard } from "../components/ReturnItemDetailsCard";
import { RefundSummaryCard } from "../components/RefundSummaryCard";
import { ManageReturnModal } from "../components/ManageReturnModal";
import { WhatHappensNextCard } from "../components/WhatHappensNextCard";

interface Step6TrackingProps {
  onBackToConfirmation?: () => void;
  orderNumber?: string;
  returnId?: string;
}

export function Step6Tracking({
  onBackToConfirmation,
  orderNumber = "SID-281990",
  returnId = "RET-219804",
}: Step6TrackingProps) {
  const [copied, setCopied] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);

  const trackingNumber = "444578923456";

  const handleCopy = () => {
    navigator.clipboard.writeText(trackingNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const TIMELINE_EVENTS = [
    {
      date: "15 Sep 2026 14:22",
      title: "Received at facility",
      desc: "Your return has been received and is being inspected.",
      active: true,
    },
    {
      date: "13 Sep 2026 09:15",
      title: "In transit",
      desc: "Your package is on the way to our facility.",
      active: false,
    },
    {
      date: "12 Sep 2026 16:20",
      title: "Picked up",
      desc: "Your package has been collected by Aras Kargo.",
      active: false,
    },
    {
      date: "12 Sep 2026 10:05",
      title: "Pickup scheduled",
      desc: "Courier was assigned for pickup.",
      active: false,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* 1. Hero Banner */}
      <section className="relative overflow-hidden bg-[#faf6f1] rounded-sm min-h-[260px] sm:min-h-[300px] md:min-h-[340px] flex w-full">
        <Image
          src={heroSecImg}
          alt="Sidra Fine Jewellery"
          fill
          priority
          className="object-cover object-right md:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#faf6f1] via-[#faf6f1]/85 to-transparent" />

        <div className="relative z-10 flex-1 px-6 pt-6 pb-6 sm:px-8 sm:pt-8 sm:pb-8 lg:px-10 lg:pt-10 lg:pb-10 flex flex-col justify-center max-w-2xl">
          <nav aria-label="Breadcrumb" className="mb-4 sm:mb-5 text-xs text-muted flex flex-wrap items-center gap-1.5">
            <Link href="/" className="hover:text-ink transition-colors">
              Home
            </Link>
            <span>&gt;</span>
            <span className="hover:text-ink transition-colors cursor-pointer">
              My Account
            </span>
            <span>&gt;</span>
            <span className="hover:text-ink transition-colors cursor-pointer">
              Orders
            </span>
            <span>&gt;</span>
            <span className="text-muted hover:text-ink transition-colors cursor-pointer">
              Order #{orderNumber}
            </span>
            <span>&gt;</span>
            {onBackToConfirmation ? (
              <button
                type="button"
                onClick={onBackToConfirmation}
                className="text-muted hover:text-ink transition-colors cursor-pointer"
              >
                Return #{returnId}
              </button>
            ) : (
              <span className="text-muted">Return #{returnId}</span>
            )}
            <span>&gt;</span>
            <span className="text-ink font-medium">Track Return</span>
          </nav>

          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-normal text-ink tracking-tight">
              Track Your Return
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-ink font-medium">
              <span className="bg-white/80 px-2.5 py-1 rounded-sm border border-line/70 shadow-2xs">
                Return ID #{returnId}
              </span>
              <span className="text-muted">Order #{orderNumber}</span>
              <span className="text-muted">• Requested on 12 Sep 2026</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Milestone Status Bar (Ortaq komponent, milestone = 3) */}
      <PostReturnStatusBar currentMilestone={3} />

      {/* 3. Status Alert Card */}
      <div className="rounded-sm border border-line/70 bg-[#faf6f0] p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="size-10 rounded-sm bg-cream-200 border border-line/80 flex items-center justify-center text-ink shrink-0 mt-0.5 sm:mt-0">
            <PackageIcon className="w-5 h-5 text-ink" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-xs sm:text-sm font-semibold text-ink">
              Your return has been received and is being inspected
            </h2>
            <p className="text-[11px] sm:text-xs text-muted leading-relaxed max-w-2xl">
              We&apos;ve received your item at our facility. Our team is inspecting it to ensure
              it meets our return policy. You&apos;ll be notified once the refund is issued.
            </p>
          </div>
        </div>

        <div className="w-full md:w-auto shrink-0 pt-3 md:pt-0 border-t md:border-t-0 md:border-l md:pl-6 border-line/60 text-left md:text-right">
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-muted font-medium block">
            Estimated refund
          </span>
          <span className="text-sm sm:text-base font-bold text-ink whitespace-nowrap">
            18 – 25 Sep 2026
          </span>
        </div>
      </div>

      {/* 4. Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        
        {/* Left Column (7 Cols): Return Details & Financials */}
        <div className="lg:col-span-7 space-y-6">
          {/* Məhsul Detalları (Ortaq) */}
          <ReturnItemDetailsCard showRefundMethod={false} />

          {/* Refund Summary (Ortaq) */}
          <RefundSummaryCard />

          {/* Refund Method Card */}
          <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-3">
            <h3 className="text-base sm:text-lg font-serif font-normal text-ink">
              Refund Method
            </h3>

            <div className="flex items-center gap-2.5 text-xs font-medium text-ink">
              <div className="flex items-center gap-1 px-2 py-0.5 bg-white border border-line/80 rounded-xs">
                <span className="inline-block size-3 rounded-full bg-red-500/80 -mr-1.5" />
                <span className="inline-block size-3 rounded-full bg-amber-500/80" />
              </div>
              <span>Mastercard •••• 3456</span>
            </div>

            <p className="text-[11px] text-muted leading-relaxed">
              Your refund will be sent to your original payment method after we complete the inspection.
            </p>
          </div>
        </div>

        {/* Right Column (5 Cols): Carrier, Timeline & What Next */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Carrier & Tracking Card */}
          <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-4">
            <h3 className="text-base sm:text-lg font-serif font-normal text-ink">
              Carrier &amp; Tracking
            </h3>

            <div className="flex items-center justify-between pb-3 border-b border-line/50">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm tracking-tight text-red-600 italic">
                  aras
                </span>
                <span className="text-xs font-semibold text-ink">Aras Kargo</span>
              </div>

              <a
                href="https://www.araskargo.com.tr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-ink hover:text-ink-soft underline font-medium flex items-center gap-1"
              >
                <span>Track on Aras</span>
                <ExternalLinkIcon className="w-3 h-3" />
              </a>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-muted block">Tracking Number</span>
              <div className="flex items-center justify-between p-2.5 rounded-sm bg-white border border-line/70">
                <span className="font-mono text-xs font-semibold text-ink tracking-wider">
                  {trackingNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-xs font-medium text-ink hover:text-ink-soft px-2 py-0.5 rounded hover:bg-cream-100 transition-colors cursor-pointer"
                  title="Copy Tracking Number"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          </div>

          {/* Tracking History Timeline */}
          <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-4">
            <h3 className="text-base sm:text-lg font-serif font-normal text-ink">
              Tracking History
            </h3>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1.5px] before:bg-line/70">
              {TIMELINE_EVENTS.map((event, idx) => (
                <div key={idx} className="relative group">
                  <span
                    className={`absolute -left-6 top-1 size-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                      event.active
                        ? "bg-emerald-600 border-white ring-2 ring-emerald-600/30 text-white"
                        : "bg-ink border-white ring-1 ring-ink/20 text-white"
                    }`}
                  >
                    <CheckIcon className="w-2.5 h-2.5 stroke-[3]" />
                  </span>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-muted block">
                      {event.date}
                    </span>
                    <h4 className="text-xs font-semibold text-ink">
                      {event.title}
                    </h4>
                    <p className="text-[11px] text-muted leading-relaxed">
                      {event.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* What happens next? (Ortaq, list variantı) */}
          <WhatHappensNextCard variant="list" />

        </div>

      </div>

      {/* 5. Full Width Action Buttons Row - Tam enli, hər iki sütun boyu bərabər paylanmış */}
      <div className="w-full pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
          <button
            type="button"
            onClick={() => alert("You are currently viewing live tracking updates.")}
            className="w-full rounded-sm border border-ink bg-ink py-3.5 px-4 text-xs sm:text-sm font-medium text-white hover:bg-ink-soft transition-colors flex items-center justify-center gap-2 text-center cursor-pointer shadow-2xs"
          >
            <span>Track Return</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowManageModal(true)}
            className="w-full rounded-sm border border-[#d5c7b5] bg-white py-3.5 px-4 text-xs sm:text-sm font-medium text-ink hover:bg-cream-100 transition-colors text-center cursor-pointer shadow-2xs"
          >
            Manage Return
          </button>

          <Link
            href="/contact"
            className="w-full rounded-sm border border-[#d5c7b5] bg-white py-3.5 px-4 text-xs sm:text-sm font-medium text-ink hover:bg-cream-100 transition-colors text-center cursor-pointer shadow-2xs flex items-center justify-center"
          >
            Contact Support
          </Link>
        </div>
      </div>

      {/* Manage Return Modal (Ortaq) */}
      <ManageReturnModal
        isOpen={showManageModal}
        onClose={() => setShowManageModal(false)}
        returnId={returnId}
      />
    </div>
  );
}
