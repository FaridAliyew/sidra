const assert = require('node:assert/strict')
const test = require('node:test')
const { countWidget, revenueWidget, recentOrdersWidget, topSellingWidget } = require('../lib/seller-dashboard/projection.ts')

test('empty and malformed metric responses cannot become zero', () => {
  assert.deepEqual(revenueWidget(undefined), { status: 'unavailable' })
  assert.deepEqual(revenueWidget(''), { status: 'unavailable' })
  assert.deepEqual(revenueWidget('0'), { status: 'error' })
  assert.deepEqual(countWidget(0), { status: 'ready', value: 0 })
  assert.deepEqual(countWidget(1.5), { status: 'error' })
})

test('seller scoped order projection strips embedded customer and other sellers', () => {
  const rows = [
    { id: 9, sellerId: 10, productId: 50, quantity: 2, totalPrice: 45, order: { orderId: 15, orderDate: '2026-11-14', orderStatus: 'PAID', address: { finCode: 'private' }, userId: 999 }, customerEmail: 'private@example.test' },
    { id: 10, sellerId: 20, productId: 51, quantity: 1, order: { orderId: 16, address: { finCode: 'private' } } },
  ]
  const result = recentOrdersWidget(rows, 10)
  assert.deepEqual(result, { status: 'ready', value: [{ id: 9, orderId: 15, productId: 50, quantity: 2, totalPrice: 45, orderDate: '2026-11-14', orderStatus: 'PAID' }] })
  assert.equal(JSON.stringify(result).includes('private'), false)
  assert.equal(JSON.stringify(result).includes('999'), false)
})

test('top selling products cannot include another seller or raw product fields', () => {
  assert.deepEqual(topSellingWidget([{ id: 1, sellerId: 2, name: 'Other' }, { id: 2, sellerId: 1, name: 'Own', description: 'private', salesCount: 3 }], 1),
    { status: 'ready', value: [{ id: 2, name: 'Own', salesCount: 3 }] })
  assert.deepEqual(topSellingWidget(undefined, 1), { status: 'unavailable' })
})
