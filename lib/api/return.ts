/**
 * Return & Exchange API client
 * Connects to Sidra User API (https://user-api.sidra.gold)
 * OpenAPI Tag: Returns (RET-D01 to RET-D06)
 * Strict Real Backend Integration - No Fake Fallbacks
 */

const USER_API =
  process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export type ReturnReasonEnum =
  | "SIZE_MISMATCH"
  | "DEFECT"
  | "DAMAGED"
  | "WRONG_ITEM"
  | "NOT_AS_DESCRIBED"
  | "OTHER";

export type ReturnMethodEnum = "COURIER_PICKUP" | "BOUTIQUE_DROP_OFF";
export type TimeWindowEnum = "MORNING" | "AFTERNOON" | "EVENING";

export interface ReturnableItemDto {
  orderItemId: number;
  productId: number;
  productName: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
  eligible: boolean;
  ineligibilityReason?: string;
}

export interface ReturnDraftResponse {
  returnId: number | string;
  rmaNumber?: string;
  orderId: number;
  status: string;
  createdAt?: string;
}

export interface ReturnReasonPayload {
  reason: ReturnReasonEnum;
  note?: string;
}

export interface SelectReturnMethodPayload {
  method: ReturnMethodEnum;
  addressLine?: string;
  contactPhone?: string;
  boutiqueCode?: string;
  pickupDate?: string;
  timeWindow?: TimeWindowEnum;
}

export interface ScheduleCourierPayload {
  pickupDate: string;
  timeWindow: TimeWindowEnum;
  contactPhone: string;
  addressLine: string;
  note?: string;
}

export interface ReturnReviewResponse {
  returnId: number | string;
  rmaNumber?: string;
  status: string;
  itemsRefund: number;
  shippingFee: number;
  estimatedTotalRefund: number;
  pickupDate?: string;
  timeSlot?: string;
  method?: string;
}

export interface ReturnTrackingEvent {
  date: string;
  title: string;
  desc: string;
  active: boolean;
}

export interface ReturnTrackingResponse {
  returnId: number | string;
  rmaNumber?: string;
  orderNumber?: string;
  status: string;
  currentMilestone: number;
  estimatedRefundDate?: string;
  trackingNumber?: string;
  carrierName?: string;
  carrierTrackingUrl?: string;
  timeline?: ReturnTrackingEvent[];
}

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

export function getAuthHeader(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("sidra_access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseApiError(res: Response, fallback: string): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return `${fallback} (HTTP ${res.status})`;
    try {
      const json = JSON.parse(text);
      return json.message || json.details || json.error || `${fallback} (HTTP ${res.status})`;
    } catch {
      return text.slice(0, 200) || `${fallback} (HTTP ${res.status})`;
    }
  } catch {
    return `${fallback} (HTTP ${res.status})`;
  }
}

/**
 * RET-D01: Fetch returnable items for an order
 */
export async function fetchReturnableItemsApi(
  orderId: string | number
): Promise<ApiResult<ReturnableItemDto[]>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/orders/${orderId}/returnable-items`, {
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarıla bilən məhsulları gətirmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json();
    return { success: true, data: Array.isArray(data) ? data : data.items || [] };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D01: Create return draft (Select Items step)
 */
export async function createReturnDraftApi(payload: {
  orderId: number;
  items: { orderItemId: number; quantity: number }[];
  reason?: ReturnReasonEnum;
  note?: string;
}): Promise<ApiResult<ReturnDraftResponse>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns/draft`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarma qaralaması yaradılmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json();
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D02: Submit return reason (Reason step)
 */
export async function submitReturnReasonApi(
  returnId: string | number,
  payload: ReturnReasonPayload
): Promise<ApiResult<{ success: boolean }>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns/${returnId}/reason`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarma səbəbini qeyd etmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D02: Upload photo evidence (multipart/form-data)
 */
export async function uploadReturnEvidenceApi(
  returnId: string | number,
  file: File
): Promise<ApiResult<{ photoUrl?: string }>> {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${USER_API}/api/v1/returns/${returnId}/evidence`, {
      method: "POST",
      headers: {
        ...getAuthHeader(),
      },
      body: formData,
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Sübut şəklini yükləmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json().catch(() => ({}));
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D03: Select Return Method
 */
export async function selectReturnMethodApi(
  returnId: string | number,
  payload: SelectReturnMethodPayload
): Promise<ApiResult<{ success: boolean }>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns/${returnId}/method`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarma üsulunu təyin etmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D03: Schedule courier pickup
 */
export async function scheduleCourierApi(
  returnId: string | number,
  payload: ScheduleCourierPayload
): Promise<ApiResult<{ trackingNumber?: string }>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns/${returnId}/courier`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Kuryer təyin etmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json().catch(() => ({}));
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D04: Get return review summary
 */
export async function fetchReturnReviewApi(
  returnId: string | number
): Promise<ApiResult<ReturnReviewResponse>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns/${returnId}/review`, {
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarma xülasəsini gətirmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json();
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D05: Confirm return
 */
export async function confirmReturnApi(
  returnId: string | number
): Promise<ApiResult<{ returnId: string | number; rmaNumber?: string }>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns/${returnId}/confirm`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarmanı təsdiqləmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json().catch(() => ({ returnId }));
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-D06: Live tracking details for a return
 */
export async function fetchReturnTrackingApi(
  returnId: string | number
): Promise<ApiResult<ReturnTrackingResponse>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns/${returnId}/tracking`, {
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarma izləməsini gətirmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json();
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}

/**
 * RET-LIST: Get all returns for current user
 */
export async function fetchUserReturnsApi(): Promise<ApiResult<any[]>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/returns`, {
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
    });

    if (!res.ok) {
      const errMsg = await parseApiError(res, "Qaytarma müraciətlərini gətirmək mümkün olmadı");
      return { success: false, error: errMsg, statusCode: res.status };
    }

    const data = await res.json();
    return { success: true, data: Array.isArray(data) ? data : [] };
  } catch (err: any) {
    return { success: false, error: err?.message || "Şəbəkə xətası baş verdi" };
  }
}
