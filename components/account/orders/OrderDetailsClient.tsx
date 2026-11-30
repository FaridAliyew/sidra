"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchOrderByIdApi,
  fetchOrderTrackingApi,
  fetchUserOrdersApi,
  type LiveOrderTrackingDto,
  type UserOrderSummary,
} from "@/lib/api/account";
import type { OrderDetails } from "./details-data";
import { OrderDetailsView } from "./OrderDetailsView";
import { mapBackendOrderStatus } from "./OrdersView";

const DEFAULT_STEPS = [
  { label: "Order Placed" },
  { label: "Processing" },
  { label: "Packed" },
  { label: "Shipped" },
  { label: "Delivered" },
];

function buildOrderDetails(
  idParam: string,
  rawOrder: Record<string, any> | null,
  summaryOrder: UserOrderSummary | null,
  tracking: LiveOrderTrackingDto | null
): OrderDetails | null {
  const src = rawOrder || summaryOrder;
  if (!src) return null;

  const orderNumber = String(
    src.orderNumber || summaryOrder?.orderNumber || idParam
  );
  const status = mapBackendOrderStatus(
    tracking?.currentStage || src.status || summaryOrder?.status
  );

  const steps =
    tracking?.stages && tracking.stages.length > 0
      ? tracking.stages.slice(0, 5).map((s) => ({
          label: s.label || s.code || "Stage",
        }))
      : DEFAULT_STEPS;

  let currentStep = 0;
  if (tracking?.stages && tracking.stages.length > 0) {
    const idx = tracking.stages.findIndex((s) => s.current);
    if (idx >= 0) currentStep = Math.min(idx, steps.length - 1);
    else {
      const doneCount = tracking.stages.filter((s) => s.completed).length;
      currentStep = Math.min(Math.max(0, doneCount - 1), steps.length - 1);
    }
  } else {
    if (status === "processing") currentStep = 1;
    if (status === "shipped") currentStep = 3;
    if (status === "delivered") currentStep = 4;
  }

  const rawItems: any[] =
    (Array.isArray(rawOrder?.items) && rawOrder.items) ||
    (Array.isArray(summaryOrder?.items) && summaryOrder.items) ||
    [];

  const items = rawItems.map((it, idx) => ({
    id: String(it.productId || it.id || idx),
    brand: it.brand || src.boutiqueName || "Sidra",
    name: it.productName || it.name || "Jewellery Piece",
    attributes: [
      it.goldKarat,
      it.color,
      it.size ? `Size ${it.size}` : "",
    ].filter(Boolean),
    quantity: Number(it.quantity ?? 1),
    price: Number(it.lineTotal ?? it.price ?? 0),
    image: it.imageUrl || "/images/ring1.png",
  }));

  const addressText =
    src.deliveryAddress ||
    summaryOrder?.deliveryAddress ||
    "Delivery address on file";

  return {
    id: orderNumber,
    placedOn: src.orderDate || summaryOrder?.orderDate || new Date().toISOString().slice(0, 10),
    status,
    expectedDelivery:
      tracking?.currentLabel ||
      src.shippingMethodName ||
      summaryOrder?.shippingMethodName ||
      "Standard Delivery",
    steps,
    currentStep,
    items,
    address: {
      name: rawOrder?.recipientName || src.boutiqueName || "Delivery Address",
      lines: [addressText],
    },
    delivery: {
      method:
        tracking?.carrierName ||
        src.shippingMethodName ||
        summaryOrder?.shippingMethodName ||
        "Insured Courier",
      window: tracking?.trackingCode
        ? `Tracking: ${tracking.trackingCode}`
        : "Signature required upon delivery",
    },
    payment: {
      brand: rawOrder?.paymentMethodBrand || "Card",
      last4: rawOrder?.paymentLast4 || "••••",
    },
    summary: {
      subtotal: Number(src.subtotal ?? summaryOrder?.subtotal ?? 0),
      shipping: Number(src.deliveryFee ?? summaryOrder?.deliveryFee ?? 0),
      taxes: Number(rawOrder?.tax ?? 0),
      total: Number(src.total ?? summaryOrder?.total ?? 0),
    },
  };
}

export function OrderDetailsClient({ orderId }: { orderId: string }) {
  const { currentUser, isReady } = useAuth();
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isReady) return;
    const token =
      currentUser?.accessToken ||
      (typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null);

    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setErrorMsg(null);

      const [orderRes, trackingRes, listRes] = await Promise.all([
        fetchOrderByIdApi(token!, orderId),
        fetchOrderTrackingApi(token!, orderId),
        fetchUserOrdersApi(token!),
      ]);

      if (cancelled) return;

      const listOrders = listRes.ok && Array.isArray(listRes.data?.orders) ? listRes.data!.orders : [];
      const matchedSummary =
        listOrders.find(
          (o) =>
            String(o.orderId) === String(orderId) ||
            o.orderNumber === orderId
        ) || null;

      let rawOrder = orderRes.ok ? (orderRes.data ?? null) : null;
      let tracking = trackingRes.ok ? (trackingRes.data ?? null) : null;

      // If URL had orderNumber and /orders/{id} needed numeric orderId, retry with numericId
      if (!rawOrder && matchedSummary?.orderId && String(matchedSummary.orderId) !== String(orderId)) {
        const [retryOrder, retryTrack] = await Promise.all([
          fetchOrderByIdApi(token!, matchedSummary.orderId),
          fetchOrderTrackingApi(token!, matchedSummary.orderId),
        ]);
        if (cancelled) return;
        if (retryOrder.ok) rawOrder = retryOrder.data ?? null;
        if (retryTrack.ok) tracking = retryTrack.data ?? null;
      }

      const built = buildOrderDetails(orderId, rawOrder, matchedSummary, tracking);
      if (!built && !orderRes.ok) {
        setErrorMsg(orderRes.error || "Order not found.");
      }
      setDetails(built);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [isReady, currentUser?.accessToken, orderId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-xl bg-sand" />
        <div className="h-64 animate-pulse rounded-xl bg-sand" />
      </div>
    );
  }

  if (!details) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-white p-10 text-center">
        <p className="font-serif text-lg text-ink">Order #{orderId} could not be loaded</p>
        {errorMsg && <p className="mt-1 text-xs text-muted">{errorMsg}</p>}
        <Link
          href="/account/orders"
          className="mt-4 inline-flex h-10 items-center rounded-md bg-ink px-5 text-xs font-medium text-white hover:bg-ink/85"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  return <OrderDetailsView order={details} />;
}
