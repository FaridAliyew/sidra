/* Mock-only behavior tests. No real network or browser/session state is used. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const compile = file => ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
function evaluate(code, imports, storage) {
  const testModule = { exports: {} }
  new Function('require', 'exports', 'module', 'sessionStorage', code)(name => {
    if (!Object.hasOwn(imports, name)) throw new Error('Unexpected import: ' + name)
    return imports[name]
  }, testModule.exports, testModule, storage)
  return testModule.exports
}
class MockClientError extends Error {
  constructor(message, status, uncertain = false) { super(message); this.status = status; this.uncertain = uncertain }
}
const listingBody = evaluate(compile('lib/seller-workspace/listing-request.ts'), {}, null)
const source = compile('lib/seller-workspace/product-draft-link.ts')
const copy = value => structuredClone(value)
const draftPrice = { name: 'Actual product', description: 'Actual description', originalPrice: 44.5, jewellery: true }
const jewellery = { metal: 'Rose Gold', purity: '18K (750)', weight: '2.5', gemstone: 'Diamond', hallmark: '750 (18K)', finish: 'Polished', carats: '1.2' }
function inventory() {
  return { options: [{ name: 'Ring Size', values: ['6'] }, { name: 'Metal Color', values: ['Rose Gold'] }], variants: [{ id: 'local-row', values: ['6', 'Rose Gold'], sku: 'ACTUAL-SKU', price: '', stock: { shop: { onHand: 2, reserved: 1, incoming: 90 }, vault: { onHand: 3, reserved: 0, incoming: 20 } } }] }
}
function environment() {
  const values = new Map(), calls = []
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
  const state = {
    listing: { id: 42, sellerId: 1, ...draftPrice, categoryId: 3, subCategoryId: null, brand: 'Actual brand', gender: 'UNISEX', variants: [], skus: [] },
    compliance: { productId: 42, sellerId: 1, jurisdiction: 'TURKEY', manufacturerOutsideMarket: true, manufacturer: { name: 'Actual manufacturer', address: 'Actual manufacturing address', contact: '+994000000000' }, importer: { name: 'Actual importer', address: 'Actual importing address', contact: 'importer@example.test' }, responsibleOperator: { name: 'Actual representative', address: 'Actual representative address', contact: 'representative@example.test' }, traceabilityReference: 'Actual reference', warnings: 'Actual warning', conformityMarks: 'Actual unrepresentable mark' },
    failure: null, pauseVariant: null,
  }
  async function request(operation, params = {}, payload) {
    calls.push({ operation, params: copy(params), payload: copy(payload) })
    if (operation === 'createListing') { state.listing = { ...state.listing, ...payload }; if (state.failure === 'listing-after-persist') { state.failure = null; throw new MockClientError('Unconfirmed listing creation', 0, true) }; return copy(state.listing) }
    if (operation === 'listing') return copy(state.listing)
    assert.equal(params.productId, state.listing.id, 'Canonical requests must use the positive listing ID, not the local UUID')
    if (operation === 'updateListing') { state.listing = { ...state.listing, ...payload }; return copy(state.listing) }
    if (operation === 'jewellery') { state.listing.jewelleryAttributes = copy(payload); return copy(state.listing) }
    if (operation === 'compliance') {
      if (!state.compliance) throw new MockClientError('No compliance context', 404)
      return copy(state.compliance)
    }
    if (operation === 'saveCompliance') { state.compliance.lastPayload = copy(payload); return copy(state.compliance) }
    if (operation === 'addVariant') {
      if (state.pauseVariant) await state.pauseVariant
      state.listing.variants.push({ id: 501 + state.listing.variants.length, productId: 42, ...copy(payload) })
      if (state.failure === 'variant-after-persist') { state.failure = null; throw new MockClientError('Unconfirmed variant append', 0, true) }
      return copy(state.listing)
    }
    if (operation === 'addSku') {
      if (state.failure === 'sku-before-write') { state.failure = null; throw new MockClientError('Rejected SKU', 403) }
      state.listing.skus.push({ id: 801 + state.listing.skus.length, productId: 42, ...copy(payload) })
      if (state.failure === 'sku-after-persist') { state.failure = null; throw new MockClientError('Unconfirmed SKU append', 0, true) }
      return copy(state.listing)
    }
    throw new Error('Unexpected operation; uploads/publication/deletion are prohibited by this test: ' + operation)
  }
  const load = () => evaluate(source, { './client': { WorkspaceClientError: MockClientError, workspaceRequest: request }, './listing-request': listingBody }, storage)
  return { state, calls, load, count: operation => calls.filter(call => call.operation === operation).length }
}
const tests = []
const test = (name, run) => tests.push({ name, run })
test('No early create/read and actor-scoped local UUID mapping', async () => {
  const env = environment(), api = env.load()
  assert.equal(await api.readLinkedListing(1, 'local-uuid'), null)
  assert.equal(await api.saveLinkedJewellery(1, 'local-uuid', jewellery), null)
  assert.equal(await api.saveLinkedCompliance(1, 'local-uuid', {}), null)
  assert.equal(await api.saveLinkedInventory(1, 'local-uuid', inventory()), null)
  assert.equal(env.calls.length, 0)
  await assert.rejects(api.saveLinkedListing(1, 'local-uuid', { ...draftPrice, originalPrice: 0 }), /positive selling price/)
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  const before = env.calls.length
  assert.equal(await api.readLinkedListing(2, 'local-uuid'), null)
  assert.equal(await api.saveLinkedInventory(2, 'local-uuid', inventory()), null)
  assert.equal(env.calls.length, before)
})
test('Uncertain listing creation cannot create again after module remount without a confirmed ID', async () => {
  const env = environment(), api = env.load()
  env.state.failure = 'listing-after-persist'
  await assert.rejects(api.saveLinkedListing(1, 'local-uuid', draftPrice), /Unconfirmed listing/)
  const remounted = env.load(), before = env.calls.length
  await assert.rejects(remounted.saveLinkedListing(1, 'local-uuid', draftPrice), /unconfirmed/)
  await assert.rejects(remounted.readLinkedListing(1, 'local-uuid'), /reconcile/)
  assert.equal(env.calls.length, before); assert.equal(env.count('createListing'), 1)
})
test('Mapped listing ownership is checked before any further write', async () => {
  const env = environment(), api = env.load()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  env.state.listing.sellerId = 2
  await assert.rejects(api.saveLinkedListing(1, 'local-uuid', draftPrice), /could not be verified/)
  assert.equal(env.count('updateListing'), 0)
})
test('Real jewellery creation policy and optional-null update preservation', async () => {
  const env = environment(), api = env.load()
  await api.saveLinkedListing(1, 'local-uuid', { ...draftPrice, jewellery: false })
  assert.equal(env.calls.find(call => call.operation === 'createListing').payload.jewellery, false)
  await api.saveLinkedListing(1, 'local-uuid', { ...draftPrice, originalPrice: 45 })
  const update = env.calls.find(call => call.operation === 'updateListing').payload
  assert.equal(update.brand, 'Actual brand'); assert.equal(update.gender, 'UNISEX'); assert.equal(update.categoryId, 3)
  assert.equal(Object.hasOwn(update, 'subCategoryId'), false)
  assert.equal(update.jewellery, false, 'An existing policy is preserved instead of changed by a pricing edit')
})
test('Jewellery sends supported actual attributes only', async () => {
  const env = environment(), api = env.load()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  await api.saveLinkedJewellery(1, 'local-uuid', jewellery)
  assert.deepEqual(env.calls.find(call => call.operation === 'jewellery').payload, { metal: 'GOLD', weightGrams: 2.5, hallmark: '750 (18K)', karat: '18K (750)', gemstone: 'Diamond' })
  const writes = env.count('jewellery')
  await assert.rejects(api.saveLinkedJewellery(1, 'local-uuid', { ...jewellery, hallmark: '' }), /actual hallmark/)
  assert.equal(env.count('jewellery'), writes)
})
test('Compliance preserves actual market/operators and does not infer jurisdiction from country', async () => {
  const env = environment(), api = env.load()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  const fields = { operatorApplicable: true, role: 'other', legalName: 'Edited representative', address: 'Edited address', email: 'edited@example.test', traceApplicable: true, productCode: '', safety: '', noWarnings: false, markings: [], country: 'AZ', origin: 'AZ' }
  await api.saveLinkedCompliance(1, 'local-uuid', fields)
  const sent = env.state.compliance.lastPayload
  assert.equal(sent.jurisdiction, 'TURKEY'); assert.equal(sent.manufacturerOutsideMarket, true)
  assert.equal(sent.manufacturerContact, '+994000000000'); assert.equal(sent.importerName, 'Actual importer')
  assert.equal(sent.responsibleOperatorName, 'Edited representative'); assert.equal(sent.conformityMarks, 'Actual unrepresentable mark')
  assert.equal(sent.warnings, 'Actual warning'); assert.equal(sent.traceabilityReference, 'Actual reference'); assert.equal(Object.hasOwn(sent, 'country'), false)
  await api.saveLinkedCompliance(1, 'local-uuid', { ...fields, role: 'manufacturer', email: '' })
  assert.equal(env.state.compliance.lastPayload.manufacturerContact, '+994000000000')
  await api.saveLinkedCompliance(1, 'local-uuid', { ...fields, noWarnings: true, changed: ['markings', 'productCode'] })
  assert.equal(env.state.compliance.lastPayload.warnings, ''); assert.equal(env.state.compliance.lastPayload.conformityMarks, '')
  delete env.state.compliance.jurisdiction
  const writes = env.count('saveCompliance')
  await assert.rejects(api.saveLinkedCompliance(1, 'local-uuid', fields), /jurisdiction/)
  assert.equal(env.count('saveCompliance'), writes)
  env.state.compliance = null
  await assert.rejects(api.saveLinkedCompliance(1, 'local-uuid', fields), /market compliance context/)
  assert.equal(env.count('saveCompliance'), writes)
})
test('New SKU uses exact option semantics, real base price and local aggregate without mutating warehouses', async () => {
  const env = environment(), api = env.load(), local = inventory(), before = copy(local)
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  const result = await api.saveLinkedInventory(1, 'local-uuid', local)
  assert.equal(result.createdSkus, 1); assert.equal(result.gaps.length, 0)
  const variant = env.calls.find(call => call.operation === 'addVariant').payload
  assert.deepEqual(variant, { name: '6 / Rose Gold', color: 'Rose Gold', sizeLabel: '6' })
  const sku = env.calls.find(call => call.operation === 'addSku').payload
  assert.deepEqual(sku, { variantId: 501, skuCode: 'ACTUAL-SKU', unitPrice: 44.5, stockOnHand: 5, color: 'Rose Gold', sizeLabel: '6' })
  assert.notEqual(env.state.listing.skus[0].id, sku.variantId)
  assert.deepEqual(local, before, 'Server totals must never be assigned to local warehouse/reserved/incoming fields')
  const repeat = await api.saveLinkedInventory(1, 'local-uuid', local)
  assert.equal(repeat.matchedSkus, 1); assert.equal(env.count('addVariant'), 1); assert.equal(env.count('addSku'), 1)
})
test('Unsupported options and existing edits/deletion stay local instead of duplicate POSTs', async () => {
  const env = environment(), api = env.load(), local = inventory()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  const unsupported = inventory(); unsupported.options[0].name = 'Stone Size'
  assert.match((await api.saveLinkedInventory(1, 'local-uuid', unsupported)).gaps.join(' '), /Stone Size/)
  assert.equal(env.count('addVariant'), 0)
  await api.saveLinkedInventory(1, 'local-uuid', local)
  local.variants[0].stock.shop.onHand++
  assert.match((await api.saveLinkedInventory(1, 'local-uuid', local)).gaps.join(' '), /cannot be updated/)
  local.variants[0].sku = 'RENAMED-SKU'
  assert.match((await api.saveLinkedInventory(1, 'local-uuid', local)).gaps.join(' '), /cannot be replaced/)
  local.variants = []
  assert.match((await api.saveLinkedInventory(1, 'local-uuid', local)).gaps.join(' '), /removed linked rows/)
  assert.equal(env.count('addVariant'), 1); assert.equal(env.count('addSku'), 1)
})
test('Confirmed variant survives definite SKU failure and retry reuses its ID', async () => {
  const env = environment(), api = env.load(), local = inventory()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  env.state.failure = 'sku-before-write'
  await assert.rejects(api.saveLinkedInventory(1, 'local-uuid', local), /Rejected SKU/)
  assert.equal(env.state.listing.variants.length, 1); assert.equal(env.state.listing.skus.length, 0)
  assert.equal((await api.saveLinkedInventory(1, 'local-uuid', local)).createdSkus, 1)
  assert.equal(env.count('addVariant'), 1); assert.equal(env.state.listing.skus[0].variantId, 501)
})
for (const kind of ['variant-after-persist', 'sku-after-persist']) test('Uncertain ' + kind + ' blocks duplicate append until actual reread across remount', async () => {
  const env = environment(), api = env.load(), local = inventory()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  env.state.failure = kind
  await assert.rejects(api.saveLinkedInventory(1, 'local-uuid', local), /Unconfirmed/)
  const remounted = env.load(), before = env.calls.length
  await assert.rejects(remounted.saveLinkedInventory(1, 'local-uuid', local), /unconfirmed/)
  assert.equal(env.calls.length, before)
  await remounted.readLinkedListing(1, 'local-uuid')
  const result = await remounted.saveLinkedInventory(1, 'local-uuid', local)
  assert.equal(result.gaps.length, 0)
  assert.equal(env.state.listing.variants.length, 1); assert.equal(env.state.listing.skus.length, 1)
  assert.equal(env.count('addVariant'), 1); assert.equal(env.count('addSku'), 1)
})
test('Pending row intent cannot be replaced with a renamed SKU after uncertain partial creation', async () => {
  const env = environment(), api = env.load(), local = inventory()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  env.state.failure = 'sku-after-persist'
  await assert.rejects(api.saveLinkedInventory(1, 'local-uuid', local))
  await api.readLinkedListing(1, 'local-uuid')
  local.variants[0].sku = 'ANOTHER-SKU'
  assert.match((await api.saveLinkedInventory(1, 'local-uuid', local)).gaps.join(' '), /cannot be replaced/)
  assert.equal(env.state.listing.skus.length, 1); assert.equal(env.count('addSku'), 1)
})
test('In-flight double save does not create two variants or SKUs', async () => {
  const env = environment(), api = env.load(), local = inventory()
  await api.saveLinkedListing(1, 'local-uuid', draftPrice)
  let release
  env.state.pauseVariant = new Promise(resolve => { release = resolve })
  const pending = api.saveLinkedInventory(1, 'local-uuid', local)
  await assert.rejects(api.saveLinkedInventory(1, 'local-uuid', local), /already in progress/)
  release(); await pending
  assert.equal(env.count('addVariant'), 1); assert.equal(env.count('addSku'), 1)
})
;(async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = () => { throw new Error('Real network is forbidden in product draft-link tests') }
  try {
    for (const { name, run } of tests) { await run(); console.log('PASS ' + name) }
    console.log(`${tests.length} mock-only product integration behavior tests passed.`)
  } finally { globalThis.fetch = originalFetch }
})().catch(error => { console.error(error); process.exitCode = 1 })
