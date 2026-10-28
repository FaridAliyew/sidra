"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  InfoIcon,
  MailIcon,
  ChevronRightIcon,
} from "@/components/Icons";

import heroSecImg from "@/app/images/heroSecImg.jpeg";
import { PostReturnStatusBar } from "../components/PostReturnStatusBar";
import { ReturnItemDetailsCard } from "../components/ReturnItemDetailsCard";
import { RefundSummaryCard } from "../components/RefundSummaryCard";
import { ManageReturnModal } from "../components/ManageReturnModal";
import { WhatHappensNextCard } from "../components/WhatHappensNextCard";

interface Step5ConfirmationProps {
  onTrackReturn?: () => void;
  orderNumber?: string;
  returnId?: string;
}

export function Step5Confirmation({
  onTrackReturn,
  orderNumber = "SID-281990",
  returnId = "RET-219804",
}: Step5ConfirmationProps) {
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* 1. Hero Banner */}
      <section className="relative overflow-hidden border border-line/70 bg-[#ecd9c7] rounded-sm">
        <Image
          src={heroSecImg}
          alt="Sidra Fine Jewellery"
          fill
          priority
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#f4ebe1]/95 via-[#f4ebe1]/75 to-transparent" />

        <div className="relative z-10 px-6 py-5 sm:px-8 sm:py-6 lg:px-10 flex flex-col gap-4 max-w-2xl">
          <nav aria-label="Breadcrumb" className="text-xs text-muted flex flex-wrap items-center gap-1.5">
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
            <span className="text-muted hover:text-ink transition-colors cursor-pointer">
              Return
            </span>
            <span>&gt;</span>
            <span className="text-ink font-medium">Confirmation</span>
          </nav>

          <div>
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <CheckIcon className="w-5 h-5 text-emerald-700" />
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-normal text-ink tracking-tight">
                Your Return Is Confirmed
              </h1>
            </div>
            <p className="mt-2 text-xs sm:text-[13px] text-muted max-w-lg leading-relaxed">
              We&apos;ll keep you updated at every step.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-4 text-xs text-ink font-medium">
              <span className="bg-white/80 px-2.5 py-1 rounded-sm border border-line/70 shadow-2xs">
                Return ID #{returnId}
              </span>
              <span className="text-muted">Order #{orderNumber}</span>
              <span className="text-muted">• Requested on 12 Sep 2026</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Milestone Status Bar (Ortaq komponent, milestone = 1) */}
      <PostReturnStatusBar currentMilestone={1} />

      {/* 3. Email Sent Notification Banner */}
      <div className="rounded-sm border border-line/70 bg-cream-50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-sm bg-cream-200 flex items-center justify-center text-ink shrink-0">
            <MailIcon className="w-4 h-4" />
          </div>
          <div className="text-xs">
            <p className="font-semibold text-ink">Email sent</p>
            <p className="text-muted text-[11px] sm:text-xs">
              We&apos;ve sent a confirmation email with your return details to{" "}
              <strong className="text-ink">john.doe@example.com</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowEmailModal(true)}
          className="text-xs font-semibold text-ink underline hover:text-ink-soft cursor-pointer shrink-0"
        >
          View Email
        </button>
      </div>

      {/* 4. Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        
        {/* Left Column (8 Cols): Return Details, QR Instructions, What Next */}
        <div className="lg:col-span-8 space-y-6">
          {/* Məhsul detalları (Ortaq) */}
          <ReturnItemDetailsCard showRefundMethod={true} />

          {/* QR Code & Return Instructions */}
          <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-4">
            <h3 className="text-base sm:text-lg font-serif font-normal text-ink">
              Return Instructions
            </h3>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-sm bg-white border border-line/70">
              <div className="size-24 rounded-sm bg-cream-100 border border-ink/20 flex flex-col items-center justify-center shrink-0 p-2 text-center">
                <div className="size-16 grid grid-cols-4 gap-0.5 bg-white p-1 border border-ink/40">
                  <div className="bg-ink" />
                  <div className="bg-ink" />
                  <div className="bg-white" />
                  <div className="bg-ink" />
                  <div className="bg-ink" />
                  <div className="bg-white" />
                  <div className="bg-ink" />
                  <div className="bg-ink" />
                  <div className="bg-white" />
                  <div className="bg-ink" />
                  <div className="bg-ink" />
                  <div className="bg-white" />
                  <div className="bg-ink" />
                  <div className="bg-white" />
                  <div className="bg-ink" />
                  <div className="bg-ink" />
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-semibold text-ink text-sm">
                  Return ID #{returnId}
                </p>
                <p className="text-ink-soft font-medium">
                  Show this code to the courier at pickup.
                </p>
                <p className="text-muted text-[11px] leading-relaxed">
                  No printer is required. Make sure the item is securely packed in its original packaging if possible.
                </p>
              </div>
            </div>
          </div>

          {/* Növbəti addımlar (Ortaq, grid variantı) */}
          <WhatHappensNextCard variant="grid" />
        </div>

        {/* Right Column (4 Cols): Refund Summary & Manage Return */}
        <div className="lg:col-span-4 space-y-4">
          <div className="sticky top-6 space-y-4">
            <RefundSummaryCard>
              {/* Inspection Notice */}
              <div className="rounded-sm bg-[#faf6f0] border border-line/70 p-3.5 space-y-1.5 text-xs">
                <div className="flex items-start gap-1.5 font-semibold text-ink">
                  <InfoIcon className="w-3.5 h-3.5 text-ink shrink-0 mt-0.5" />
                  <span>Inspection Notice</span>
                </div>
                <p className="text-[11px] text-[#3a3531] leading-relaxed">
                  Your refund will be issued after we receive and inspect your returned item. This usually takes 3-7 business days after inspection.
                </p>
              </div>

              {/* Track Return CTA Button */}
              {onTrackReturn ? (
                <button
                  type="button"
                  onClick={onTrackReturn}
                  className="w-full rounded-sm bg-ink py-3 text-xs sm:text-sm font-medium text-white hover:bg-ink-soft transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <span>Track Return</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </button>
              ) : (
                <Link
                  href="/return/start-return"
                  className="w-full rounded-sm bg-ink py-3 text-xs sm:text-sm font-medium text-white hover:bg-ink-soft transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <span>Track Return</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              )}

              {/* Manage Return Quick Menu */}
              <div className="pt-2 border-t border-line/60 space-y-1">
                <p className="text-xs font-semibold text-ink px-1 mb-2">
                  Manage Return
                </p>
                <button
                  type="button"
                  onClick={() => setShowManageModal(true)}
                  className="w-full text-left text-xs text-muted hover:text-ink py-2 px-2.5 rounded-sm hover:bg-cream-100 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>Change Pickup</span>
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowManageModal(true)}
                  className="w-full text-left text-xs text-rose-600 hover:text-rose-700 py-2 px-2.5 rounded-sm hover:bg-rose-50 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>Cancel Return</span>
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </button>
                <Link
                  href="/contact"
                  className="w-full text-left text-xs text-muted hover:text-ink py-2 px-2.5 rounded-sm hover:bg-cream-100 flex items-center justify-between transition-colors"
                >
                  <span>Contact Support</span>
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/return"
                  className="w-full text-left text-xs text-muted hover:text-ink py-2 px-2.5 rounded-sm hover:bg-cream-100 flex items-center justify-between transition-colors"
                >
                  <span>View Return Policy</span>
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>
            </RefundSummaryCard>
          </div>
        </div>

      </div>

      {/* Email Preview Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="w-full max-w-lg rounded-sm bg-cream-50 border border-line p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-line/60 pb-3">
              <h3 className="font-serif text-lg text-ink font-normal">
                Confirmation Email Preview
              </h3>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="text-xs text-muted hover:text-ink cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-3 text-xs text-ink-soft bg-white p-4 rounded-sm border border-line/60">
              <p><strong>To:</strong> john.doe@example.com</p>
              <p><strong>Subject:</strong> Return Confirmed — #{returnId} (Order #{orderNumber})</p>
              <hr className="border-line/60" />
              <p className="leading-relaxed">
                Dear John,<br /><br />
                Your return request has been confirmed. The courier will collect your item on <strong>Fri, 12 Sep 2026</strong> between <strong>10:00 - 14:00</strong>.
              </p>
              <div className="p-3 bg-cream-100 rounded-sm">
                <p className="font-semibold text-ink">Return ID: #{returnId}</p>
                <p className="text-[11px] text-muted">Item: Atelier Noor Infinity Ring ($980)</p>
              </div>
              <p className="text-[11px] text-muted">
                Keep your package ready in its original packaging. Show the return QR code upon courier arrival.
              </p>
            </div>

            <div className="pt-2 text-right">
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="text-xs font-medium text-ink px-4 py-2 rounded-sm border border-line bg-white hover:bg-cream-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Return Modal (Ortaq komponent) */}
      <ManageReturnModal
        isOpen={showManageModal}
        onClose={() => setShowManageModal(false)}
        returnId={returnId}
      />
    </div>
  );
}
