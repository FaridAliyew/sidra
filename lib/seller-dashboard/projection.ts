export type Widget<T> = { status: 'ready'; value: T } | { status: 'unavailable' | 'error' }
export type TopProduct = { id: number; name: string; salesCount: number | null }
export type RecentOrder = { id: number; orderId: number | null; productId: number | null; quantity: number | null; totalPrice: number | null; orderDate: string | null; orderStatus: string | null }
export type Dashboard = {
  totalSales: Widget<number>
  totalRevenue: Widget<number>
  topSelling: Widget<TopProduct[]>
  recentOrders: Widget<RecentOrder[]>
  monthlyStats: Widget<never>
  canceledSales: Widget<number>
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const id = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0
const nonnegativeInt = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const nonnegativeNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const optionalId = (value: unknown) => id(value) ? value : null
const optionalInt = (value: unknown) => nonnegativeInt(value) ? value : null
const optionalNumber = (value: unknown) => nonnegativeNumber(value) ? value : null

export function countWidget(value: unknown): Widget<number> {
  if (value === undefined || value === null || value === '') return { status: 'unavailable' }
  return nonnegativeInt(value) ? { status: 'ready', value } : { status: 'error' }
}

export function revenueWidget(value: unknown): Widget<number> {
  if (value === undefined || value === null || value === '') return { status: 'unavailable' }
  return nonnegativeNumber(value) ? { status: 'ready', value } : { status: 'error' }
}

export function topSellingWidget(value: unknown, sellerId: number): Widget<TopProduct[]> {
  if (value === undefined || value === null) return { status: 'unavailable' }
  if (!Array.isArray(value)) return { status: 'error' }
  const products: TopProduct[] = []
  const seen = new Set<number>()
  for (const item of value) {
    if (!record(item) || item.sellerId !== sellerId || !id(item.id) || typeof item.name !== 'string' || !item.name.trim() || seen.has(item.id)) continue
    seen.add(item.id)
    products.push({ id: item.id, name: item.name.trim(), salesCount: optionalInt(item.salesCount) })
  }
  return { status: 'ready', value: products }
}

/** The dashboard's OrderItem can embed a full customer Order. Only own, safe fields leave this boundary. */
export function recentOrdersWidget(value: unknown, sellerId: number): Widget<RecentOrder[]> {
  if (value === undefined || value === null) return { status: 'unavailable' }
  if (!Array.isArray(value)) return { status: 'error' }
  const orders: RecentOrder[] = []
  const seen = new Set<number>()
  for (const item of value) {
    if (!record(item) || item.sellerId !== sellerId || !id(item.id) || seen.has(item.id)) continue
    seen.add(item.id)
    const order = record(item.order) ? item.order : null
    orders.push({
      id: item.id,
      orderId: optionalId(order?.orderId),
      productId: optionalId(item.productId),
      quantity: optionalInt(item.quantity),
      totalPrice: optionalNumber(item.totalPrice),
      orderDate: typeof order?.orderDate === 'string' ? order.orderDate : null,
      orderStatus: typeof order?.orderStatus === 'string' ? order.orderStatus : null,
    })
  }
  return { status: 'ready', value: orders }
}
