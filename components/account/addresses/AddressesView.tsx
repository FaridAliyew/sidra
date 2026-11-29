"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Address, AddressFormValues } from "./types";
import { DEFAULT_ID, getCountry, INITIAL_ADDRESSES } from "./data";
import { AddressCard } from "./AddressCard";
import { AddNewAddressModal } from "./AddNewAddressModal";
import { ArrowRight, TrustStrip } from "./parts";
import { ChevronRightIcon, InfoIcon, PlusIcon, ShieldIcon } from "./icons";
import { createAddress, deleteAddress, fetchAddresses, updateAddress } from "@/lib/api/addresses";

type ModalState = { open: false } | { open: true; address?: Address };

export function AddressesView({ initial = INITIAL_ADDRESSES, initialDefaultId = DEFAULT_ID }: { initial?: Address[]; initialDefaultId?: string }) {
  const [addresses, setAddresses] = useState<Address[]>(initial);
  const [defaultId, setDefaultId] = useState(initialDefaultId);
  const [billingId, setBillingId] = useState<string | null>(null);
  const [billingOpen, setBillingOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>({ open: false });

  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchAddresses();
        if (!active) return;
        if (res.addresses.length > 0) {
          setAddresses(res.addresses);
          if (res.defaultId) setDefaultId(res.defaultId);
        }
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Could not load addresses from server.",
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const defaultAddress = addresses.find((a) => a.id === defaultId);
  const saved = addresses.filter((a) => a.id !== defaultId);
  const billingAddress = billingId && billingId !== defaultId ? addresses.find((a) => a.id === billingId) : undefined;

  const handleSave = async (values: AddressFormValues) => {
    const editing = modal.open ? modal.address : undefined;
    const country = getCountry(values.countryCode);

    if (editing) {
      const { address: updated, message } = await updateAddress(editing.id, values);
      const normalized: Address = {
        ...updated,
        id: updated.id || editing.id,
        shipping: editing.shipping ?? "standard",
        phone: updated.phone || `${country.dial} ${values.phoneLocal.trim()}`,
      };
      setAddresses((prev) => prev.map((a) => (a.id === editing.id ? normalized : a)));
      if (values.setDefault) setDefaultId(normalized.id);
      setFeedback({ type: "success", text: message });
    } else {
      const { address: created, message } = await createAddress(values);
      const normalized: Address = {
        ...created,
        shipping: "standard",
        phone: created.phone || `${country.dial} ${values.phoneLocal.trim()}`,
      };
      setAddresses((prev) => [...prev, normalized]);
      if (values.setDefault) setDefaultId(normalized.id);
      setFeedback({ type: "success", text: message });
    }

    setModal({ open: false });
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    setFeedback(null);
    try {
      const { message } = await deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      if (billingId === id) setBillingId(null);
      setFeedback({ type: "success", text: message });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to remove address.",
      });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
            feedback.type === "success"
              ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
              : "border-[#B3261E]/40 bg-[#B3261E]/10 text-[#B3261E]"
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="ml-3 font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        {loading && <span className="text-xs text-muted">Loading addresses...</span>}
        <button type="button" onClick={() => setModal({ open: true })}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-6 text-sm font-medium text-white hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:ml-auto lg:w-auto">
          <PlusIcon width={16} height={16} /> Add New Address
        </button>
      </div>

      {defaultAddress && (
        <section aria-labelledby="default-title" className="space-y-3">
          <h2 id="default-title" className="font-serif text-lg text-ink">Default Delivery Address</h2>
          <AddressCard address={defaultAddress} isDefault
            onEdit={() => setModal({ open: true, address: defaultAddress })}
            onSetBilling={() => setBillingId(null)} />
        </section>
      )}

      <section aria-labelledby="saved-title" className="space-y-3">
        <h2 id="saved-title" className="font-serif text-lg text-ink">Saved Addresses</h2>
        {saved.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-white/60 p-8 text-center text-sm text-muted">
            You have no other saved addresses yet.
          </p>
        ) : (
          saved.map((a) => (
            <AddressCard key={a.id} address={a}
              onEdit={() => setModal({ open: true, address: a })}
              onSetDefault={() => setDefaultId(a.id)}
              onRemove={removingId === a.id ? undefined : () => handleRemove(a.id)} />
          ))
        )}
      </section>

      <section aria-labelledby="billing-title" className="rounded-xl border border-line bg-white/80 p-4 sm:p-5">
        <h2 id="billing-title" className="mb-3 font-serif text-lg text-ink">Billing Address</h2>
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sand text-ink"><ShieldIcon /></span>
          <div className="min-w-0 flex-1 text-xs">
            <p className="text-sm font-semibold text-ink">
              {billingAddress ? billingAddress.fullName : "Same as default delivery address"}
            </p>
            <p className="text-muted">
              {billingAddress
                ? `${billingAddress.street}, ${billingAddress.city}, ${getCountry(billingAddress.countryCode).name}`
                : "Your billing address is the same as your default delivery address."}
            </p>
          </div>
          <button type="button" aria-expanded={billingOpen} onClick={() => setBillingOpen((o) => !o)}
            className="hidden h-9 items-center rounded-md border border-ink/80 bg-white px-5 text-sm text-ink hover:bg-sand sm:inline-flex">
            Change
          </button>
          <button type="button" aria-label="Change billing address" aria-expanded={billingOpen} onClick={() => setBillingOpen((o) => !o)}
            className="sm:hidden"><ChevronRightIcon /></button>
        </div>

        {billingOpen && (
          <fieldset className="mt-4 space-y-2 border-t border-line pt-4">
            <legend className="sr-only">Choose billing address</legend>
            {[{ id: null as string | null, label: "Same as default delivery address" },
              ...addresses.filter((a) => a.id !== defaultId).map((a) => ({ id: a.id as string | null, label: `${a.fullName} — ${a.street}, ${a.city}` }))]
              .map((o) => (
                <label key={o.id ?? "same"} className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                  <input type="radio" name="billing" checked={(billingAddress?.id ?? null) === o.id}
                    onChange={() => { setBillingId(o.id); setBillingOpen(false); }} className="size-4 accent-ink" />
                  {o.label}
                </label>
              ))}
          </fieldset>
        )}
      </section>

      <p className="flex items-start gap-3 rounded-xl border border-line bg-sand/50 px-4 py-3 text-xs text-muted">
        <InfoIcon width={16} height={16} className="mt-0.5 shrink-0 text-ink" />
        You can select your saved addresses during checkout for a faster and easier purchase experience.
      </p>

      <section aria-labelledby="promo-title"
        className="relative hidden min-h-[150px] items-center overflow-hidden rounded-xl bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] p-6 sm:flex lg:p-8">
        <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right opacity-80" />
        <div className="relative max-w-sm">
          <h2 id="promo-title" className="font-serif text-2xl leading-tight text-ink">Timeless Jewellery,<br />Closer to You</h2>
          <p className="mt-1 text-xs text-ink/80">Discover exceptional pieces from trusted brands and sellers.</p>
          <Link href="/collections"
            className="mt-3 inline-flex h-9 items-center gap-2 rounded-md bg-ink px-4 text-xs font-medium text-white hover:bg-ink/85">
            Explore Collections <ArrowRight />
          </Link>
        </div>
      </section>

      <TrustStrip />

      {modal.open && (
        <AddNewAddressModal
          key={modal.address?.id ?? "new"}
          address={modal.address}
          isDefault={modal.address?.id === defaultId}
          onClose={() => setModal({ open: false })}
          onSave={handleSave} />
      )}
    </div>
  );
}