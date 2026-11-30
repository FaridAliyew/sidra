"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  createAccountAddressApi,
  deleteAccountAddressApi,
  fetchAccountAddressesApi,
  setDefaultAccountAddressApi,
  updateAccountAddressApi,
  type AccountAddressDto,
  type AccountAddressPayload,
} from "@/lib/api/account";
import type { Address, AddressFormValues } from "./types";
import { getCountry } from "./data";
import { AddressCard } from "./AddressCard";
import { AddNewAddressModal } from "./AddNewAddressModal";
import { ArrowRight, TrustStrip } from "./parts";
import { ChevronRightIcon, InfoIcon, PlusIcon, ShieldIcon } from "./icons";

type ModalState = { open: false } | { open: true; address?: Address };

function mapDtoToAddress(dto: AccountAddressDto, fallbackName = "Saved Address"): Address {
  // deliveryNotes may store "fullName | phone | postalCode" when created from UI
  const parts = (dto.deliveryNotes || "").split(" | ").map((s) => s.trim());
  const fullName = parts[0] || `${dto.addressType || "HOME"} Address` || fallbackName;
  const phone = parts[1] || "";
  const postalCode = parts[2] || dto.building || "";

  return {
    id: String(dto.id),
    fullName,
    countryCode: "AZ",
    street: dto.street || "",
    building: dto.building || "",
    apartment: dto.apartment || undefined,
    city: dto.city || "",
    state: dto.district || "",
    postalCode,
    phone,
    shipping: "standard",
    billingSameAsDelivery: true,
  };
}

function mapFormToPayload(values: AddressFormValues): AccountAddressPayload {
  const country = getCountry(values.countryCode);
  const fullPhone = values.phoneLocal.trim()
    ? `${country.dial} ${values.phoneLocal.trim()}`
    : "";
  const notes = [values.fullName.trim(), fullPhone, values.postalCode.trim()]
    .filter(Boolean)
    .join(" | ");

  return {
    addressType: "HOME",
    city: values.city.trim(),
    district: values.state.trim(),
    street: values.street.trim(),
    building: values.building.trim(),
    apartment: values.apartment.trim() || undefined,
    deliveryNotes: notes || undefined,
    defaultAddress: values.setDefault,
  };
}

