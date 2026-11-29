"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ORDERS } from "@/components/account/orders/data";
import { StatusBadge } from "@/components/account/orders/StatusBadge";
import { getStoredAuthToken, submitReturnReason } from "@/lib/api/returns";

const RETURN_REASONS = [
  { value: "WRONG_SIZE", label: "Wrong ring / bracelet / chain size" },
  { value: "NOT_AS_DESCRIBED", label: "Item differs from description or photos" },
  { value: "DAMAGED_OR_DEFECTIVE", label: "Arrived damaged or has a defect" },
  { value: "CHANGED_MIND", label: "No longer needed / changed mind" },
  { value: "OTHER", label: "Other reason" },
] as const;

const card =
  "rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(60,40,20,.04)] sm:p-5";
const btnBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50";
const btnDark = `${btnBase} border-ink bg-ink text-white hover:bg-ink/85`;
const btnLight = `${btnBase} border-ink/80 bg-white text-ink hover:bg-sand`;

export default function StartReturnPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const orderId = params?.id ?? "";

  const order = ORDERS.find((o) => String(o.id) === String(orderId)) ?? ORDERS[0];

  const [returnId, setReturnId] = useState(orderId || "1");
  const [bearerToken, setBearerToken] = useState(() => getStoredAuthToken());
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(
    order?.items[0] ? [String(order.items[0].id)] : [],
  );
  const [reason, setReason] = useState<string>(RETURN_REASONS[0].value);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const toggleItem = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!returnId.trim()) {
      setErrorMsg("Please enter a valid Return ID.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitReturnReason({
        returnId,
        orderId: order?.id ?? orderId,
        itemIds: selectedItemIds,
        reason,
        note,
        tokenOverride: bearerToken,
      });
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Network error occurred while submitting the return request.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href={order ? `/account/orders/${order.id}` : "/account/orders"}
            className="text-xs text-muted underline underline-offset-2 hover:text-ink"
          >
            ← Back to order
          </Link>
          <h1 className="mt-1 font-serif text-2xl text-ink sm:text-3xl">
            Start a Return
          </h1>
        </div>
        {order && <StatusBadge status={order.status} />}
      </div>

      {order && (
        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-sm">
            <span className="font-semibold text-ink">Order #{order.id}</span>
            <span className="text-xs text-muted">
              {order.items.length} {order.items.length === 1 ? "item" : "items"}
            </span>
          </div>

          <ul className="mt-3 divide-y divide-line">
            {order.items.map((item) => {
              const idStr = String(item.id);
              const checked = selectedItemIds.includes(idStr);
              return (
                <li key={idStr} className="flex items-center gap-3 py-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleItem(idStr)}
                    aria-label={`Select ${item.name}`}
                    className="size-4 accent-ink"
                  />
                  <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                    <img
                      src={item.image}
                      alt={`${item.brand} ${item.name}`}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-serif text-[13px] text-ink">{item.brand}</p>
                    <p className="truncate font-serif text-[13px] text-ink">
                      {item.name}
                    </p>
                    <p className="text-muted">{item.variant}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <form onSubmit={handleSubmit} className={`${card} space-y-4`}>
        <div>
          <label
            htmlFor="bearer-token"
            className="block text-sm font-medium text-ink"
          >
            Bearer Token (for API test)
          </label>
          <input
            id="bearer-token"
            type="password"
            value={bearerToken}
            onChange={(e) => {
              setBearerToken(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Paste JWT token here..."
            className="mt-1.5 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
          <p className="mt-1 text-xs text-muted">
            Saved locally in browser so you do not have to paste it every time.
          </p>
        </div>

        <div>
          <label
            htmlFor="return-id"
            className="block text-sm font-medium text-ink"
          >
            Return ID
          </label>
          <input
            id="return-id"
            type="text"
            value={returnId}
            onChange={(e) => {
              setReturnId(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="e.g. 101"
            className="mt-1.5 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
          <p className="mt-1 text-xs text-muted">
            Sends via /api/sidra/api/v1/returns/{"{returnId}"}/reason with Bearer token.
          </p>
        </div>

        <div>
          <label
            htmlFor="return-reason"
            className="block text-sm font-medium text-ink"
          >
            Return reason
          </label>
          <select
            id="return-reason"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setErrorMsg(null);
            }}
            className="mt-1.5 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none"
          >
            {RETURN_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="return-note"
            className="block text-sm font-medium text-ink"
          >
            Additional note
          </label>
          <textarea
            id="return-note"
            rows={4}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Add details about your return request..."
            className="mt-1.5 w-full rounded-lg border border-line bg-white p-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            {errorMsg}
          </p>
        )}

        {successMsg && (
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
          >
            {successMsg}
          </p>
        )}

        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <button type="submit" disabled={submitting} className={`${btnDark} flex-1`}>
            {submitting ? "Submitting..." : "Submit Return Reason"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className={btnLight}
          >
            Cancel
          </button>
        </div>
      </form>
    </main>
  );
}