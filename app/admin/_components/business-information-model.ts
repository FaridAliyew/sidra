export const DRAFT_KEY = "sidra-business-information-v1";
export const PREFILL_KEY = "sidra-business-prefill-v1";

export const activities = [
  { id: "gold", title: "Gold jewellery retail / processed-gold retail", requirement: "KTBS Required", icon: "gold" },
  { id: "silver", title: "Silver-only retail", requirement: "KTBS Not Required", icon: "silver" },
  { id: "wholesale", title: "Wholesale only / manufacturing only", requirement: "KTBS Not Required", icon: "wholesale" },
  { id: "mixed", title: "Mixed / Other", requirement: "Manual Review", icon: "mixed" },
] as const;

export const phoneCountries = [
  { code: "TR", label: "+90", name: "Türkiye", length: 10, placeholder: "532 123 45 67" },
  { code: "AZ", label: "+994", name: "Azerbaijan", length: 9, placeholder: "50 123 45 67" },
  { code: "GB", label: "+44", name: "United Kingdom", length: 10, placeholder: "7400 123456" },
  { code: "US", label: "+1", name: "United States", length: 10, placeholder: "202 555 0123" },
] as const;

export type Branch = { key: string; id: string; name: string; address: string; ktbsNumber: string };
export type BusinessData = {
  legalName: string;
  tradeName: string;
  mersis: string;
  email: string;
  address: string;
  phone: string;
  country: string;
  kep: string;
  representative: string;
  activity: (typeof activities)[number]["id"];
  branches: Branch[];
};

export function emptyBusiness(): BusinessData {
  return {
    legalName: "", tradeName: "", mersis: "", email: "", address: "", phone: "",
    country: "TR", kep: "", representative: "", activity: "gold",
    branches: [{ key: "main", id: "", name: "", address: "", ktbsNumber: "" }],
  };
}

export function parseBusinessDraft(raw: string): BusinessData {
  const fallback = emptyBusiness();
  if (!raw) return fallback;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return fallback;
    const values = data as Record<string, unknown>;
    const textFields = ["legalName", "tradeName", "mersis", "email", "address", "phone", "kep", "representative"] as const;
    for (const field of textFields) {
      if (typeof values[field] === "string") fallback[field] = values[field];
    }
    if (phoneCountries.some((item) => item.code === values.country)) fallback.country = values.country as string;
    if (activities.some((item) => item.id === values.activity)) fallback.activity = values.activity as BusinessData["activity"];
    if (Array.isArray(values.branches) && values.branches.length > 0) {
      const keys = new Set<string>();
      const valid = values.branches.slice(0, 20).filter((item): item is Branch => {
        if (!item || typeof item !== "object") return false;
        if (!["key", "id", "name", "address", "ktbsNumber"].every((key) => typeof item[key] === "string")) return false;
        if (!item.key || keys.has(item.key)) return false;
        keys.add(item.key);
        return true;
      });
      if (valid.length) fallback.branches = valid;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function hasDuplicateBranchIds(branches: Branch[]): boolean {
  const ids = branches.map((branch) => branch.id.trim().toLowerCase()).filter(Boolean);
  return new Set(ids).size !== ids.length;
}