export function AddressesView() {
  const { currentUser, isReady } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [defaultId, setDefaultId] = useState<string>("");
  const [billingId, setBillingId] = useState<string | null>(null);
  const [billingOpen, setBillingOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>({ open: false });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const getToken = () =>
    currentUser?.accessToken ||
    (typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null);

  const loadAddresses = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setAddresses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    const res = await fetchAccountAddressesApi(token);
    if (res.ok && Array.isArray(res.data)) {
      const mapped = res.data.map((d) => mapDtoToAddress(d, currentUser?.fullName || "Address"));
      setAddresses(mapped);
      const def = res.data.find((d) => d.defaultAddress) || res.data[0];
      setDefaultId(def ? String(def.id) : "");
    } else if (!res.ok) {
      setErrorMsg(res.error || "Failed to load addresses.");
    }
    setLoading(false);
  }, [currentUser?.accessToken, currentUser?.fullName]);

  useEffect(() => {
    if (!isReady) return;
    loadAddresses();
  }, [isReady, loadAddresses]);

  const defaultAddress = addresses.find((a) => a.id === defaultId);
  const saved = addresses.filter((a) => a.id !== defaultId);
  const billingAddress =
    billingId && billingId !== defaultId ? addresses.find((a) => a.id === billingId) : undefined;

  const handleSave = async (values: AddressFormValues) => {
    const token = getToken();
    const editing = modal.open ? modal.address : undefined;
    const payload = mapFormToPayload(values);

    if (!token) {
      setErrorMsg("Please sign in to save addresses.");
      setModal({ open: false });
      return;
    }

    setErrorMsg(null);
    const res = editing
      ? await updateAccountAddressApi(token, editing.id, payload)
      : await createAccountAddressApi(token, payload);

    if (!res.ok) {
      setErrorMsg(res.error || "Could not save address.");
      return;
    }

    if (values.setDefault && res.data?.id) {
      await setDefaultAccountAddressApi(token, res.data.id);
    }

    setModal({ open: false });
    await loadAddresses();
  };

  const handleSetDefault = async (id: string) => {
    const token = getToken();
    if (!token) return;
    setErrorMsg(null);
    const res = await setDefaultAccountAddressApi(token, id);
    if (res.ok) {
      setDefaultId(id);
      await loadAddresses();
    } else {
      setErrorMsg(res.error || "Could not update default address.");
    }
  };

  const handleRemove = async (id: string) => {
    const token = getToken();
    if (!token) return;
    setErrorMsg(null);
    const res = await deleteAccountAddressApi(token, id);
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      if (billingId === id) setBillingId(null);
      if (defaultId === id) await loadAddresses();
    } else {
      setErrorMsg(res.error || "Could not remove address.");
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex">
        <button
          type="button"
          onClick={() => setModal({ open: true })}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-6 text-sm font-medium text-white hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:ml-auto lg:w-auto"
        >
          <PlusIcon width={16} height={16} /> Add New Address
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-32 animate-pulse rounded-xl bg-sand" />
          <div className="h-28 animate-pulse rounded-xl bg-sand" />
        </div>
      ) : (
        <>
          {defaultAddress && (
            <section aria-labelledby="default-title" className="space-y-3">
              <h2 id="default-title" className="font-serif text-lg text-ink">
                Default Delivery Address
              </h2>
              <AddressCard
                address={defaultAddress}
                isDefault
                onEdit={() => setModal({ open: true, address: defaultAddress })}
                onSetBilling={() => setBillingId(null)}
              />
            </section>
          )}

          <section aria-labelledby="saved-title" className="space-y-3">
            <h2 id="saved-title" className="font-serif text-lg text-ink">
              Saved Addresses
            </h2>
            {saved.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-white/60 p-8 text-center text-sm text-muted">
                {addresses.length === 0
                  ? "You have no saved addresses yet."
                  : "You have no other saved addresses yet."}
              </p>
            ) : (
              saved.map((a) => (
                <AddressCard
                  key={a.id}
                  address={a}
                  onEdit={() => setModal({ open: true, address: a })}
                  onSetDefault={() => handleSetDefault(a.id)}
                  onRemove={() => handleRemove(a.id)}
                />
              ))
            )}
          </section>
        </>
      )}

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
          <button
            type="button"
            aria-expanded={billingOpen}
            onClick={() => setBillingOpen((o) => !o)}
            className="hidden h-9 items-center rounded-md border border-ink/80 bg-white px-5 text-sm text-ink hover:bg-sand sm:inline-flex"
          >
            Change
          </button>
          <button
            type="button"
            aria-label="Change billing address"
            aria-expanded={billingOpen}
            onClick={() => setBillingOpen((o) => !o)}
            className="sm:hidden"
          >
            <ChevronRightIcon />
          </button>
        </div>

        {billingOpen && (
          <fieldset className="mt-4 space-y-2 border-t border-line pt-4">
            <legend className="sr-only">Choose billing address</legend>
            {[
              { id: null as string | null, label: "Same as default delivery address" },
              ...addresses
                .filter((a) => a.id !== defaultId)
                .map((a) => ({ id: a.id as string | null, label: `${a.fullName} — ${a.street}, ${a.city}` })),
            ].map((o) => (
              <label key={o.id ?? "same"} className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                <input
                  type="radio"
                  name="billing"
                  checked={(billingAddress?.id ?? null) === o.id}
                  onChange={() => {
                    setBillingId(o.id);
                    setBillingOpen(false);
                  }}
                  className="size-4 accent-ink"
                />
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

      <section
        aria-labelledby="promo-title"
        className="relative hidden min-h-[150px] items-center overflow-hidden rounded-xl bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] p-6 sm:flex lg:p-8"
      >
        <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right opacity-80" />
        <div className="relative max-w-sm">
          <h2 id="promo-title" className="font-serif text-2xl leading-tight text-ink">
            Timeless Jewellery,<br />Closer to You
          </h2>
          <p className="mt-1 text-xs text-ink/80">
            Discover exceptional pieces from trusted brands and sellers.
          </p>
          <Link
            href="/collections"
            className="mt-3 inline-flex h-9 items-center gap-2 rounded-md bg-ink px-4 text-xs font-medium text-white hover:bg-ink/85"
          >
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
          onSave={handleSave}
        />
      )}
    </div>
  );
}
