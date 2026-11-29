import type { Prefs } from "@/components/account/profile/types";

const BASE_URL = "/api/sidra";

function getAuthHeaders(withJsonContentType = true): HeadersInit {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("accessToken") || localStorage.getItem("token") || ""
      : "";

  return {
    ...(withJsonContentType ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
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

export async function fetchProfileAndPreferences(fallback: Prefs): Promise<Prefs> {
  const [profileRes, notifRes] = await Promise.allSettled([
    fetch(`${BASE_URL}/api/v1/profile`, {
      method: "GET",
      headers: getAuthHeaders(true),
      cache: "no-store",
    }).then(parseResponse),
    fetch(`${BASE_URL}/api/v1/profile/notifications`, {
      method: "GET",
      headers: getAuthHeaders(true),
      cache: "no-store",
    }).then(parseResponse),
  ]);

  let next: Prefs = { ...fallback };

  if (profileRes.status === "fulfilled" && profileRes.value) {
    const raw = profileRes.value?.data ?? profileRes.value;
    const fullName =
      raw?.fullName ??
      ([raw?.firstName, raw?.lastName].filter(Boolean).join(" ") || fallback.profile.fullName);

    next = {
      ...next,
      profile: {
        fullName,
        email: raw?.email ?? fallback.profile.email,
        phone: raw?.phone ?? raw?.phoneNumber ?? fallback.profile.phone,
        dob: raw?.dob ?? raw?.dateOfBirth ?? raw?.birthDate ?? fallback.profile.dob,
      },
      region: {
        language: raw?.language ?? raw?.region?.language ?? fallback.region.language,
        country: raw?.country ?? raw?.region?.country ?? fallback.region.country,
        currency: raw?.currency ?? raw?.region?.currency ?? fallback.region.currency,
      },
      personal: {
        ringSize: raw?.ringSize ?? raw?.personal?.ringSize ?? fallback.personal.ringSize,
        necklace: raw?.necklace ?? raw?.necklaceLength ?? raw?.personal?.necklace ?? fallback.personal.necklace,
        engraving: raw?.engraving ?? raw?.personal?.engraving ?? fallback.personal.engraving,
      },
      interests: Array.isArray(raw?.interests) ? raw.interests : fallback.interests,
      materials: Array.isArray(raw?.materials) ? raw.materials : fallback.materials,
      gemstones: Array.isArray(raw?.gemstones) ? raw.gemstones : fallback.gemstones,
      styles: Array.isArray(raw?.styles) ? raw.styles : fallback.styles,
      shopping: {
        recentlyViewed: raw?.recentlyViewed ?? raw?.shopping?.recentlyViewed ?? fallback.shopping.recentlyViewed,
        rememberSizes: raw?.rememberSizes ?? raw?.shopping?.rememberSizes ?? fallback.shopping.rememberSizes,
        recommendations: raw?.recommendations ?? raw?.shopping?.recommendations ?? fallback.shopping.recommendations,
      },
    };
  } else if (profileRes.status === "rejected" && notifRes.status === "rejected") {
    throw profileRes.reason;
  }

  if (notifRes.status === "fulfilled" && notifRes.value) {
    const n = notifRes.value?.data ?? notifRes.value;
    next = {
      ...next,
      comms: {
        offers: Boolean(n?.offers ?? n?.marketingEmails ?? n?.emailOffers ?? fallback.comms.offers),
        arrivals: Boolean(n?.arrivals ?? n?.newArrivals ?? fallback.comms.arrivals),
        priceDrops: Boolean(n?.priceDrops ?? n?.wishlistPriceDrops ?? fallback.comms.priceDrops),
        brands: Boolean(n?.brands ?? n?.brandUpdates ?? fallback.comms.brands),
      },
    };
  }

  return next;
}

export async function saveProfileAndPreferences(prefs: Prefs): Promise<{ message: string }> {
  const nameParts = prefs.profile.fullName.trim().split(/\s+/);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ");

  const userRequestPayload = {
    fullName: prefs.profile.fullName.trim(),
    firstName,
    lastName,
    email: prefs.profile.email.trim(),
    phone: prefs.profile.phone.trim(),
    phoneNumber: prefs.profile.phone.trim(),
    dob: prefs.profile.dob || null,
    dateOfBirth: prefs.profile.dob || null,
    language: prefs.region.language,
    country: prefs.region.country,
    currency: prefs.region.currency,
    ringSize: prefs.personal.ringSize,
    necklace: prefs.personal.necklace,
    engraving: prefs.personal.engraving,
    interests: prefs.interests,
    materials: prefs.materials,
    gemstones: prefs.gemstones,
    styles: prefs.styles,
    shopping: prefs.shopping,
  };

  const formData = new FormData();
  formData.append(
    "request",
    new Blob([JSON.stringify(userRequestPayload)], { type: "application/json" })
  );

  const notifPayload = {
    offers: prefs.comms.offers,
    marketingEmails: prefs.comms.offers,
    arrivals: prefs.comms.arrivals,
    newArrivals: prefs.comms.arrivals,
    priceDrops: prefs.comms.priceDrops,
    wishlistPriceDrops: prefs.comms.priceDrops,
    brands: prefs.comms.brands,
    brandUpdates: prefs.comms.brands,
  };

  const [userRes, notifRes] = await Promise.all([
    fetch(`${BASE_URL}/api/v1/user`, {
      method: "PUT",
      headers: getAuthHeaders(false),
      body: formData,
    }).then(parseResponse),
    fetch(`${BASE_URL}/api/v1/profile/notifications`, {
      method: "PUT",
      headers: getAuthHeaders(true),
      body: JSON.stringify(notifPayload),
    }).then(parseResponse),
  ]);

  return {
    message:
      userRes?.message ||
      notifRes?.message ||
      "Your profile and preferences have been saved.",
  };
}