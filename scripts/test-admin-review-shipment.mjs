import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'

const require = createRequire(import.meta.url), ts = require('typescript')
function load(file, imports = {}) {
  const testModule = { exports: {} }
  const code = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText
  vm.runInNewContext(code, { module: testModule, exports: testModule.exports, require: key => {
    if (!Object.hasOwn(imports, key)) throw Error('Unexpected import ' + key)
    return imports[key]
  }, Response, URL })
  return testModule.exports
}
class ApiError extends Error { constructor(kind, service, status) { super(kind); this.status = status } }
const detailPath = '../../../_components/'
function shipmentPage(record, error) {
  const calls = []
  const page = load('app/admin/orders/[orderId]/prepare-ship/page.tsx', {
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
    'next/navigation': { notFound: () => { throw Error('NOT_FOUND') } },
    [detailPath + 'PrepareShipment']: { PrepareShipment: 'shipment' },
    [detailPath + 'order-detail-api-adapter']: {
      unavailableDetailOrder: id => ({ id: String(id), unavailable: true }),
      apiDetailOrder: data => ({ id: String(data.sellerOrderId), source: data }),
    },
    '@/lib/seller-products/server': { sellerContext: async () => ({ id: 7, token: 'mock' }) },
    '@/lib/seller-workspace/server': {
      runWorkspaceOperation: async (...args) => { calls.push(args); if (error) throw error; return record },
      workspaceFailure: () => Response.json({ error: 'Service unavailable' }, { status: 503 }),
    },
    '@/lib/seller-workspace/validation': { isObject: value => value !== null && typeof value === 'object' && !Array.isArray(value) },
    '@/lib/api/errors': { ApiError },
  }).default
  return { page: id => page({ params: Promise.resolve({ orderId: id }) }), calls }
}
test('shipment route loads the exact authenticated order without a sample lookup', async () => {
  const env = shipmentPage({ sellerOrderId: 22, sellerId: 7, currency: 'AZN', grossAmount: 65 })
  const result = await env.page('22')
  assert.equal(result.props.order.source.currency, 'AZN')
  assert.equal(env.calls.length, 1)
  assert.equal(env.calls[0][0], 'order')
  assert.equal(env.calls[0][1].sellerOrderId, 22)
  assert.equal(env.calls[0][4], 7)
})
test('invalid identifiers make no upstream calls; denied orders are not rendered', async () => {
  for (const id of ['demo', '-1', '1.2', '9007199254740992']) {
    const env = shipmentPage({})
    await assert.rejects(env.page(id), /NOT_FOUND/)
    assert.equal(env.calls.length, 0)
  }
  await assert.rejects(shipmentPage(null, new ApiError('denied', 'seller', 403)).page('22'), /NOT_FOUND/)
  await assert.rejects(shipmentPage(null, new ApiError('missing', 'seller', 404)).page('22'), /NOT_FOUND/)
})
test('foreign/mismatched responses and outages never become a loaded order or a fake 404', async () => {
  for (const record of [{ sellerOrderId: 22, sellerId: 8 }, { sellerOrderId: 23, sellerId: 7 }]) {
    const result = await shipmentPage(record).page('22')
    assert.equal(result.props.order.unavailable, true)
    assert.equal(result.props.initialError, 'Service unavailable')
  }
  assert.equal((await shipmentPage(null, new Error('network')).page('22')).props.order.unavailable, true)
})
test('workflow measurements and declared amounts use the actual service units; local drafts win', () => {
  const { shipmentDraftFromApi } = load('app/admin/_components/shipment-api-data.ts', {
    './prepare-shipment-model': { shipmentCarriers: [{ id: 'actual', name: 'Actual Carrier' }],
      parseShipment: raw => raw ? JSON.parse(raw) : { weight: '', declared: '', carrier: '' } },
  })
  const workflow = { sellerOrderId: 22, sellerId: 7, weightGrams: 350, lengthMm: 205, widthMm: 100,
    heightMm: 50, declaredValue: 65, declaredCurrency: 'EUR', carrierName: 'Actual Carrier', trackingNumber: 'ACTUAL' }
  const order = { id: '22', currency: 'EUR' }
  const result = shipmentDraftFromApi('', order, workflow)
  assert.equal(result.weight, '0.35'); assert.equal(result.length, '20.5'); assert.equal(result.declared, '65')
  assert.equal(result.carrier, 'actual'); assert.equal(result.tracking, 'ACTUAL')
  assert.equal(shipmentDraftFromApi('', { ...order, currency: 'AZN' }, { ...workflow, declaredCurrency: 'AZN' }).declaredCurrency, 'AZN')
  assert.equal(shipmentDraftFromApi('', { ...order, currency: 'AZN' }, { ...workflow, declaredCurrency: 'USD' }).declaredCurrency, 'USD')
  assert.equal(shipmentDraftFromApi('', order, { ...workflow, declaredCurrency: undefined }).declared, '')
  assert.equal(shipmentDraftFromApi('{"weight":"1.2"}', order, workflow).weight, '1.2')
  assert.equal(shipmentDraftFromApi('', order, { ...workflow, sellerOrderId: 23 }).weight, '')
})
test('review saves the priced listing before earlier details and reports partial success without publishing', async () => {
  const calls = []
  const { saveReviewServerDraft } = load('lib/seller-workspace/product-review-sync.ts', {
    './product-draft-link': {
      saveLinkedListing: async (...args) => { calls.push(['listing', ...args]); return { id: 42 } },
      saveLinkedJewellery: async () => { calls.push(['jewellery']); throw Error('Jewellery denied') },
      saveLinkedInventory: async () => { calls.push(['inventory']); return { createdSkus: 0, matchedSkus: 0, gaps: ['Unsupported option remains local'] } },
    },
  })
  const result = await saveReviewServerDraft(7, { id: 'local-uuid', name: 'Actual', shortDescription: 'Actual description', type: 'physical' }, '65', {}, {})
  assert.equal(calls[0][3].originalPrice, 65)
  assert.equal(calls[0][2], 'local-uuid')
  assert.equal(result.listingId, 42)
  assert.equal(result.confirmed.length, 1)
  assert.equal(result.gaps.length, 2)
  assert.equal(calls.map(call => call[0]).join(','), 'listing,jewellery,inventory')
})
test('failed initial listing save stops dependent writes; non-jewellery does not send jewellery attributes', async () => {
  for (const fail of [true, false]) {
    let jewelleryCalls = 0, inventoryCalls = 0
    const { saveReviewServerDraft } = load('lib/seller-workspace/product-review-sync.ts', {
      './product-draft-link': {
        saveLinkedListing: async () => { if (fail) throw Error('Denied'); return { id: 42 } },
        saveLinkedJewellery: async () => { jewelleryCalls++ },
        saveLinkedInventory: async () => { inventoryCalls++; return { createdSkus: 1, matchedSkus: 0, gaps: [] } },
      },
    })
    const promise = saveReviewServerDraft(7, { id: 'local', type: 'digital' }, '65', {}, {})
    if (fail) await assert.rejects(promise, /Denied/)
    else assert.equal((await promise).confirmed.length, 2)
    assert.equal(jewelleryCalls, 0); assert.equal(inventoryCalls, fail ? 0 : 1)
  }
})

