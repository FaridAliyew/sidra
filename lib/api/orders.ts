import type { Order, OrderItem, OrderStatus } from "@/components/account/orders/types";
import type { OrderDetails } from "@/components/account/orders/details-data";
import type { TrackEvent, TrackingView } from "@/components/account/orders/track-data";
import type { CancellationStatus } from "@/components/account/orders/cancellation-status-data";
import ring from "@/app/images/account/ring.jpg";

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

function normalizeStatus(rawStatus: unknown): OrderStatus {
  const s = String(rawStatus ?? "").toLowerCase();
  if (s.includes("ship")) return "shipped";
  if (s.includes("deliver")) return "delivered";
  if (s.includes("return") || s.includes("refund")) return "returned";
  if (s.includes("cancel")) return "cancelled";
  return "processing";
}

function normalizeOrder(raw: any, fallbackList: Order[]): Order {
  const id = String(raw?.id ?? raw?.orderId ?? raw?.orderNumber ?? "");
  const fallback = fallbackList.find((o) => o.id === id);
  const status = normalizeStatus(raw?.status ?? raw?.orderStatus ?? fallback?.status);

  const rawItems = Array.isArray(raw?.items)
    ? raw.items
    : Array.isArray(raw?.orderItems)
      ? raw.orderItems
      : [];

  const items: OrderItem[] =
    rawItems.length > 0
      ? rawItems.map((it: any, idx: number) => ({
          id: String(it?.id ?? it?.productId ?? idx + 1),
          brand: it?.brand ?? it?.brandName ?? "Sidra",
          name: it?.name ?? it?.productName ?? it?.title ?? "Jewellery Item",
          variant: it?.variant ?? it?.variantLabel ?? it?.attributesText ?? "18K Gold",
          quantity: Number(it?.quantity ?? it?.qty ?? 1),
          image: it?.image ?? it?.imageUrl ?? it?.thumbnail ?? fallback?.items?.[idx]?.image ?? ring.src,
        }))
      : fallback?.items ?? [];

  return {
    id: id || fallback?.id || `SID-${Date.now()}`,
    placedOn: raw?.placedOn ?? raw?.createdAt ?? raw?.orderDate ?? fallback?.placedOn ?? new Date().toISOString().slice(0, 10),
    status,
    dateLabel: raw?.dateLabel ?? fallback?.dateLabel ?? "Order status date",
    dateValue: raw?.dateValue ?? raw?.estimatedDelivery ?? raw?.deliveredAt ?? fallback?.dateValue ?? "Pending",
    total: Number(raw?.total ?? raw?.totalAmount ?? raw?.grandTotal ?? fallback?.total ?? 0),
    currency: String(raw?.currency ?? fallback?.currency ?? "USD"),
    items,
  };
}

export async function fetchOrdersList(fallback: Order[]): Promise<{ orders: Order[]; message: string }> {
  const res = await fetch(`${BASE_URL}/api/v1/orders`, {
    method: "GET",
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  const data = await parseResponse(res);

  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data?.content)
      ? data.content
      : Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data?.data)
          ? data.data
          : [];

  return {
    orders: rawList.map((row: any) => normalizeOrder(row, fallback)),
    message: data?.message || "Orders loaded from server.",
  };
}

