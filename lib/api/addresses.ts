import type { Address, AddressFormValues } from "@/components/account/addresses/types";
import { getCountry } from "@/components/account/addresses/data";

const BASE_URL = "/api/sidra";

function getAuthHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("accessToken") || localStorage.getItem("token") || ""
      : "";

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeAddress(raw: any): Address {
  return {
    id: String(raw?.id ?? raw?.addressId ?? `addr-${Date.now()}`),
    fullName: raw?.fullName ?? raw?.recipientName ?? raw?.name ?? "",
    countryCode: raw?.countryCode ?? raw?.country ?? "TR",
    street: raw?.street ?? raw?.addressLine1 ?? raw?.address ?? "",
    apartment: raw?.apartment ?? raw?.addressLine2 ?? undefined,
    city: raw?.city ?? "",
    state: raw?.state ?? raw?.region ?? raw?.province ?? "",
    postalCode: raw?.postalCode ?? raw?.zipCode ?? raw?.postal_code ?? "",
    phone: raw?.phone ?? raw?.phoneNumber ?? "",
    shipping: raw?.shipping === "express" ? "express" : "standard",
    billingSameAsDelivery: Boolean(raw?.billingSameAsDelivery ?? raw?.billingSame ?? true),
  };
}

function toPayload(values: AddressFormValues) {
  const country = getCountry(values.countryCode);
  return {
    fullName: values.fullName.trim(),
    recipientName: values.fullName.trim(),
    countryCode: values.countryCode,
    street: values.street.trim(),
    apartment: values.apartment.trim() || null,
    city: values.city.trim(),
    state: values.state.trim(),
    postalCode: values.postalCode.trim(),
    phone: `${country.dial} ${values.phoneLocal.trim()}`.trim(),
    isDefault: values.setDefault,
    default: values.setDefault,
    billingSameAsDelivery: values.billingSame,
  };
}

async function parseResponse(res: Response) {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg =
      (typeof data === "object" && data && (data.message || data.error || data.detail)) ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return data;
}

export async function fetchAddresses(): Promise<{ addresses: Address[]; defaultId?: string }> {
  const res = await fetch(`${BASE_URL}/api/v1/user/addresses`, {
    method: "GET",
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  const data = await parseResponse(res);

  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.content)
      ? data.content
      : Array.isArray(data?.addresses)
        ? data.addresses
        : Array.isArray(data?.data)
          ? data.data
          : [];

  const addresses = list.map(normalizeAddress);
  const foundDefault = list.find((x: any) => x?.isDefault || x?.default);
  return {
    addresses,
    defaultId: foundDefault ? String(foundDefault.id ?? foundDefault.addressId) : addresses[0]?.id,
  };
}

export async function createAddress(values: AddressFormValues): Promise<{ address: Address; message: string }> {
  const res = await fetch(`${BASE_URL}/api/v1/user/addresses`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(toPayload(values)),
  });
  const data = await parseResponse(res);
  const raw = data?.data && typeof data.data === "object" && !Array.isArray(data.data) ? data.data : data;

  return {
    address: normalizeAddress({ ...toPayload(values), ...raw }),
    message: data?.message || "Address saved successfully.",
  };
}

export async function updateAddress(id: string, values: AddressFormValues): Promise<{ address: Address; message: string }> {
  const res = await fetch(`${BASE_URL}/api/v1/user/addresses/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(toPayload(values)),
  });
  const data = await parseResponse(res);
  const raw = data?.data && typeof data.data === "object" && !Array.isArray(data.data) ? data.data : data;

  return {
    address: normalizeAddress({ id, ...toPayload(values), ...raw }),
    message: data?.message || "Address updated successfully.",
  };
}

export async function deleteAddress(id: string): Promise<{ message: string }> {
  const res = await fetch(`${BASE_URL}/api/v1/user/addresses/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  const data = await parseResponse(res);
  return {
    message: data?.message || "Address removed successfully.",
  };
}