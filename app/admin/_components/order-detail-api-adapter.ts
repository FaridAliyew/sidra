import { liveOrder, type FulfillmentOrder, type LiveSellerOrder } from './orders-api-adapter';
import { parseOrdersWorkspace, type OrdersWorkspace } from './seller-orders-model';
import type { DetailDraft } from './order-detail-model';

export type ApiDetailOrder = LiveSellerOrder & { apiSource: true; source?: FulfillmentOrder };
export function apiDetailOrder(source: FulfillmentOrder): ApiDetailOrder { return { ...liveOrder(source), apiSource: true, source }; }
/** Unknown slots on a failed read; this is never presented as a successfully loaded record. */
export function unavailableDetailOrder(id: number): ApiDetailOrder { return { ...liveOrder({ sellerOrderId: id }), apiSource: true }; }
export function isApiDetailOrder(order: object): order is ApiDetailOrder { return 'apiSource' in order && order.apiSource === true; }
export function initialApiOrderDetail(): DetailDraft {
  return { address: { name: '', street: '', city: '', postal: '', country: '' }, tags: [], customerNote: '', message: '', request: '', requestNote: '', activity: [] };
}
const cents = (value?: number) => typeof value === 'number' && Number.isFinite(value) ? value * 100 : NaN;
export function apiOrderBreakdown(order: ApiDetailOrder) {
  return { total: cents(order.source?.grossAmount), shipping: NaN, discount: NaN, subtotal: NaN, vat: NaN,
    lines: (order.source?.items || []).map((item,index) => ({ rowKey:typeof item.id === "number" ? String(item.id) : String(index), name: '—', description: '—', sku: item.skuId ? String(item.skuId) : '—',
      variant: '—', price: cents(item.unitPrice), quantity: typeof item.quantity === 'number' ? item.quantity : NaN,
      total: cents(item.lineGross), image: '' as const })) };
}
/** Retain explicitly authored canonical-order drafts without merging sample values into API data. */
export function parseApiOrderWorkspace(raw: string): OrdersWorkspace {
  const result = parseOrdersWorkspace(raw);
  try {
    const data = JSON.parse(raw);
    if (data?.drafts && typeof data.drafts === 'object') for (const [id, value] of Object.entries(data.drafts).slice(0,1000)) {
      if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)) || !value || typeof value !== 'object') continue;
      const draft = value as Record<string, unknown>;
      if ([draft.note,draft.carrier,draft.tracking].every(item => typeof item === 'string')) result.drafts[id] = {
        note: (draft.note as string).slice(0,1000), carrier: (draft.carrier as string).slice(0,80), tracking: (draft.tracking as string).slice(0,100),
      };
    }
  } catch { /* An absent or malformed local draft does not provide backend values. */ }
  return result;
}