export async function fetchOrderDetailsById(
  orderId: string,
  fallback: OrderDetails,
): Promise<{ order: OrderDetails; message: string }> {
  const res = await fetch(`${BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  const data = await parseResponse(res);
  const raw = data?.data && typeof data.data === "object" && !Array.isArray(data.data) ? data.data : data;

  if (!raw || typeof raw !== "object") {
    return { order: fallback, message: data?.message || "Order details loaded." };
  }

  const normalized = normalizeOrder(raw, []);
  const rawItems = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw?.orderItems) ? raw.orderItems : null;

  const merged: OrderDetails = {
    ...fallback,
    id: normalized.id || fallback.id,
    status: normalized.status,
    expectedDelivery: raw?.expectedDelivery ?? normalized.dateValue ?? fallback.expectedDelivery,
    items: rawItems
      ? rawItems.map((it: any, idx: number) => ({
          id: String(it?.id ?? it?.productId ?? idx + 1),
          brand: it?.brand ?? it?.brandName ?? "Sidra",
          name: it?.name ?? it?.productName ?? it?.title ?? "Jewellery Item",
          attributes: Array.isArray(it?.attributes)
            ? it.attributes
            : [it?.variant].filter(Boolean),
          quantity: Number(it?.quantity ?? it?.qty ?? 1),
          price: Number(it?.price ?? it?.unitPrice ?? 0),
          image: it?.image ?? it?.imageUrl ?? it?.thumbnail ?? ring.src,
        }))
      : fallback.items,
    summary: {
      subtotal: Number(raw?.subtotal ?? raw?.summary?.subtotal ?? fallback.summary.subtotal),
      shipping: Number(raw?.shipping ?? raw?.shippingFee ?? raw?.summary?.shipping ?? fallback.summary.shipping),
      taxes: Number(raw?.taxes ?? raw?.tax ?? raw?.summary?.taxes ?? fallback.summary.taxes),
      total: Number(raw?.total ?? raw?.totalAmount ?? raw?.summary?.total ?? normalized.total ?? fallback.summary.total),
    },
  };

  return {
    order: merged,
    message: data?.message || "Order details loaded from server.",
  };
}

export async function fetchTrackingByOrderId(
  orderId: string,
  fallback: TrackingView,
): Promise<{ tracking: TrackingView; message: string }> {
  const endpoints = [
    `${BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}/track`,
    `${BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}`,
  ];

  let lastError: unknown = null;
  let data: any = null;

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      if (res.status === 404 && url !== endpoints[endpoints.length - 1]) {
        continue;
      }
      data = await parseResponse(res);
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (lastError) {
    throw lastError;
  }

  const raw =
    data?.tracking && typeof data.tracking === "object"
      ? data.tracking
      : data?.data && typeof data.data === "object" && !Array.isArray(data.data)
        ? data.data
        : data;

  if (!raw || typeof raw !== "object") {
    return { tracking: fallback, message: data?.message || "Tracking info loaded." };
  }

  const rawEvents: TrackEvent[] = Array.isArray(raw?.events)
    ? raw.events.map((ev: any) => ({
        date: ev?.date,
        time: ev?.time,
        location: ev?.location,
        title: ev?.title ?? ev?.status ?? "Update",
        description: ev?.description ?? ev?.message ?? "",
        done: Boolean(ev?.done ?? ev?.completed ?? true),
      }))
    : fallback.events;

  const rawSteps = Array.isArray(raw?.steps)
    ? raw.steps.map((st: any) => ({
        label: st?.label ?? st?.title ?? st?.status ?? "Step",
        date: st?.date,
        time: st?.time,
      }))
    : fallback.steps;

  const currentStep =
    typeof raw?.currentStep === "number"
      ? raw.currentStep
      : typeof raw?.stepIndex === "number"
        ? raw.stepIndex
        : fallback.currentStep;

  const carrier = {
    name: raw?.carrier?.name ?? raw?.carrierName ?? fallback.carrier.name,
    trackingNumber:
      raw?.carrier?.trackingNumber ?? raw?.trackingNumber ?? fallback.carrier.trackingNumber,
    url: raw?.carrier?.url ?? raw?.trackingUrl ?? fallback.carrier.url,
  };

  return {
    tracking: {
      ...fallback,
      steps: rawSteps,
      currentStep,
      events: rawEvents,
      carrier,
    },
    message: data?.message || "Tracking details loaded from server.",
  };
}

export interface CancelOrderPayload {
  items: string[];
  reason: string;
  note?: string;
}

export async function submitOrderCancellation(
  orderId: string,
  payload: CancelOrderPayload,
): Promise<{ message: string; data: unknown }> {
  const res = await fetch(`${BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseResponse(res);
  return {
    message:
      (typeof data === "object" && data && (data.message || data.detail)) ||
      "Cancellation request submitted.",
    data,
  };
}

export async function fetchCancellationStatus(
  orderId: string,
  fallback: CancellationStatus,
): Promise<{ status: CancellationStatus; message: string }> {
  const res = await fetch(`${BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "GET",
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  const data = await parseResponse(res);
  const raw = data?.data && typeof data.data === "object" ? data.data : data;

  return {
    status: {
      requestedOn: raw?.requestedOn ?? raw?.createdAt ?? fallback.requestedOn,
      requestedShort: raw?.requestedShort ?? fallback.requestedShort,
      response: raw?.response ?? raw?.expectedResponse ?? fallback.response,
    },
    message: data?.message || "Cancellation status loaded from server.",
  };
}