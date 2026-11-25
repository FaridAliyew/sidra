const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export interface UserAddress {
  id: number;
  addressType?: "HOME" | "OFFICE" | string;
  title?: string;
  recipientName?: string;
  phoneNumber?: string;
  city: string;
  district?: string;
  region?: string;
  street: string;
  building?: string;
  apartment?: string;
  postalCode?: string;
  deliveryNotes?: string;
  defaultAddress?: boolean;
}

export interface CreateAddressPayload {
  addressType: "HOME" | "OFFICE";
  city: string;
  district?: string;
  region?: string;
  street: string;
  building?: string;
  apartment?: string;
  postalCode?: string;
  deliveryNotes?: string;
  defaultAddress?: boolean;
}

export interface CreateOrderPayload {
  fulfillmentType: "COURIER" | "BOUTIQUE";
  shippingMethodCode?: string;
  address?: {
    city: string;
    region?: string;
    street: string;
    postalCode?: string;
    finCode?: string;
  };
  boutiqueId?: number;
  paymentMethod?: string;
  deliveryNote?: string;
  idempotencyKey?: string;
}

export interface OrderPlacementResult {
  orderId: number;
  orderNumber: string;
  userId?: number;
  status: string;
  fulfillmentType: string;
  shippingMethodCode?: string;
  shippingMethodName?: string;
  deliveryAddress?: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  items?: any[];
}

export interface PaymentInvoiceResult {
  orderId?: number;
  orderNumber: string;
  invoiceUuid?: string;
  paymentUrl?: string;
  amount?: number;
  currency?: string;
  paymentStatus?: string;
  orderStatus?: string;
  approveUrl?: string;
  cancelUrl?: string;
  declineUrl?: string;
}