test('review syncs the actual category pair after listing creation and preserves an unmatched-category gap', async () => {
  for (const matched of [true, false]) {
    const calls = []
    const { saveReviewServerDraft } = load('lib/seller-workspace/product-review-sync.ts', {
      './product-draft-link': {
        saveLinkedListing: async () => { calls.push('listing'); return { id: 42 } },
        saveLinkedCategory: async (actor, id, selected) => {
          calls.push('category'); assert.equal(actor, 7); assert.equal(id, 'local')
          assert.equal(selected.category, 'Rings'); assert.equal(selected.subcategory, 'Engagement Rings')
          return { listing: { id: 42 }, matched, gap: matched ? undefined : 'No exact category pair' }
        },
        saveLinkedInventory: async () => { calls.push('inventory'); return { createdSkus: 0, matchedSkus: 0, gaps: [] } },
      },
    })
    const result = await saveReviewServerDraft(7, { id: 'local', type: 'digital', category: 'Rings', subcategory: 'Engagement Rings' }, '65', {}, {})
    assert.equal(calls.join(','), 'listing,category,inventory')
    assert.equal(result.confirmed.includes('category and subcategory IDs'), matched)
    assert.equal(result.gaps.length, matched ? 0 : 1)
  }
})

test('an API declared value is never invented from the order amount before its service unit is known', () => {
  const model = load('app/admin/_components/prepare-shipment-model.ts', {
    './order-detail-model': { orderBreakdown: () => ({ lines: [{ sku: 'ACTUAL-SKU', quantity: 1 }] }) },
  })
  assert.equal(model.emptyShipment({ id: '22', total: 65, currency: 'AZN' }).declared, '')
  assert.equal(model.emptyShipment({ id: '22', total: 65, currency: undefined }).declared, '')
  assert.equal(model.emptyShipment({ id: '22', total: 65, currency: 'EUR' }).declared, '')
  assert.equal(model.emptyShipment({ id: 'legacy', total: 65 }).declared, '65')
  const old = model.parseShipment('{"declared":"65"}', { id: '22', total: 65, currency: 'AZN' })
  assert.equal(old.declared, '65'); assert.equal(old.declaredCurrency, 'EUR')
  const unknown = model.parseShipment('{"declared":"65","declaredCurrency":""}', { id: '22', total: 65, currency: 'AZN' })
  assert.equal(unknown.declaredCurrency, '')
})
