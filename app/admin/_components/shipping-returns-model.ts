export const SHIPPING_DRAFT_KEY = "sidra-shipping-returns-v1";
export const DOCUMENTS_READY_KEY = "sidra-jewellery-details-ready-v1";

export const shippingCarriers = [
  { id: "yurtici", title: "Yurtiçi Kargo" },
  { id: "aras", title: "Aras Kargo" },
  { id: "ups", title: "UPS" },
  { id: "dhl", title: "DHL" },
] as const;

export const rateTypes = [
  { id: "flat", title: "Flat rate shipping", description: "Same shipping fee per order" },
  { id: "free", title: "Free shipping", description: "Offer free shipping to all orders" },
  { id: "order", title: "Order value based", description: "Different rates based on order value" },
  { id: "weight", title: "Weight based", description: "Rates based on package weight" },
  { id: "carrier", title: "Carrier calculated", description: "Real-time rates from shipping providers" },
] as const;

export type ZoneId = "TR" | "EU" | "GB" | "WORLD";
export type CarrierId = (typeof shippingCarriers)[number]["id"];
export type RateBand = { from: string; fee: string };
export type ShippingZone = {
  id: ZoneId; name: string; currency: string; enabled: boolean; carrier: string;
  minDays: number; maxDays: number; fee: string; freeThreshold: string;
  orderBands: RateBand[]; weightBands: RateBand[];
};
export type ShippingAddress = { name: string; address: string; country: string };
export type ShippingData = {
  fulfillment: ShippingAddress;
  returnAddress: ShippingAddress;
  returnSame: boolean;
  zones: ShippingZone[];
  rateType: (typeof rateTypes)[number]["id"];
  processing: "1-2" | "2-3" | "3-5" | "5-7";
  carriers: CarrierId[];
  tracking: boolean;
  safeguards: { insured: boolean; signature: boolean; packaging: boolean; tracking: boolean };
  returnDays: 7 | 14 | 30 | 60;
  returnCost: "buyer" | "seller";
  restocking: 0 | 10 | 15 | 20;
  allowReturns: boolean;
  customFinalSale: boolean;
  trackedReturns: boolean;
  highValueReview: boolean;
  policy: string;
  policyReviewed: boolean;
};

export function emptyShipping(): ShippingData {
  const regionDefaults = [
    { id: "TR" as const, name: "Türkiye", currency: "TRY", carrier: "yurtici", minDays: 1, maxDays: 3, fee: "80", freeThreshold: "2000" },
    { id: "EU" as const, name: "European Union", currency: "EUR", carrier: "dhl", minDays: 3, maxDays: 7, fee: "15", freeThreshold: "500" },
    { id: "GB" as const, name: "United Kingdom", currency: "GBP", carrier: "dhl", minDays: 4, maxDays: 8, fee: "15", freeThreshold: "500" },
    { id: "WORLD" as const, name: "Rest of World", currency: "USD", carrier: "ups", minDays: 5, maxDays: 14, fee: "25", freeThreshold: "800" },
  ];
  return {
    fulfillment: { name: "", address: "", country: "TR" },
    returnAddress: { name: "", address: "", country: "TR" },
    returnSame: true,
    zones: regionDefaults.map((zone) => ({ ...zone, enabled: true, orderBands: [{ from: "0", fee: zone.fee }, { from: zone.freeThreshold, fee: "0" }], weightBands: [{ from: "0", fee: zone.fee }, { from: "1", fee: String(Number(zone.fee) * 1.5) }] })),
    rateType: "flat", processing: "1-2", carriers: ["yurtici", "aras", "ups", "dhl"], tracking: true,
    safeguards: { insured: true, signature: true, packaging: true, tracking: true },
    returnDays: 14, returnCost: "buyer", restocking: 20, allowReturns: true,
    customFinalSale: true, trackedReturns: true, highValueReview: true, policy: "", policyReviewed: false,
  };
}

export function parseShippingDraft(raw: string): ShippingData {
  const result = emptyShipping();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    const data = parsed as Record<string, unknown>;
    for (const field of ["returnSame", "tracking", "allowReturns", "customFinalSale", "trackedReturns", "highValueReview", "policyReviewed"] as const) {
      if (typeof data[field] === "boolean") result[field] = data[field];
    }
    if (typeof data.policy === "string") result.policy = data.policy;
    if (rateTypes.some((type) => type.id === data.rateType)) result.rateType = data.rateType as ShippingData["rateType"];
    if (["1-2", "2-3", "3-5", "5-7"].includes(String(data.processing))) result.processing = data.processing as ShippingData["processing"];
    if (typeof data.returnDays === "number" && [7, 14, 30, 60].includes(data.returnDays)) result.returnDays = data.returnDays as ShippingData["returnDays"];
    if (typeof data.restocking === "number" && [0, 10, 15, 20].includes(data.restocking)) result.restocking = data.restocking as ShippingData["restocking"];
    if (data.returnCost === "buyer" || data.returnCost === "seller") result.returnCost = data.returnCost;
    if (Array.isArray(data.carriers)) result.carriers = shippingCarriers.filter((carrier) => (data.carriers as unknown[]).includes(carrier.id)).map((carrier) => carrier.id);
    for (const field of ["fulfillment", "returnAddress"] as const) {
      const address = data[field];
      if (address && typeof address === "object" && !Array.isArray(address)) {
        for (const key of ["name", "address", "country"] as const) {
          const value = (address as Record<string, unknown>)[key];
          if (typeof value === "string") result[field][key] = value;
        }
      }
    }
    if (data.safeguards && typeof data.safeguards === "object") {
      for (const key of ["insured", "signature", "packaging", "tracking"] as const) {
        const value = (data.safeguards as Record<string, unknown>)[key];
        if (typeof value === "boolean") result.safeguards[key] = value;
      }
    }
    if (Array.isArray(data.zones)) {
      result.zones = result.zones.map((zone) => {
        const saved = (data.zones as unknown[]).find((item) => item && typeof item === "object" && (item as Record<string, unknown>).id === zone.id) as Record<string, unknown> | undefined;
        if (!saved) return zone;
        const next = { ...zone };
        if (typeof saved.enabled === "boolean") next.enabled = saved.enabled;
        for (const key of ["fee", "freeThreshold", "carrier"] as const) if (typeof saved[key] === "string") next[key] = saved[key];
        for (const key of ["minDays", "maxDays"] as const) if (typeof saved[key] === "number" && Number.isFinite(saved[key])) next[key] = saved[key];
        for (const key of ["orderBands", "weightBands"] as const) {
          if (Array.isArray(saved[key])) {
            const bands = (saved[key] as unknown[]).filter((item): item is RateBand => Boolean(item && typeof item === "object" && typeof (item as RateBand).from === "string" && typeof (item as RateBand).fee === "string")).slice(0, 10);
            if (bands.length) next[key] = bands;
          }
        }
        return next;
      });
    }
    return result;
  } catch {
    return result;
  }
}

