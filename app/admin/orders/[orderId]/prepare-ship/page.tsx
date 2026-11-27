import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrepareShipment } from "../../../_components/PrepareShipment";
import { apiDetailOrder, unavailableDetailOrder } from "../../../_components/order-detail-api-adapter";
import type { FulfillmentOrder } from "../../../_components/orders-api-adapter";
import { sellerContext } from "@/lib/seller-products/server";
import { runWorkspaceOperation, workspaceFailure } from "@/lib/seller-workspace/server";
import { isObject } from "@/lib/seller-workspace/validation";
import { ApiError } from "@/lib/api/errors";

export const metadata: Metadata = { title: "Prepare & Ship Order | SIDRA Seller Center" };

export default async function PrepareShipmentPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!/^[1-9]\d*$/.test(orderId) || !Number.isSafeInteger(Number(orderId))) notFound();
  const sellerOrderId = Number(orderId);
  let order = unavailableDetailOrder(sellerOrderId);
  let initialError = "";
  let inaccessible = false;
  try {
    const context = await sellerContext();
    if (context instanceof Response) {
      inaccessible = context.status === 403 || context.status === 404;
      const body: unknown = await context.json().catch(() => null);
      initialError = isObject(body) && typeof body.error === 'string' ? body.error : 'The order could not be loaded.';
    } else {
      const record = await runWorkspaceOperation('order', { sellerOrderId }, undefined, context.token, context.id);
      if (!isObject(record) || record.sellerOrderId !== sellerOrderId || record.sellerId !== context.id) throw new ApiError('invalid_response', 'seller');
      order = apiDetailOrder(record as FulfillmentOrder);
    }
  } catch (error) {
    inaccessible = error instanceof ApiError && (error.status === 403 || error.status === 404);
    if (!inaccessible) {
      const response = workspaceFailure(error);
      const body: unknown = await response.json().catch(() => null);
      initialError = isObject(body) && typeof body.error === 'string' ? body.error : 'The order could not be loaded.';
    }
  }
  if (inaccessible) notFound();
  return <PrepareShipment key={order.id} order={order} initialError={initialError} />;
}
