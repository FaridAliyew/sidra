export const IDENTITY_DRAFT_KEY = "sidra-identity-draft-v1";
export const MAX_ID_FILE_SIZE = 10 * 1024 * 1024;

export const identityCountries = [
  { code: "TR", name: "Türkiye" },
  { code: "AZ", name: "Azerbaijan" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
] as const;

export type IdentityData = {
  idCountry: string;
  idType: "national" | "passport" | "license";
  fullName: string;
  birthDate: string;
  nationality: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
};

export function emptyIdentity(): IdentityData {
  return {
    idCountry: "TR", idType: "national", fullName: "", birthDate: "",
    nationality: "TR", address: "", city: "", postalCode: "", country: "TR",
  };
}

export function parseIdentityDraft(raw: string): IdentityData {
  const result = emptyIdentity();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    const data = parsed as Record<string, unknown>;
    for (const field of ["fullName", "birthDate", "address", "city", "postalCode"] as const) {
      if (typeof data[field] === "string") result[field] = data[field];
    }
    for (const field of ["idCountry", "nationality", "country"] as const) {
      if (identityCountries.some((country) => country.code === data[field])) result[field] = data[field] as string;
    }
    if (data.idType === "national" || data.idType === "passport" || data.idType === "license") result.idType = data.idType;
    return result;
  } catch {
    return result;
  }
}

export function validateIdFile(file: { size: number; type: string; name: string }): string {
  if (file.size <= 0) return "This file is empty. Please choose another file.";
  if (file.size > MAX_ID_FILE_SIZE) return "The file is too large. Please choose a file under 10 MB.";
  const extensions: Record<string, RegExp> = {
    "image/jpeg": /\.jpe?g$/i,
    "image/png": /\.png$/i,
    "application/pdf": /\.pdf$/i,
  };
  const extension = extensions[file.type];
  if (!extension?.test(file.name)) return "Please choose a JPG, PNG or PDF file.";
  return "";
}

export function namesMatch(first: string, second: string): boolean {
  const normalize = (value: string) => value.trim().normalize("NFKC").toLocaleLowerCase("tr").replace(/\s+/g, " ");
  return Boolean(first.trim() && second.trim()) && normalize(first) === normalize(second);
}
