import React from "react";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import {
  FileTextIcon,
  TruckIcon,
  ClockIcon,
  MapPinIcon,
  CreditCardIcon,
} from "@/components/Icons";
import ring1 from "@/app/images/ring1.png";

interface ReturnItemDetailsCardProps {
  showRefundMethod?: boolean;
}

export function ReturnItemDetailsCard({
  showRefundMethod = true,
}: ReturnItemDetailsCardProps) {
  const { currentUser } = useAuth();
  const customerName = currentUser
    ? `${currentUser.firstName} ${currentUser.lastName || ""}`.trim()
    : "John Doe";
  return (
    <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-4 shadow-2xs">
      <h3 className="text-base sm:text-lg font-serif font-normal text-ink">
        Return Details
      </h3>

      {/* Product row */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-line/60">
        <div className="flex items-center gap-3.5">
          <div className="relative size-16 rounded-sm overflow-hidden bg-cream-200 shrink-0 border border-line/60">
            <Image
              src={ring1}
              alt="Atelier Noor Infinity Ring"
              fill
              className="object-cover object-center"
            />
          </div>
          <div>
            <h4 className="font-semibold text-xs sm:text-sm text-ink">
              Atelier Noor Infinity Ring
            </h4>
            <p className="text-[11px] text-muted mt-0.5">
              18K Gold • Size 6 • Qty: 1
            </p>
          </div>
        </div>
        <span className="font-bold text-sm sm:text-base text-ink">$980</span>
      </div>

      {/* Return details list */}
      <div className="space-y-3 text-xs">
        <div className="flex items-start gap-2.5">
          <FileTextIcon className="w-4 h-4 text-muted shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-ink">Return Reason</p>
            <p className="text-[11px] text-muted mt-0.5">Size or fit issue</p>
          </div>
        </div>

        <div className="pt-2 border-t border-line/40 flex items-center justify-between">
          <div className="flex items-start gap-2.5">
            <TruckIcon className="w-4 h-4 text-muted shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-ink">Return Method</p>
              <p className="text-[11px] text-muted mt-0.5">Courier pickup</p>
            </div>
          </div>
          <span className="font-semibold text-xs text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            FREE
          </span>
        </div>

        <div className="pt-2 border-t border-line/40 flex items-start gap-2.5">
          <ClockIcon className="w-4 h-4 text-muted shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-ink">Pickup Date</p>
            <p className="text-[11px] text-muted mt-0.5">
              Fri, 12 Sep 2026 • 10:00 - 14:00
            </p>
          </div>
        </div>

        <div className="pt-2 border-t border-line/40 flex items-start gap-2.5">
          <MapPinIcon className="w-4 h-4 text-muted shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-ink">Pickup Address</p>
            <p className="text-[11px] text-ink-soft font-medium mt-0.5">
              {customerName}
            </p>
            <p className="text-[11px] text-muted leading-relaxed">
              Yıldız Mah., Çırağan Cad. No:12 Daire:5<br />
              Beşiktaş, Istanbul 34349, Türkiye
            </p>
          </div>
        </div>

        {showRefundMethod && (
          <div className="pt-2 border-t border-line/40 flex items-start gap-2.5">
            <CreditCardIcon className="w-4 h-4 text-muted shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-ink">Refund Method</p>
              <p className="text-[11px] text-muted mt-0.5">
                Original payment method (•••• 3456)
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