// 1. Fetch saved addresses for the authenticated user
export async function fetchUserAddressesApi(
  token: string
): Promise<{ success: boolean; addresses: UserAddress[]; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/user/addresses`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      // Fallback to /api/v1/account/addresses
      const fallbackRes = await fetch(`${USER_API}/api/v1/account/addresses`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });
      if (fallbackRes.ok) {
        const data = await fallbackRes.json();
        return { success: true, addresses: Array.isArray(data) ? data : [] };
      }
      return { success: false, addresses: [], error: `Status ${res.status}` };
    }

    const data = await res.json();
    return { success: true, addresses: Array.isArray(data) ? data : [] };
  } catch (err: any) {
    console.error("fetchUserAddressesApi error:", err);
    return { success: false, addresses: [], error: err.message || "Network error" };
  }
}

// 2. Save a new delivery address
export async function createUserAddressApi(
  payload: CreateAddressPayload,
  token: string
): Promise<{ success: boolean; address?: UserAddress; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/user/addresses`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      // Try fallback to /api/v1/account/addresses
      const fallbackRes = await fetch(`${USER_API}/api/v1/account/addresses`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const fallbackJson = await fallbackRes.json().catch(() => null);
      if (fallbackRes.ok) {
        return { success: true, address: fallbackJson };
      }
      return { success: false, error: json?.message || fallbackJson?.message || `Error ${res.status}` };
    }

    return { success: true, address: json };
  } catch (err: any) {
    console.error("createUserAddressApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 3. Delete an address
export async function deleteUserAddressApi(
  addressId: number,
  token: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/user/addresses/${addressId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      return { success: false, error: `Error ${res.status}` };
    }

    return { success: true };
  } catch (err: any) {
    console.error("deleteUserAddressApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 4. Create Order (Place an order)
export async function createOrderApi(
  payload: CreateOrderPayload,
  token: string
): Promise<{ success: boolean; order?: OrderPlacementResult; error?: string }> {
  try {
    const idempotencyKey = payload.idempotencyKey || `sidra-ord-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const res = await fetch(`${USER_API}/api/v1/order/create`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        ...payload,
        idempotencyKey,
      }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return { success: false, error: json?.message || `Order creation failed (${res.status})` };
    }

    return { success: true, order: json };
  } catch (err: any) {
    console.error("createOrderApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 5. Create Payment Invoice
export async function createPaymentInvoiceApi(
  orderNumber: string,
  token: string
): Promise<{ success: boolean; invoice?: PaymentInvoiceResult; error?: string }> {
  try {
    const idempotencyKey = `sidra-inv-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const res = await fetch(`${USER_API}/api/v1/payment/invoice`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        orderNumber,
        idempotencyKey,
      }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return { success: false, error: json?.message || `Payment invoice failed (${res.status})` };
    }

    return { success: true, invoice: json };
  } catch (err: any) {
    console.error("createPaymentInvoiceApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 6. Fetch Order Details by ID
export async function fetchOrderByIdApi(
  orderId: number | string,
  token: string
): Promise<{ success: boolean; order?: any; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return { success: false, error: `Error ${res.status}` };
    }

    const data = await res.json();
    return { success: true, order: data };
  } catch (err: any) {
    console.error("fetchOrderByIdApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

export interface ShippingTariff {
  code: string;
  zone: string;
  method: string;
  feeAmount: number;
  currency: string;
  feeLabel: string;
  minBusinessDays: number;
  maxBusinessDays: number;
  timeframe: string;
  insured: boolean;
  coverageAmount?: number;
  coverageCurrency?: string;
}

export interface ShippingPolicyData {
  title: string;
  summary: string;
  insuranceSummary: string;
  tariffs: ShippingTariff[];
  terms?: { code: string; title: string; body: string }[];
}

// 7. Fetch Shipping Policy & Real Tariffs (GET /api/v1/trust/shipping-policy)
export async function fetchShippingPolicyApi(): Promise<{
  success: boolean;
  policy?: ShippingPolicyData;
  error?: string;
}> {
  try {
    const res = await fetch(`${USER_API}/api/v1/trust/shipping-policy`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return { success: false, error: `Error ${res.status}` };
    }

    const data: ShippingPolicyData = await res.json();
    return { success: true, policy: data };
  } catch (err: any) {
    console.error("fetchShippingPolicyApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

export interface SavedPaymentMethod {
  id: number;
  cardHolderName: string;
  brand: "VISA" | "MASTERCARD" | "AMEX" | "MAESTRO" | string;
  maskedNumber: string;
  last4: string;
  expiryMonth?: number;
  expiryYear?: number;
  defaultMethod?: boolean;
}

export interface SavePaymentMethodPayload {
  cardHolderName: string;
  brand: "VISA" | "MASTERCARD" | "AMEX" | "MAESTRO";
  maskedNumber: string;
  expiryMonth?: number;
  expiryYear?: number;
  expiry?: string;
  gatewayToken: string;
  defaultMethod?: boolean;
}

// 8. Fetch saved payment methods (GET /api/v1/account/payment-methods)
export async function fetchPaymentMethodsApi(
  token: string
): Promise<{ success: boolean; methods: SavedPaymentMethod[]; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/account/payment-methods`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return { success: false, methods: [], error: `Error ${res.status}` };
    }

    const data = await res.json();
    return { success: true, methods: Array.isArray(data) ? data : [] };
  } catch (err: any) {
    console.error("fetchPaymentMethodsApi error:", err);
    return { success: false, methods: [], error: err.message || "Network error" };
  }
}

// 9. Save a masked payment method (POST /api/v1/account/payment-methods)
export async function savePaymentMethodApi(
  payload: SavePaymentMethodPayload,
  token: string
): Promise<{ success: boolean; method?: SavedPaymentMethod; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/account/payment-methods`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: json?.message || `Error ${res.status}` };
    }

    return { success: true, method: json };
  } catch (err: any) {
    console.error("savePaymentMethodApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

export interface PaymentStatusResult {
  orderNumber?: string;
  invoiceUuid?: string;
  paymentStatus?: string;
  orderStatus?: string;
  message?: string;
  failureReason?: string;
}

// 10. Check payment status by orderNumber or invoiceUuid
export async function checkPaymentStatusApi(
  params: { orderNumber?: string; invoiceUuid?: string },
  token?: string
): Promise<{ success: boolean; status?: PaymentStatusResult; error?: string }> {
  try {
    const endpoint = params.invoiceUuid
      ? `${USER_API}/api/v1/payment/invoice/${encodeURIComponent(params.invoiceUuid)}/status`
      : params.orderNumber
      ? `${USER_API}/api/v1/payment/orders/${encodeURIComponent(params.orderNumber)}/status`
      : null;

    if (!endpoint) return { success: false, error: "Missing orderNumber or invoiceUuid" };

    const headers: Record<string, string> = { Accept: "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(endpoint, { headers, cache: "no-store" });
    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return { success: false, error: json?.message || `Error ${res.status}` };
    }

    return { success: true, status: json };
  } catch (err: any) {
    console.error("checkPaymentStatusApi error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}
