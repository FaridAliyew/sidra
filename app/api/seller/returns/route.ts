import { privateHeaders } from '@/lib/auth/seller-route'
import { sellerContext } from '@/lib/seller-products/server'
import { runWorkspaceOperation, workspaceFailure } from '@/lib/seller-workspace/server'
import { isObject } from '@/lib/seller-workspace/validation'

export async function GET() {
  const state = await sellerContext()
  if (state instanceof Response) return state
  try {
    const orders = await runWorkspaceOperation('orders', {}, undefined, state.token, state.id)
    if (!Array.isArray(orders)) throw new Error('Invalid orders')
    const rows: unknown[][] = new Array(orders.length)
    let next = 0
    const results = await Promise.allSettled(Array.from({ length: Math.min(4, orders.length) }, async () => {
      while (next < orders.length) {
        const index = next++, order = orders[index]
        if (!isObject(order) || !Number.isSafeInteger(order.sellerOrderId)) throw new Error('Invalid seller order')
        const returns = await runWorkspaceOperation('returns', { sellerOrderId: order.sellerOrderId }, undefined, state.token, state.id)
        if (!Array.isArray(returns) || returns.some(item => !isObject(item) || item.sellerOrderId !== order.sellerOrderId)) throw new Error('Invalid order returns')
        rows[index] = returns
      }
    }))
    if (results.some(result => result.status === 'rejected')) throw new Error('Could not read every order return')
    return Response.json({ data: rows.flat() }, { headers: privateHeaders })
  } catch (error) { return workspaceFailure(error) }
}
