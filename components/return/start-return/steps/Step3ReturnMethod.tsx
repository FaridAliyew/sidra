import React from "react";
import Image from "next/image";
import {
  ArrowRightIcon,
  ArrowLeftIcon,
  CheckIcon,
  TruckIcon,
  MapPinIcon,
  HelpCircleIcon,
  ShieldCheckIcon,
  StoreIcon,
} from "@/components/Icons";

import {
  ORDER_DATA,
  ORDER_ITEMS,
  RETURN_METHODS,
} from "../components/startReturnData";

import { ReturnItemView } from "./Step1SelectItems";

interface Step3Props {
  selectedItems: string[];
  selectedMethod: string;
  onSelectMethod: (methodId: string) => void;
  pickupDate: string;
  onSelectDate: (date: string) => void;
  timeSlot: string;
  onSelectTimeSlot: (slot: string) => void;
  onBack: () => void;
  onContinue: () => void;
  isLoading?: boolean;
  items?: ReturnItemView[];
  orderNumber?: string;
}

export function Step3ReturnMethod({
  selectedItems,
  selectedMethod,
  onSelectMethod,
  pickupDate,
  onSelectDate,
  timeSlot,
  onSelectTimeSlot,
  onBack,
  onContinue,
  isLoading = false,
  items,
  orderNumber,
}: Step3Props) {
  const sourceItems = items || [];
  const activeItems = sourceItems.filter((item) =>
    selectedItems.includes(item.id)
  );
  const totalRefund = activeItems.reduce((acc, curr) => acc + curr.price, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left Column: Return Methods (8 Cols) */}
      <div className="lg:col-span-8 space-y-6">
        <div className="space-y-4 border p-3 rounded-sm bg-[#fefbf8] border-line/70">
          <h2 className="text-base sm:text-lg font-serif font-normal text-ink">
            Return Methods
          </h2>

          {/* Methods Cards */}
          <div className="space-y-3 ">
            {RETURN_METHODS.map((method) => {
              const isSelected = selectedMethod === method.id;
              return (
                <div
                  key={method.id}
                  onClick={() => onSelectMethod(method.id)}
                  className={`rounded-sm p-4 sm:p-5 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-white ring-1 ring-[#b87333]/30 shadow-2xs"
                      : "bg-white/80 hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 ">
                    <div className="flex items-start gap-3.5 ">
                      <input
                        type="radio"
                        name="returnMethod"
                        value={method.id}
                        checked={isSelected}
                        onChange={() => onSelectMethod(method.id)}
                        className="accent-ink mt-1 size-4 "
                      />
                      <div className="size-9 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0">
                        {method.id === "courier" ? (
                          <TruckIcon className="w-4 h-4" />
                        ) : method.id === "partner_point" ? (
                          <MapPinIcon className="w-4 h-4" />
                        ) : (
                          <StoreIcon className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-xs sm:text-sm text-ink leading-tight">
                          {method.title}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-muted mt-0.5">
                          {method.desc}
                        </p>

                        {/* Bullet Points */}
                        <ul className="mt-3 space-y-1.5 text-xs text-[#3a3531]">
                          {method.bullets.map((b, idx) => (
                            <li key={idx} className="flex items-center gap-2 ">
                              <CheckIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <span className="font-semibold text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      {method.price}
                    </span>
                  </div>

                  {/* Date and Time Slot Pickers (visible if Courier Pickup is selected) */}
                  {isSelected && method.id === "courier" && (
                    <div className="mt-5 pt-4 border-t border-line/60 grid grid-cols-1 sm:grid-cols-2 gap-3 pl-8">
                      <div>
                        <label className="text-[11px] font-semibold text-ink block mb-1">
                          Select pickup date
                        </label>
                        <div className="relative">
                          <select
                            value={pickupDate}
                            onChange={(e) => onSelectDate(e.target.value)}
                            className="w-full appearance-none rounded-xl border border-line bg-cream-100/60 p-2.5 pr-8 text-xs text-ink focus:border-sand-400 focus:outline-none cursor-pointer"
                          >
                            <option value="Fri, 12 Sep 2026">Fri, 12 Sep 2026</option>
                            <option value="Sat, 13 Sep 2026">Sat, 13 Sep 2026</option>
                            <option value="Mon, 15 Sep 2026">Mon, 15 Sep 2026</option>
                          </select>
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none text-xs">
                            📅
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-ink block mb-1">
                          Select time slot
                        </label>
                        <div className="relative">
                          <select
                            value={timeSlot}
                            onChange={(e) => onSelectTimeSlot(e.target.value)}
                            className="w-full appearance-none rounded-xl border border-line bg-cream-100/60 p-2.5 pr-8 text-xs text-ink focus:border-sand-400 focus:outline-none cursor-pointer"
                          >
                            <option value="10:00 - 14:00">10:00 - 14:00</option>
                            <option value="14:00 - 18:00">14:00 - 18:00</option>
                            <option value="09:00 - 12:00">09:00 - 12:00</option>
                          </select>
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none text-xs">
                            ▼
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Return Address Card */}
        <div className="rounded-sm border border-line/70 bg-cream-50 p-5 sm:p-6 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="size-8 rounded-full bg-cream-200 flex items-center justify-center text-ink shrink-0 mt-0.5">
              <MapPinIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-xs sm:text-sm text-ink">
                Return Address
              </h3>
              <p className="text-xs text-ink-soft mt-1 font-medium">
                {ORDER_DATA.deliveryAddress.name}
              </p>
              <p className="text-xs text-muted">
                {ORDER_DATA.deliveryAddress.line1}
              </p>
              <p className="text-xs text-muted">
                {ORDER_DATA.deliveryAddress.line2}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="text-xs font-semibold text-ink hover:underline cursor-pointer"
          >
            Edit
          </button>
        </div>

        {/* Insurance Note */}
        <div className="rounded-sm border border-line/70 bg-[#fbf5f1] p-4 flex items-start gap-3">
          <div className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sand-200 text-ink">
            <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-700" />
          </div>
          <div className="text-xs text-[#3a3531] leading-relaxed flex-1">
            <p className="font-semibold text-ink">Your jewellery is insured</p>
            <p className="mt-0.5">
              Once you hand over your package to our approved return partner, your item
              remains fully insured until it reaches our facility.{" "}
              <span className="underline font-medium text-ink cursor-pointer">
                View full return policy &rarr;
              </span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <button
            type="button"
            onClick={onBack}
            disabled={isLoading}
            className="w-full rounded-sm border border-[#d5c7b5] bg-white px-6 py-3 text-xs sm:text-sm font-medium text-ink flex items-center justify-center gap-2 hover:bg-cream-100 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Back to Reason</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            disabled={isLoading}
            className="w-full rounded-sm border border-ink bg-ink px-6 py-3 text-xs sm:text-sm font-medium text-white flex items-center justify-center gap-2 hover:bg-ink-soft transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <div className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Scheduling Pickup...</span>
              </>
            ) : (
              <>
                <span>Continue to Refund</span>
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
            <ArrowRightIcon className="w-3.5 h-3.5" />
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
                </div>
              </div>
            ))}
          </div>

          {/* Summary Details */}
          <div className="space-y-2.5 text-xs text-muted pt-1">
            <div>
              <p className="font-medium text-ink">Reason for return</p>
              <p className="text-[11px] text-muted mt-0.5">Size or fit issue</p>
            </div>

            <div className="pt-2 border-t border-line/40">
              <p className="font-medium text-ink">Return method</p>
              <p className="text-[11px] text-muted mt-0.5 capitalize">
                {selectedMethod.replace("_", " ")}
              </p>
            </div>

            <div className="pt-2 border-t border-line/40">
              <p className="font-medium text-ink">Return address</p>
              <p className="text-[11px] text-muted mt-0.5">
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

          {/* Estimated Refund */}
          <div className="pt-3 border-t border-line/60 flex items-center justify-between">
            <span className="text-xs font-medium text-ink">Estimated refund</span>
            <span className="text-base font-bold text-ink">${totalRefund}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
