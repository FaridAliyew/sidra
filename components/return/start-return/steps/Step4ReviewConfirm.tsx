import React, { useState } from "react";
import Image from "next/image";
import {
  ArrowRightIcon,
  CheckIcon,
  InfoIcon,
  TruckIcon,
  MapPinIcon,
  CreditCardIcon,
} from "@/components/Icons";

import {
  ORDER_DATA,
  ORDER_ITEMS,
  WHAT_HAPPENS_NEXT_STEPS,
} from "../components/startReturnData";

import { ReturnItemView } from "./Step1SelectItems";

interface Step4Props {
  selectedItems: string[];
  selectedMethod: string;
  pickupDate: string;
  timeSlot: string;
  onEditStep: (stepNumber: 1 | 2 | 3) => void;
  onBack: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
  items?: ReturnItemView[];
  orderNumber?: string;
}

export function Step4ReviewConfirm({
  selectedItems,
  selectedMethod,
  pickupDate,
  timeSlot,
  onEditStep,
  onBack,
  onConfirm,
  isLoading = false,
  items,
  orderNumber,
}: Step4Props) {
  const [isAgreed, setIsAgreed] = useState(true);

  const sourceItems = items || [];
  const activeItems = sourceItems.filter((item) =>
    selectedItems.includes(item.id)
  );
  const totalRefund = activeItems.reduce((acc, curr) => acc + curr.price, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left Column: Review Cards (8 Cols) */}
      <div className="lg:col-span-8 space-y-4">
        {/* 1. Selected Item Card */}
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between pb-2 border-b border-[#d5c7b5]">
            <h3 className="font-semibold text-xs sm:text-sm text-ink">
              Selected Item
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="text-xs font-semibold text-ink hover:underline cursor-pointer"
            >
              Edit &gt;
            </button>
          </div>

          <div className="space-y-3 pt-1">
            {activeItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative size-14 rounded-sm overflow-hidden bg-cream-200 shrink-0 border border-[#d5c7b5]">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover object-center"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-xs sm:text-sm text-ink">
                      {item.brand} {item.name}
                    </p>
                    <p className="text-[11px] text-muted mt-0.5">
                      {item.spec}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-xs sm:text-sm text-ink">
                  ${item.price}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Return Reason Card */}
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 flex items-start justify-between gap-4 shadow-2xs">
          <div>
            <h3 className="font-semibold text-xs sm:text-sm text-ink mb-1">
              Return Reason
            </h3>
            <p className="font-semibold text-xs text-ink">Size or fit issue</p>
            <p className="text-[11px] text-muted mt-0.5">
              The item doesn&apos;t fit or is the wrong size.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEditStep(2)}
            className="text-xs font-semibold text-ink hover:underline cursor-pointer"
          >
            Edit &gt;
          </button>
        </div>

        {/* 3. Return Method & Pickup Card */}
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between pb-2 border-b border-[#d5c7b5]">
            <div className="flex items-center gap-2">
              <TruckIcon className="w-4 h-4 text-ink" />
              <h3 className="font-semibold text-xs sm:text-sm text-ink">
                Return Method &amp; Pickup
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                FREE
              </span>
              <button
                type="button"
                onClick={() => onEditStep(3)}
                className="text-xs font-semibold text-ink hover:underline cursor-pointer"
              >
                Edit &gt;
              </button>
            </div>
          </div>

          <p className="text-xs font-semibold text-ink">
            {selectedMethod === "courier"
              ? "Courier pickup"
              : selectedMethod === "partner_point"
              ? "Drop off at a partner point"
              : "Return at a partner jewellery store"}
          </p>
          <p className="text-[11px] text-muted">
            We&apos;ll pick up your package from your address.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
            <div>
              <p className="font-medium text-muted">Pickup date</p>
              <p className="font-semibold text-ink mt-0.5">{pickupDate}</p>
            </div>
            <div>
              <p className="font-medium text-muted">Time slot</p>
              <p className="font-semibold text-ink mt-0.5">{timeSlot}</p>
            </div>
          </div>
        </div>

        {/* 4. Return Address Card */}
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 flex items-start justify-between gap-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="size-8 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0 mt-0.5">
              <MapPinIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-xs sm:text-sm text-ink mb-1">
                Return Address
              </h3>
              <p className="text-xs text-ink-soft font-medium">
                {ORDER_DATA.deliveryAddress.name}
              </p>
              <p className="text-[11px] text-muted">
                {ORDER_DATA.deliveryAddress.line1}
              </p>
              <p className="text-[11px] text-muted">
                {ORDER_DATA.deliveryAddress.line2}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onEditStep(3)}
            className="text-xs font-semibold text-ink hover:underline cursor-pointer"
          >
            Edit &gt;
          </button>
        </div>

        {/* 5. Refund Method Card */}
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-2 shadow-2xs">
          <div className="flex items-center justify-between pb-2 border-b border-[#d5c7b5]">
            <div className="flex items-center gap-2">
              <CreditCardIcon className="w-4 h-4 text-ink" />
              <h3 className="font-semibold text-xs sm:text-sm text-ink">
                Refund Method
              </h3>
            </div>
            <button
              type="button"
              className="text-xs font-semibold text-ink hover:underline cursor-pointer"
            >
              Edit &gt;
            </button>
          </div>

          <p className="text-xs font-semibold text-ink">
            Original payment method
          </p>
          <p className="text-xs text-muted">•••• 3456</p>
          <p className="text-[11px] text-muted leading-relaxed">
            Your refund will be sent to your original payment method after we receive and
            inspect the returned item.
          </p>
        </div>

        {/* What happens next? */}
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-4 shadow-2xs">
          <div>
            <h3 className="font-serif text-base sm:text-lg text-ink font-normal">
              What happens next?
            </h3>
            <p className="text-xs text-muted mt-0.5">
              We&apos;ll keep you updated at every step.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
            {WHAT_HAPPENS_NEXT_STEPS.map((s) => (
              <div key={s.step} className="text-xs space-y-1">
                <p className="font-semibold text-ink">{s.title}</p>
                <p className="text-[11px] text-muted leading-snug">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Refund Summary (4 Cols) */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-4 sticky top-6 shadow-2xs">
          <h2 className="text-base sm:text-lg font-serif font-normal text-ink">
            Refund Summary
          </h2>

          <div className="space-y-2 text-xs text-ink-soft">
            <div className="flex items-center justify-between">
              <span>Item refund</span>
              <span className="font-medium">${totalRefund}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Return shipping</span>
              <span className="font-medium text-emerald-700">FREE</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Return fee</span>
              <span className="font-medium">$0</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#d5c7b5] flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">Total refund</span>
            <span className="text-lg font-bold text-ink">${totalRefund}</span>
          </div>

          {/* Notice */}
          <div className="rounded-sm bg-[#faf6f0] border border-[#d5c7b5] p-3.5 space-y-1.5 text-xs shadow-2xs">
            <div className="flex items-start gap-1.5 font-semibold text-ink">
              <InfoIcon className="w-3.5 h-3.5 text-ink shrink-0 mt-0.5" />
              <span>Inspection Notice</span>
            </div>
            <p className="text-[11px] text-[#3a3531] leading-relaxed">
              Refunds are issued after we receive and inspect your returned item. This usually
              takes 3–7 business days after delivery to our facility.
            </p>
            <p className="text-[11px] font-medium text-ink underline cursor-pointer">
              View full return policy &rarr;
            </p>
          </div>

          {/* Agreement Checkbox */}
          <label className="flex items-start gap-2.5 pt-1 text-xs text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={isAgreed}
              onChange={(e) => setIsAgreed(e.target.checked)}
              className="accent-ink mt-0.5 size-4"
            />
            <span className="text-[11px] text-muted leading-snug">
              I confirm that the item(s) are in original condition and packaging, and I
              agree to the Sidra return policy.
            </span>
          </label>

          {/* Confirm Return Button */}
          <button
            type="button"
            onClick={onConfirm}
            disabled={!isAgreed || isLoading}
            className="w-full rounded-sm border border-ink bg-ink py-3 text-xs sm:text-sm font-medium text-white hover:bg-ink-soft transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 shadow-2xs"
          >
            {isLoading ? (
              <>
                <div className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Submitting to Backend...</span>
              </>
            ) : (
              <>
                <span>Confirm Return</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </>
            )}
          </button>

          {/* Back Button */}
          <button
            type="button"
            onClick={onBack}
            className="w-full rounded-sm border border-[#d5c7b5] bg-white py-2.5 text-xs font-medium text-ink hover:bg-cream-100 transition-colors cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-2xs"
          >
            <span>&larr; Back to Return Method</span>
          </button>
        </div>
      </div>
    </div>
  );
}
