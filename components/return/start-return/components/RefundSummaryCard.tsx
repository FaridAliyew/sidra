import React from "react";

interface RefundSummaryCardProps {
  itemRefund?: string;
  shippingFee?: string;
  returnFee?: string;
  totalRefund?: string;
  children?: React.ReactNode;
}

export function RefundSummaryCard({
  itemRefund = "$980",
  shippingFee = "FREE",
  returnFee = "$0",
  totalRefund = "$980",
  children,
}: RefundSummaryCardProps) {
  return (
    <div className="rounded-sm border border-[#d5c7b5] bg-cream-50 p-5 sm:p-6 space-y-4 shadow-2xs">
      <h3 className="text-base sm:text-lg font-serif font-normal text-ink">
        Refund Summary
      </h3>

      <div className="space-y-2 text-xs text-ink-soft">
        <div className="flex items-center justify-between">
          <span>Item refund</span>
          <span className="font-medium text-ink">{itemRefund}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Return shipping</span>
          <span className="font-medium text-emerald-700">{shippingFee}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Return fee</span>
          <span className="font-medium text-ink">{returnFee}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-[#d5c7b5] flex items-center justify-between">
        <span className="text-xs font-semibold text-ink">Total refund</span>
        <span className="text-lg sm:text-xl font-bold text-ink">{totalRefund}</span>
      </div>

      {children}
    </div>
  );
}
