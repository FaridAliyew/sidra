const BASE_URL = "/api/sidra";

const TOKEN_KEYS = [
  "accessToken",
  "access_token",
  "token",
  "authToken",
  "jwt",
  "sidra_token",
];

export function getStoredAuthToken(): string {
  if (typeof window === "undefined") return "";
  for (const key of TOKEN_KEYS) {
    const val = window.localStorage.getItem(key) || window.sessionStorage.getItem(key);
    if (val && val.trim()) {
      return val.replace(/^Bearer\s+/i, "").trim();
    }
  }
  return "";
}

export function saveAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  const clean = token.replace(/^Bearer\s+/i, "").trim();
  if (!clean) return;
  window.localStorage.setItem("sidra_token", clean);
  window.localStorage.setItem("accessToken", clean);
}

export interface SubmitReturnReasonInput {
  returnId: string;
  orderId: string;
  itemIds: string[];
  reason: string;
  note: string;
  tokenOverride?: string;
}

export async function submitReturnReason(
  input: SubmitReturnReasonInput,
): Promise<{ message: string; data: unknown }> {
  const cleanToken = (input.tokenOverride || getStoredAuthToken())
    .replace(/^Bearer\s+/i, "")
    .trim();

  if (!cleanToken) {
    throw new Error("Bearer token is required to authenticate this request.");
  }

  if (input.tokenOverride) {
    saveAuthToken(cleanToken);
  }

  const payload = {
    orderId: input.orderId,
    itemIds: input.itemIds,
    reason: input.reason,
    note: input.note.trim(),
  };

  const res = await fetch(
    `${BASE_URL}/api/v1/returns/${encodeURIComponent(input.returnId.trim())}/reason`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify(payload),
    },
  );

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const message =
      (typeof data === "object" && data && (data.message || data.error || data.detail)) ||
      `Request failed (${res.status}). Please check your token or return ID.`;
    throw new Error(message);
  }

  return {
    message:
      (typeof data === "object" && data && data.message) ||
      "Return reason and note submitted successfully.",
    data,
  };
}