import 'server-only'

import { apiRequest } from '@/lib/api/http'
import { ApiError } from '@/lib/api/errors'
import { countWidget, recentOrdersWidget, revenueWidget, topSellingWidget, type Dashboard, type Widget } from './projection'

const paths = [
  '/api/v1/seller/dashboard/total-sales',
  '/api/v1/seller/dashboard/total-revenue',
  '/api/v1/seller/dashboard/top-selling',
  '/api/v1/seller/dashboard/recent-orders',
  '/api/v1/seller/dashboard/monthly-stats',
  '/api/v1/seller/dashboard/canceled-sales',
] as const

export async function readDashboard(accessToken: string, sellerId: number): Promise<Dashboard> {
  const results = await Promise.allSettled(paths.map((path) => apiRequest<unknown>({
    service: 'seller', method: 'GET', path, bearerToken: accessToken,
    ...(path.endsWith('/canceled-sales') ? { query: { orderStatus: 'CANCELLED' } } : {}),
  })))
  // Auth failure affects the entire dashboard; other failures stay local to each widget.
  for (const result of results) {
    if (result.status === 'rejected' && result.reason instanceof ApiError &&
        (result.reason.status === 401 || result.reason.status === 403)) throw result.reason
  }
  const value = (index: number): Widget<unknown> => results[index].status === 'fulfilled'
    ? { status: 'ready', value: results[index].value }
    : { status: 'error' }
  const numberOrError = (index: number, project: (value: unknown) => Widget<number>) => {
    const item = value(index)
    return item.status === 'ready' ? project(item.value) : item as Widget<number>
  }
  const top = value(2)
  const recent = value(3)
  return {
    totalSales: numberOrError(0, countWidget),
    totalRevenue: numberOrError(1, revenueWidget),
    topSelling: top.status === 'ready' ? topSellingWidget(top.value, sellerId) : top as Widget<Dashboard['topSelling'] extends Widget<infer T> ? T : never>,
    recentOrders: recent.status === 'ready' ? recentOrdersWidget(recent.value, sellerId) : recent as Widget<Dashboard['recentOrders'] extends Widget<infer T> ? T : never>,
    // Monthly response keys, units and period are undocumented. Surface source failure, never graph it.
    monthlyStats: results[4].status === 'rejected' ? { status: 'error' } : { status: 'unavailable' },
    canceledSales: numberOrError(5, countWidget),
  }
}
