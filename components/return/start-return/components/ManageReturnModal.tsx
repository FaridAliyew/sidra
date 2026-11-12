import React from "react";
import { ChevronRightIcon } from "@/components/Icons";

interface ManageReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  returnId?: string;
}

export function ManageReturnModal({
  isOpen,
  onClose,
  returnId = "RET-219804",
}: ManageReturnModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
      <div className="w-full max-w-md rounded-sm bg-cream-50 border border-line p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-line/60 pb-3">
          <h3 className="font-serif text-lg text-ink font-normal">
            Manage Return #{returnId}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-muted hover:text-ink cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="text-xs text-muted leading-relaxed">
          You can adjust pickup details, request modifications, or cancel this return request if it has not yet completed inspection.
        </p>

        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={() => {
              alert("Courier pickup rescheduling is open until 2 hours prior to arrival.");
              onClose();
            }}
            className="w-full text-left text-xs font-medium py-2.5 px-3 rounded-sm bg-white border border-line/70 hover:bg-cream-100 flex items-center justify-between transition-colors"
          >
            <span>Change Pickup Date / Slot</span>
            <ChevronRightIcon className="w-3.5 h-3.5 text-muted" />
          </button>

          <button
            type="button"
            onClick={() => {
              alert("Connecting to SIDRA concierge support...");
              onClose();
            }}
            className="w-full text-left text-xs font-medium py-2.5 px-3 rounded-sm bg-white border border-line/70 hover:bg-cream-100 flex items-center justify-between transition-colors"
          >
            <span>Contact Dedicated Concierge</span>
            <ChevronRightIcon className="w-3.5 h-3.5 text-muted" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (confirm("Are you sure you want to cancel this return?")) {
                alert(`Your return request #${returnId} has been cancelled.`);
                onClose();
              }
            }}
            className="w-full text-left text-xs font-medium py-2.5 px-3 rounded-sm bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 flex items-center justify-between transition-colors"
          >
            <span>Cancel Return Request</span>
            <ChevronRightIcon className="w-3.5 h-3.5 text-rose-400" />
          </button>
        </div>

        <div className="pt-2 text-right">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-ink px-4 py-2 rounded-sm border border-line bg-white hover:bg-cream-100 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
