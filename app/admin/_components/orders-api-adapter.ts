import type { OrderFilters, OrderStage, SellerOrder } from './seller-orders-model';

export type FulfillmentOrder = {
  sellerOrderId: number; buyerOrderId?: number; status?: string; currency?: string; grossAmount?: number;
  carrierName?: string; trackingNumber?: string; shippedAt?: string;
  items?: { id?: number; skuId?: number; productId?: number; quantity?: number; unitPrice?: number; lineGross?: number }[];
};
export type LiveSellerOrder = Omit<SellerOrder, 'payment' | 'risk' | 'image' | 'stage'> & {
  payment: SellerOrder['payment'] | '—'; risk: SellerOrder['risk'] | '—'; image: ''; stage: OrderStage | '—'; currency?: string; rawStatus: string;
};
// A transparent placeholder preserves the existing image box without depicting a sample product.
export const blankOrderImage = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
const stages: Record<string, OrderStage> = { RESERVED: 'Unfulfilled', PROCESSING: 'Processing', SHIPPED: 'Shipped', DELIVERED: 'Delivered' };
export function liveOrder(row: FulfillmentOrder): LiveSellerOrder {
  const stage = stages[row.status || ''];
  const quantities = row.items?.map(item => item.quantity);
  const items = quantities && quantities.every(value => typeof value === 'number' && Number.isFinite(value))
    ? quantities.reduce<number>((sum, value) => sum + (value as number), 0) : NaN;
  return { id: String(row.sellerOrderId), customer: '—', country: '', product: '—', image: '', items,
    total: typeof row.grossAmount === 'number' ? row.grossAmount : NaN, currency: row.currency,
    date: '', stage: stage || '—', payment: '—', fulfillment: stage || row.status || '—',
    delivery: row.status === 'DELIVERED' ? 'Delivered' : '—', risk: '—', location: '—', exception: '', rawStatus: row.status || '—' };
}
export const orderQuantity = (value: number) => Number.isFinite(value) ? value : '—';
export function orderMoney(value: number, currency?: string) {
  if (!Number.isFinite(value) || !currency) return '—';
  try { return new Intl.NumberFormat('en-IE', { style: 'currency', currency }).format(value); } catch { return '—'; }
}
export function orderDate(value: string, time = false) {
  if (!value || !Number.isFinite(Date.parse(value))) return '—';
  return new Date(value).toLocaleString('en-GB', time ? { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }
    : { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
export function filterLiveOrders(rows: LiveSellerOrder[], filters: OrderFilters, tab: string, sort = 'newest', now = Date.now()) {
  const query = filters.query.trim().toLowerCase();
  const currencies=new Set(rows.map(row=>row.currency));
  if ((filters.minimum || filters.maximum) && (currencies.size!==1 || currencies.has(undefined))) return [];
  const filtered = rows.filter(order => (tab === 'All' || order.stage === tab)
    && (!query || [order.id, order.customer, order.product].join(' ').toLowerCase().includes(query))
    && (filters.payment === 'All' || order.payment === filters.payment)
    && (filters.fulfillment === 'All' || order.fulfillment === filters.fulfillment)
    && (filters.delivery === 'All' || order.delivery === filters.delivery)
    && (filters.location === 'All locations' || order.location === filters.location)
    && (filters.risk === 'All' || order.risk === filters.risk)
    && (filters.country === 'All' || order.country === filters.country)
    && (!filters.minimum || order.total >= Number(filters.minimum)) && (!filters.maximum || order.total <= Number(filters.maximum))
    && (filters.days === 'All' || Number.isFinite(Date.parse(order.date)) && Date.parse(order.date) >= now - Number(filters.days) * 86400000));
  return filtered.sort((a, b) => {
    if (sort === 'highest' || sort === 'lowest') return a.currency && a.currency === b.currency && Number.isFinite(a.total) && Number.isFinite(b.total) ? (a.total - b.total) * (sort === 'highest' ? -1 : 1) : 0;
    const left = Date.parse(a.date), right = Date.parse(b.date);
    return Number.isFinite(left) && Number.isFinite(right) ? (left - right) * (sort === 'oldest' ? 1 : -1) : 0;
  });
}
export function liveOrderCSV(rows: LiveSellerOrder[]) {
  const cell = (value: string | number) => '"' + String(value).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""') + '"';
  return [['Order', 'Customer', 'Product', 'Items', 'Date', 'Total', 'Currency', 'Payment', 'Fulfillment', 'Delivery', 'Risk', 'Location'],
    ...rows.map(order => [order.id, order.customer, order.product, orderQuantity(order.items), order.date || '—', Number.isFinite(order.total) ? order.total : '—', order.currency || '—', order.payment, order.fulfillment, order.delivery, order.risk, order.location])]
    .map(row => row.map(cell).join(',')).join('\r\n');
}
