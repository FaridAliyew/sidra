import React from "react";
import Image from "next/image";
import {
  ArrowRightIcon,
  CheckIcon,
  InfoIcon,
  PackageIcon,
  TruckIcon,
  MapPinIcon,
  HelpCircleIcon,
} from "@/components/Icons";

import { ORDER_DATA, ORDER_ITEMS } from "../components/startReturnData";

export interface ReturnItemView {
  id: string;
  orderItemId?: number;
  brand: string;
  name: string;
  spec: string;
  price: number;
  image: any;
  eligible?: boolean;
}

export interface ReturnOrderMeta {
  orderNumber?: string;
  placedDate?: string;
  deliveredDate?: string;
  deliveryAddress?: {
    name?: string;
    line1?: string;
    line2?: string;
  };
  returnEligibleUntil?: string;
}

interface Step1Props {
  selectedItems: string[];
  onToggleItem: (id: string) => void;
  onContinue: () => void;
  isLoading?: boolean;
  items?: ReturnItemView[];
  orderNumber?: string;
  orderMeta?: ReturnOrderMeta;
}

export function Step1SelectItems({
  selectedItems,
  onToggleItem,
  onContinue,
  isLoading = false,
  items,
  orderNumber,
  orderMeta,
}: Step1Props) {
  const displayItems = items || [];
  const activeOrderNum = orderNumber || orderMeta?.orderNumber || ORDER_DATA.orderNumber;
  const activePlaced = orderMeta?.placedDate || ORDER_DATA.placedDate;
  const activeDelivered = orderMeta?.deliveredDate || ORDER_DATA.deliveredDate;
  const activeAddress = orderMeta?.deliveryAddress || ORDER_DATA.deliveryAddress;
  const activeEligibleUntil = orderMeta?.returnEligibleUntil || ORDER_DATA.returnEligibleUntil;
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* --- ORDER SUMMARY CARD --- */}
      <div className="rounded-sm bg-white p-5 sm:p-6 space-y-4">
        {/* Title və altında ayrılma xətti */}
        <div className="pb-3 border-b border-line/60">
          <h2 className="text-base sm:text-lg font-serif font-normal text-ink">
            Order Summary
          </h2>
        </div>

        {/* 2-Column Responsive Layout: Ortadan yüngül rəngdə şaquli ayrılma xətti ilə */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 pt-1">
          {/* Sol sütun: Sifariş nömrəsi, Çatdırılma və Ünvan (alt-alta) */}
          <div className="space-y-4 md:pr-6">
            {/* Order Card info */}
            <div className="flex items-start gap-2.5">
              <PackageIcon className="w-4 h-4 text-ink shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-xs sm:text-sm text-ink leading-tight">
                  {activeOrderNum}
                </p>
                <p className="text-[11px] sm:text-xs text-muted">
                  Placed on {activePlaced}
                </p>
              </div>
            </div>

            {/* Car (Truck) icon & Delivered on */}
            <div className="flex items-start gap-2.5">
              <TruckIcon className="w-4 h-4 text-ink shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-xs text-ink">Delivered on</p>
                <p className="text-[11px] sm:text-xs text-muted mt-0.5">
                  {activeDelivered}
                </p>
              </div>
            </div>

            {/* Location (MapPin) & Delivery Address */}
            <div className="flex items-start gap-2.5">
              <MapPinIcon className="w-4 h-4 text-ink shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-xs text-ink">Delivery Address</p>
                <p className="text-[11px] sm:text-xs text-ink-soft mt-0.5 font-medium">
                  {activeAddress.name || "Customer"}
                </p>
                <p className="text-[11px] sm:text-xs text-muted">
                  {activeAddress.line1}
                </p>
                {activeAddress.line2 && (
                  <p className="text-[11px] sm:text-xs text-muted">
                    {activeAddress.line2}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Sağ sütun: Ortaya yaxın, sola hizalanmış təbii düzülüş */}
          <div className="flex flex-col justify-start items-start gap-4 md:border-l md:border-line/60 md:pl-8 pt-4 md:pt-0 border-t md:border-t-0 border-line/50">
            {/* Delivered Onaylanmış Badge */}
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium">
                <CheckIcon className="w-3.5 h-3.5 text-emerald-600" />
                <span>Delivered</span>
              </span>
            </div>

            {/* Return Eligible */}
            <div className="flex items-start gap-2.5">
              <div className="size-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <CheckIcon className="w-3 h-3" />
              </div>
              <div>
                <p className="font-medium text-xs text-ink">Return eligible</p>
                <p className="text-[11px] sm:text-xs text-muted mt-0.5 max-w-sm">
                  You can return item(s) until {activeEligibleUntil}.
                </p>
              </div>
            </div>

            {/* Return Policy Link */}
            <div className="pt-1">
              <span className="text-xs font-medium text-ink hover:underline cursor-pointer inline-flex items-center gap-1">
                <span>Return policy</span>
                <ArrowRightIcon className="w-3 h-3" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* --- SELECT ITEM(S) TO RETURN --- */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-serif font-normal text-ink">
            Select Item(s) to Return
          </h2>
          <span className="text-xs text-muted">
            {displayItems.length} items
          </span>
        </div>

        <div className="space-y-3">
          {displayItems.length === 0 ? (
            <div className="rounded-sm border border-dashed border-[#d5c7b5] bg-white/70 p-8 text-center text-xs sm:text-sm text-muted">
              Bu sifariş üzrə qaytarıla bilən məhsul tapılmadı.
            </div>
          ) : (
            displayItems.map((item) => {
            const isChecked = selectedItems.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => onToggleItem(item.id)}
                className={`cursor-pointer rounded-sm p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
                  isChecked
                    ? "bg-white ring-1 ring-[#b87333]/30 shadow-2xs"
                    : "bg-white/80 hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-4">
                  {/* Custom Checkbox */}
                  <div
                    className={`size-5 rounded-sm flex items-center justify-center border transition-colors ${
                      isChecked
                        ? "bg-ink border-ink text-white"
                        : "border-[#d4bfa6] bg-white"
                    }`}
                  >
                    {isChecked && <CheckIcon className="w-3.5 h-3.5" />}
                  </div>

                  {/* Thumbnail Image */}
                  <div className="relative size-16 sm:size-20 rounded-sm overflow-hidden bg-cream-200 shrink-0 border border-line/60">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover object-center"
                    />
                  </div>

                  {/* Item Details */}
                  <div>
                    <p className="text-xs text-muted font-medium">{item.brand}</p>
                    <h3 className="font-semibold text-xs sm:text-sm text-ink">
                      {item.name}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted mt-0.5">
                      {item.spec}
                    </p>
                  </div>
                </div>

                {/* Price and Eligibility Badge */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2">
                  <span className="font-semibold text-sm sm:text-base text-ink">
                    ${item.price}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-medium">
                    <CheckIcon className="w-3 h-3 text-emerald-600" />
                    <span>Eligible for return</span>
                  </span>
                </div>
              </div>
            );
          }))}
        </div>
      </div>

      {/* --- HASSLE-FREE RETURNS NOTICE --- */}
      <div className="rounded-sm border border-line/70 bg-[#faf6f0] p-4 flex items-start gap-3">
        <div className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sand-200 text-ink">
          <InfoIcon className="w-3.5 h-3.5" />
        </div>
        <div className="text-xs text-[#3a3531] leading-relaxed flex-1">
          <p className="font-semibold text-ink">Hassle-free returns</p>
          <p className="mt-0.5">
            Items can be returned within 30 days of delivery, in original condition and
            packaging. Customized or engraved items may not be eligible.{" "}
            <span className="underline font-medium text-ink cursor-pointer">
              View full return policy &rarr;
            </span>
          </p>
        </div>
      </div>

      {/* --- ACTION BUTTONS --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <button
          type="button"
          onClick={onContinue}
          disabled={selectedItems.length === 0 || isLoading}
          className="w-full rounded-sm border border-ink bg-ink px-6 py-3 text-xs sm:text-sm font-medium text-white flex items-center justify-center gap-2 hover:bg-ink-soft transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
        >
          {isLoading ? (
            <>
              <div className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              <span>Creating Draft...</span>
            </>
          ) : (
            <>
              <span>Continue to Return Reason</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </>
          )}
        </button>

        <button
          type="button"
          className="w-full rounded-sm border border-line bg-white px-6 py-3 text-xs sm:text-sm font-medium text-ink flex items-center justify-center gap-2 hover:bg-cream-100 transition-colors cursor-pointer"
        >
          <HelpCircleIcon className="w-4 h-4 text-muted" />
          <span>Need Help? Contact Support</span>
        </button>
      </div>
    </div>
  );
}
