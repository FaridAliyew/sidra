export const PAYOUT_DRAFT_KEY = "sidra-payout-draft-v1";
export const IDENTITY_READY_KEY = "sidra-identity-details-ready-v1";

export const bankCountries = [
  { code: "TR", name: "Türkiye", ibanLength: 26 },
  { code: "AZ", name: "Azerbaijan", ibanLength: 28 },
  { code: "GB", name: "United Kingdom", ibanLength: 22 },
  { code: "US", name: "United States", ibanLength: 0 },
] as const;

export const payoutCurrencies = [
  { code: "EUR", label: "EUR (€)" },
  { code: "USD", label: "USD ($)" },
  { code: "TRY", label: "TRY (₺)" },
  { code: "AZN", label: "AZN (₼)" },
  { code: "GBP", label: "GBP (£)" },
] as const;

export type PayoutData = {
  country: string;
  holder: string;
  accountType: "business" | "sole-trader";
  bank: string;
  accountNumber: string;
  swift: string;
  currency: string;
  schedule: "weekly" | "monthly";
  nickname: string;
  method: "document" | "deposit";
};

export function emptyPayout(): PayoutData {
  return {
    country: "TR", holder: "", accountType: "business", bank: "", accountNumber: "",
    swift: "", currency: "EUR", schedule: "weekly", nickname: "", method: "document",
  };
}

export function parsePayoutDraft(raw: string): PayoutData {
  const result = emptyPayout();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    const data = parsed as Record<string, unknown>;
    for (const field of ["holder", "bank", "accountNumber", "swift", "nickname"] as const) {
      if (typeof data[field] === "string") result[field] = data[field];
    }
    if (bankCountries.some((country) => country.code === data.country)) result.country = data.country as string;
    if (payoutCurrencies.some((currency) => currency.code === data.currency)) result.currency = data.currency as string;
    if (data.accountType === "business" || data.accountType === "sole-trader") result.accountType = data.accountType;
    if (data.schedule === "weekly" || data.schedule === "monthly") result.schedule = data.schedule;
    if (data.method === "document" || data.method === "deposit") result.method = data.method;
    return result;
  } catch {
    return result;
  }
}

export function normalizeAccountNumber(value: string): string {
  return value.replace(/\s/g, "").toUpperCase();
}

export function validateAccountNumber(value: string, country: string): string {
  const normalized = normalizeAccountNumber(value);
  const selected = bankCountries.find((item) => item.code === country);
  if (!selected) return "Please select a supported bank country.";
  if (!selected.ibanLength) {
    return /^[0-9]{4,17}$/.test(normalized) ? "" : "Enter an account number containing 4–17 digits.";
  }
  if (normalized.length !== selected.ibanLength || !/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(normalized) || !normalized.startsWith(country)) {
    return `Enter a valid ${selected.ibanLength}-character IBAN beginning with ${country}.`;
  }
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  let remainder = 0;
  for (const character of rearranged) {
    const digits = /[A-Z]/.test(character) ? String(character.charCodeAt(0) - 55) : character;
    for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder === 1 ? "" : "The IBAN checksum is invalid. Please check the account number.";
}

export function validSwift(value: string, country: string): boolean {
  const normalized = value.trim().toUpperCase();
  return /^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/.test(normalized) && normalized.slice(4, 6) === country;
}

export function holderNamesMatch(first: string, second: string): boolean {
  const normalize = (name: string) => name.trim().normalize("NFKC").toLocaleLowerCase("tr").replace(/\s+/g, " ");
  return Boolean(first.trim() && second.trim()) && normalize(first) === normalize(second);
}