export function validAddress(address: ShippingAddress): boolean {
  return Boolean(address.name.trim() && address.address.trim() && ["TR", "AZ", "GB", "US"].includes(address.country));
}

export function effectiveReturnAddress(data: ShippingData): ShippingAddress {
  return data.returnSame ? data.fulfillment : data.returnAddress;
}

export function numericAmount(value: string): boolean {
  return /^\d+(?:\.\d{1,2})?$/.test(value.trim()) && Number.isFinite(Number(value)) && Number(value) >= 0;
}

export function validBands(bands: RateBand[]): boolean {
  return bands.length > 0 && bands.every((band, index) => numericAmount(band.from) && numericAmount(band.fee) && (index === 0 ? Number(band.from) === 0 : Number(band.from) > Number(bands[index - 1].from)));
}

export function shippingIssues(data: ShippingData): string[] {
  const issues: string[] = [];
  if (!validAddress(data.fulfillment)) issues.push("Complete your fulfillment location.");
  const active = data.zones.filter((zone) => zone.enabled);
  if (!active.length) issues.push("Select at least one shipping zone.");
  if (!data.carriers.length) issues.push("Select at least one shipping carrier.");
  if (data.rateType === "carrier") issues.push("Carrier-calculated rates need a connected provider. Select another rate type until that service is available.");
  if (data.safeguards.tracking && !data.tracking) issues.push("Enable tracking numbers when tracking is required.");
  for (const zone of active) {
    if (!data.carriers.includes(zone.carrier as CarrierId)) issues.push(`Select an active carrier for ${zone.name}.`);
    if (!Number.isInteger(zone.minDays) || !Number.isInteger(zone.maxDays) || zone.minDays < 1 || zone.maxDays < zone.minDays || zone.maxDays > 90) issues.push(`Check the delivery estimate for ${zone.name}.`);
    if (data.rateType === "flat" && !numericAmount(zone.fee)) issues.push(`Enter a valid shipping fee for ${zone.name}.`);
    if (zone.freeThreshold && !numericAmount(zone.freeThreshold)) issues.push(`Enter a valid free-shipping threshold for ${zone.name}.`);
    if (data.rateType === "order" && !validBands(zone.orderBands)) issues.push(`Check the order-value rates for ${zone.name}. Start at 0 and use increasing thresholds.`);
    if (data.rateType === "weight" && !validBands(zone.weightBands)) issues.push(`Check the weight-based rates for ${zone.name}. Start at 0 and use increasing thresholds.`);
  }
  return issues;
}

export function generatedReturnPolicy(data: ShippingData): string {
  if (data.policy.trim()) return data.policy.trim();
  const lines = [data.allowReturns ? `We accept returns for non-defective items within ${data.returnDays} days of delivery. Items must be unused, in original condition and packaging.` : "Returns for non-defective items are not accepted."];
  if (data.customFinalSale) lines.push("Custom, personalized and engraved items are final sale.");
  lines.push(data.returnCost === "buyer" ? "The buyer pays return shipping." : "The seller pays return shipping.");
  if (data.restocking) lines.push(`A ${data.restocking}% restocking fee may apply if an item is not returned in its original condition.`);
  if (data.trackedReturns) lines.push("A tracking number is required for returns.");
  if (data.highValueReview) lines.push("High-value returns require manual review.");
  lines.push("Refunds are processed within 5–7 business days after we receive and inspect the returned item.");
  return lines.join(" ");
}

export function returnIssues(data: ShippingData): string[] {
  const issues: string[] = [];
  if (!validAddress(effectiveReturnAddress(data))) issues.push("Complete your return address.");
  if (!data.policyReviewed) issues.push("Review and save your return and refund policy.");
  return issues;
}

export function formatMoney(value: string | number, currency: string): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value) || 0);
}

export function zoneRateSummary(zone: ShippingZone, type: ShippingData["rateType"]): string {
  if (type === "free") return "Free";
  if (type === "carrier") return "At checkout";
  if (type === "flat") return formatMoney(zone.fee, zone.currency);
  const bands = type === "order" ? zone.orderBands : zone.weightBands;
  return `From ${formatMoney(Math.min(...bands.map((band) => Number(band.fee))), zone.currency)}`;
}
