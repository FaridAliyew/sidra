import React from "react";
import {
  ReturnBoxIcon,
  CreditCardIcon,
  GlobeIcon,
  ShieldCheckIcon,
} from "@/components/Icons";

export function StartReturnTrustBar() {
  return (
    <div className="border-t border-line/60 pt-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-ink">
        <div className="flex items-center gap-2.5">
          <ReturnBoxIcon className="w-4 h-4 text-ink" />
          <div>
            <p className="font-semibold text-xs">Easy Returns</p>
            <p className="text-[11px] text-muted">Hassle-free within 30 days</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <CreditCardIcon className="w-4 h-4 text-ink" />
          <div>
            <p className="font-semibold text-xs">Secure Payments</p>
            <p className="text-[11px] text-muted">Your information is encrypted</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <GlobeIcon className="w-4 h-4 text-ink" />
          <div>
            <p className="font-semibold text-xs">Global Delivery</p>
            <p className="text-[11px] text-muted">To 100+ countries</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <ShieldCheckIcon className="w-4 h-4 text-ink" />
          <div>
            <p className="font-semibold text-xs">Authenticity Guaranteed</p>
            <p className="text-[11px] text-muted">Every piece is verified</p>
          </div>
        </div>
      </div>
    </div>
  );
}
