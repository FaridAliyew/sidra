import { BackendProduct } from "./types";

const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export interface BackendCartItem {
  id?: number;
  productId: number;
  productName?: string;
  imageUrl?: string;
  color?: string;
  size?: string;
  goldKarat?: string;
  quantity: number;
  unitPrice?: number;
  originalPrice?: number;
  discountedPrice?: number;
  totalPrice?: number;
  availableQuantity?: number;
}

export interface BackendUserCart {
  items: BackendCartItem[];
  totalPrice: number;
  subtotal: number;
  discount: number;
  promoCode: string | null;
  payableTotal: number;
}

export interface AddJewelryCartItemPayload {
  productId: number;
  quantity: number;
  ringSize?: string;
  goldKarat?: string;
  color?: string;
}

export interface PromoCodeResponse {
  success: boolean;
  message?: string;
  data?: BackendUserCart;
  error?: string;
}

export interface ShippingQuoteRequestPayload {
  fulfillmentType: "COURIER" | "BOUTIQUE";
  shippingMethodCode?: string;
  address?: {
    country?: string;
    city?: string;
    region?: string;
    street?: string;
    postalCode?: string;
  };
  boutiqueId?: number;
}

export interface ShippingQuoteResponseData {
  shippingMethodCode?: string;
  shippingMethodName?: string;
  fulfillmentType?: string;
  currency?: string;
  zone?: string;
  deliveryFee?: number;
  subtotal?: number;
  discount?: number;
  taxAmount?: number;
  payableTotal?: number;
}

// 1. Get current cart for user
export async function fetchCartApi(token: string): Promise<{ success: boolean; cart?: BackendUserCart; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/cart`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return { success: false, error: `Status ${res.status}` };
    }

    const data: BackendUserCart = await res.json();
    return { success: true, cart: data };
  } catch (err: any) {
    console.error("fetchCartApi network error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 2. Add item to cart
export async function addToCartApi(
  payload: AddJewelryCartItemPayload,
  token: string
): Promise<{ success: boolean; data?: any; error?: string; status?: number }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/cart/items`, {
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
      return {
        success: false,
        status: res.status,
        error: json?.message || `Error ${res.status}`,
      };
    }

    return { success: true, data: json };
  } catch (err: any) {
    console.error("addToCartApi network error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 3. Update line item
export async function updateCartItemApi(
  itemId: number,
  payload: { quantity: number; color?: string; size?: string; ringSize?: string; goldKarat?: string },
  token: string
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/cart/items/${itemId}`, {
      method: "PATCH",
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

    return { success: true, data: json };
  } catch (err: any) {
    console.error("updateCartItemApi network error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 4. Delete item from cart (DELETE /api/v1/cart?productId=...&color=...&size=...)
export async function removeCartItemApi(
  productId: number,
  color: string,
  size?: string,
  token?: string
): Promise<{ success: boolean; error?: string }> {
  if (!token) return { success: false, error: "No token" };

  try {
    const query = new URLSearchParams({
      productId: String(productId),
      color: color || "",
    });
    if (size) query.set("size", size);

    const res = await fetch(`${USER_API}/api/v1/cart?${query.toString()}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      const json = await res.json().catch(() => null);
      return { success: false, error: json?.message || `Error ${res.status}` };
    }

    return { success: true };
  } catch (err: any) {
    console.error("removeCartItemApi network error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 5. Apply Promo Code (POST /api/v1/cart/promo)
export async function applyPromoCodeApi(
  code: string,
  token?: string
): Promise<PromoCodeResponse> {
  if (!token) {
    // If guest user without token, simulate demo promo code
    if (code.trim().toUpperCase() === "WELCOME10") {
      return {
        success: true,
        message: "Promo code applied",
        data: {
          items: [],
          totalPrice: 0,
          subtotal: 0,
          discount: 10,
          promoCode: "WELCOME10",
          payableTotal: 0,
        },
      };
    }
    return { success: false, error: "Invalid promo code" };
  }

  try {
    const res = await fetch(`${USER_API}/api/v1/cart/promo`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ code: code.trim().toUpperCase() }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || json?.error) {
      return {
        success: false,
        error: json?.message || "Invalid or expired promo code",
      };
    }

    return {
      success: true,
      message: json?.message || "Promo code applied",
      data: json?.data,
    };
  } catch (err: any) {
    console.error("applyPromoCodeApi network error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 6. Remove Promo Code (DELETE /api/v1/cart/promo)
export async function removePromoCodeApi(
  token?: string
): Promise<{ success: boolean; data?: BackendUserCart; error?: string }> {
  if (!token) {
    return { success: true };
  }

  try {
    const res = await fetch(`${USER_API}/api/v1/cart/promo`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return { success: false, error: json?.message || `Error ${res.status}` };
    }

    return { success: true, data: json?.data };
  } catch (err: any) {
    console.error("removePromoCodeApi network error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}

// 7. Quote Delivery Fee (POST /api/v1/shipping/quote)
export async function quoteShippingApi(
  payload: ShippingQuoteRequestPayload,
  token?: string
): Promise<{ success: boolean; data?: ShippingQuoteResponseData; error?: string }> {
  if (!token) return { success: false, error: "No token" };

  try {
    const res = await fetch(`${USER_API}/api/v1/shipping/quote`, {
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

    return { success: true, data: json };
  } catch (err: any) {
    console.error("quoteShippingApi network error:", err);
    return { success: false, error: err.message || "Network error" };
  }
}
