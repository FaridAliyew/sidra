import React, { useState } from "react";
import Image from "next/image";
import {
  ArrowRightIcon,
  ArrowLeftIcon,
  CheckIcon,
  InfoIcon,
  PackageIcon,
  TruckIcon,
  HelpCircleIcon,
} from "@/components/Icons";

import {
  ORDER_DATA,
  ORDER_ITEMS,
  RETURN_REASONS,
} from "../components/startReturnData";

import { ReturnItemView } from "./Step1SelectItems";

interface Step2Props {
  selectedItems: string[];
  onBack: () => void;
  onContinue: (reason: string, note: string) => void;
  isLoading?: boolean;
  items?: ReturnItemView[];
  orderNumber?: string;
}

export function Step2Reason({
  selectedItems,
  onBack,
  onContinue,
  isLoading = false,
  items,
  orderNumber,
}: Step2Props) {
  const [selectedReason, setSelectedReason] = useState("size");
  const [note, setNote] = useState("");

  const sourceItems = items || [];
  const activeItems = sourceItems.filter((item) =>
    selectedItems.includes(item.id)
  );
  const totalRefund = activeItems.reduce((acc, curr) => acc + curr.price, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left Column: Form (8 Cols) */}
      <div className="lg:col-span-8 space-y-6">
        {/* Reason Selection */}
        <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-4">
          <h2 className="text-base sm:text-lg font-serif font-normal text-ink">
            What&apos;s the reason for your return?
          </h2>

          <div className="space-y-2.5">
            {RETURN_REASONS.map((reason) => {
              const isSelected = selectedReason === reason.id;
              return (
                <label
                  key={reason.id}
                  className={`flex items-start gap-3.5 p-3.5 sm:p-4 rounded-sm cursor-pointer transition-all ${
                    isSelected
                      ? "bg-white ring-1 ring-[#b87333]/30 shadow-2xs"
                      : "bg-white/80 hover:bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="returnReason"
                    value={reason.id}
                    checked={isSelected}
                    onChange={() => setSelectedReason(reason.id)}
                    className="accent-ink mt-0.5 size-4"
                  />
                  <div>
                    <p className="font-semibold text-xs sm:text-sm text-ink leading-tight">
                      {reason.title}
                    </p>
                    <p className="text-[11px] sm:text-xs text-muted mt-0.5 leading-snug">
                      {reason.desc}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Tell Us More Textarea */}
        <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs sm:text-sm font-semibold text-ink">
              Tell us more (optional)
            </label>
            <span className="text-[11px] text-muted">{note.length}/500</span>
          </div>
          <p className="text-xs text-muted">
            Share any additional details to help us.
          </p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 500))}
            rows={3}
            placeholder="Tell us what didn't work..."
            className="w-full rounded-sm border border-line bg-white p-3 text-xs sm:text-sm text-ink placeholder:text-muted focus:border-sand-400 focus:outline-none"
          />
        </div>

        {/* Add Photos Upload Box */}
        <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 space-y-3">
          <label className="text-xs sm:text-sm font-semibold text-ink block">
            Add photos (optional)
          </label>
          <p className="text-xs text-muted">
            If the item is damaged or defective, photos can help us speed up the process.
          </p>

          <div className="border-2 border-dashed border-[#d4bfa6]/70 rounded-sm p-6 text-center bg-white hover:bg-cream-100/40 transition-colors cursor-pointer">
            <div className="mx-auto size-10 rounded-full bg-cream-200 flex items-center justify-center text-ink mb-2">
              <svg
                className="w-5 h-5 text-muted"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
            <p className="text-xs font-semibold text-ink">Upload photos</p>
            <p className="text-[11px] text-muted mt-0.5">
              PNG, JPG up to 10 MB each (max 5 files)
            </p>
          </div>
        </div>

        {/* Action Buttons: Tam enli (w-full), sağdakı summary xəttinə qədər uzanır */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <button
            type="button"
            onClick={onBack}
            disabled={isLoading}
            className="w-full rounded-sm border border-line/80 bg-white px-6 py-3 text-xs sm:text-sm font-medium text-ink flex items-center justify-center gap-2 hover:bg-cream-100 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Back to Select Items</span>
          </button>

          <button
            type="button"
            onClick={() => onContinue(selectedReason, note)}
            disabled={isLoading}
            className="w-full rounded-sm bg-ink px-6 py-3 text-xs sm:text-sm font-medium text-white flex items-center justify-center gap-2 hover:bg-ink-soft transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <div className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Saving Reason...</span>
              </>
            ) : (
              <>
                <span>Continue to Return Method</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {/* Need Help Support Card */}
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0 mt-0.5">
              <HelpCircleIcon className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-semibold text-xs sm:text-sm text-ink">
                Need help? Contact Support
              </h4>
              <p className="text-xs text-muted mt-0.5">
                Our team is here to assist you with returns, refunds or any questions.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="shrink-0 rounded-sm border border-[#d5c7b5] bg-white px-8 py-2 text-xs font-medium text-ink hover:bg-cream-100 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
          >
            <span>Contact Support</span>
            <ArrowRightIcon className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Right Column: Return Summary (4 Cols) */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-4 sticky top-6 shadow-2xs">
          <h2 className="text-base sm:text-lg font-serif font-normal text-ink">
            Return Summary
          </h2>

          {/* Selected Items */}
          <div className="space-y-3">
            {activeItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 pb-3 border-b border-line/60"
              >
                <div className="relative size-14 rounded-xl overflow-hidden bg-cream-200 shrink-0 border border-line/60">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover object-center"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-ink truncate">
                    {item.brand} {item.name}
                  </p>
                  <p className="text-[11px] text-muted truncate mt-0.5">
                    {item.spec}
                  </p>
                  <p className="text-xs font-bold text-ink mt-1">
                    ${item.price}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-medium mt-1">
                    <CheckIcon className="w-3 h-3 text-emerald-600" />
                    <span>Eligible for return</span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Order Meta */}
          <div className="space-y-2 text-xs text-muted pt-1">
            <div className="flex items-center gap-2">
              <PackageIcon className="w-3.5 h-3.5 text-ink" />
              <span>{orderNumber || ORDER_DATA.orderNumber}</span>
            </div>
            <p className="text-[11px] pl-5.5">Placed on {ORDER_DATA.placedDate}</p>

            <div className="flex items-center gap-2 pt-1">
              <TruckIcon className="w-3.5 h-3.5 text-ink" />
              <span>Delivered on {ORDER_DATA.deliveredDate}</span>
            </div>
          </div>

          {/* Estimated Refund */}
          <div className="pt-3 border-t border-line/60 flex items-center justify-between">
            <span className="text-xs font-medium text-ink">Estimated refund</span>
            <span className="text-base font-bold text-ink">${totalRefund}</span>
          </div>

          {/* Return Policy Note */}
          <div className="rounded-xl bg-[#faf6f0] border border-line/70 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-ink">
              <InfoIcon className="w-3.5 h-3.5 text-ink" />
              <span>Return policy</span>
            </div>
            <p className="text-[11px] text-[#3a3531] leading-relaxed">
              Items can be returned within 30 days of delivery, in original condition and
              packaging. Customised or engraved items may not be eligible. All returns are
              subject to inspection.
            </p>
            <p className="text-[11px] font-medium text-ink underline cursor-pointer">
              View full return policy &rarr;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
