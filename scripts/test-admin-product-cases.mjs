import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'
const require = createRequire(import.meta.url), ts = require('typescript')
function load(file, imports = {}) {
  const scope = { exports: {} }
  const code = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(code, { module: scope, exports: scope.exports, URL, require: key => {
    if (!Object.hasOwn(imports, key)) throw Error('Unexpected import ' + key)
    return imports[key]
  } })
  return scope.exports
}
const cases = load('app/admin/_components/product-case-api.ts', {
  react: {}, '@/lib/seller-workspace/product-draft-link': {}, './SellerSessionBoundary': {},
})
const link = load('lib/seller-workspace/product-draft-link.ts', { './client': {}, './listing-request': {} })
const catalog = load('app/admin/_components/products-api-adapter.ts', {
  '@/lib/api/contracts/seller': load('lib/api/contracts/seller.ts'),
})

test('IP case selection requires a positive exact actor/listing pair and a unique case', () => {
  const own = { id: 33, listingId: 42, sellerId: 7 }
  assert.equal(cases.uniqueIpCase([own], 42, 7).selected.id, 33)
  for (const args of [[[own], 43, 7], [[own], 42, 8], [[{ ...own, listingId: undefined }], undefined, 7], [[null], 42, 7]]) {
    assert.equal(cases.uniqueIpCase(...args).selected, null)
  }
  const multiple = cases.uniqueIpCase([own, { ...own, id: 34 }], 42, 7)
  assert.equal(multiple.selected, null); assert.equal(multiple.ambiguous, true)
})
test('unavailable IP data never manufactures a reference, restriction or timeline date', () => {
  const display = cases.ipCaseDisplay(null, '')
  assert.equal(display.reference, 'Unavailable')
  assert.equal(display.restrictedAt, 'Unavailable')
  assert.equal(display.visibility, 'Unavailable')
  assert.ok(display.timeline.every(row => row[1] === 'Unavailable'))
  assert.ok(display.steps.every(step => step === 'future'))
})
test('only returned IP timestamps and visibility are presented as service facts', () => {
  const display = cases.ipCaseDisplay({ id: 33, caseNumber: 'ACTUAL-CASE', status: 'RESTRICTED', listingRestrictedFromBuyers: false,
    createdAt: '2026-11-21T01:00:00Z', sla: { restrictedAt: '2026-11-21T02:00:00Z' } }, '2026-11-21T03:00:00Z')
  assert.equal(display.reference, 'ACTUAL-CASE')
  assert.equal(display.visibility, 'Listing not restricted from buyers')
  assert.equal(display.steps[0], 'done'); assert.equal(display.steps[1], 'done')
  assert.equal(display.steps[2], 'future'); assert.match(display.timeline[3][1], /^Local draft:/)
  assert.equal(display.steps[3], 'future')
})
test('category mapping requires exact unique names under the actual parent', () => {
  const directory = { categories: [{ id: 5, name: 'Rings' }], subcategories: [{ id: 9, name: 'Engagement Rings', categoryId: 5 }] }
  const selected = { category: 'Rings', subcategory: 'Engagement Rings' }
  const result = link.resolveListingCategory(directory, selected)
  assert.equal(result.categoryId, 5); assert.equal(result.subCategoryId, 9)
  assert.ok(link.resolveListingCategory(directory, { ...selected, category: 'rings' }).gap)
  assert.ok(link.resolveListingCategory({ ...directory, categories: [...directory.categories, { id: 6, name: 'Rings' }] }, selected).gap)
  assert.ok(link.resolveListingCategory({ ...directory, subcategories: [{ id: 9, name: 'Engagement Rings', categoryId: 6 }] }, selected).gap)
  assert.ok(link.resolveListingCategory({ ...directory, subcategories: [...directory.subcategories, { id: 10, name: 'Engagement Rings', categoryId: 5 }] }, selected).gap)
})

test('legacy and canonical products with the same number remain separate and cannot share a delete target', () => {
  const old = catalog.legacyCatalogRows([{ id: 42, name: 'Legacy product', originalPrice: 65 }])[0]
  const listing = catalog.listingCatalogRows([{ id: 42, name: 'Canonical listing', originalPrice: 90 }])[0]
  assert.equal(old.id, 42); assert.equal(listing.id, 'listing-42')
  assert.equal(old.numericId, listing.numericId)
  assert.equal(catalog.legacyProductId(old), 42)
  assert.equal(catalog.legacyProductId(listing), null)
  assert.equal(catalog.legacyProductId({ ...listing, id: 42 }), null)
})
test('canonical table data uses actual prices/media without inventing a discount or an upload URL', () => {
  const rows = catalog.listingCatalogRows([
    { id: 42, originalPrice: 0, media: [{ mediaType: 'IMAGE', mediaReference: 'https://example.test/actual.png' }] },
    { id: 43, media: [{ mediaType: 'IMAGE', mediaReference: 'private-file:123' }] },
  ])
  assert.equal(rows[0].originalPrice, 0); assert.equal(rows[0].discountedPrice, undefined)
  assert.equal(rows[0].imageUrl, 'https://example.test/actual.png')
  assert.equal(rows[1].name, undefined); assert.equal(rows[1].originalPrice, undefined); assert.equal(rows[1].imageUrl, undefined)
})
test('empty product sources remain empty and invalid IDs cannot become action links', () => {
  assert.equal(catalog.legacyCatalogRows([]).length, 0)
  assert.equal(catalog.listingCatalogRows([]).length, 0)
  for (const id of [0, -1, 1.5, '42', undefined]) {
    assert.throws(() => catalog.legacyCatalogRows([{ id }]))
    assert.throws(() => catalog.listingCatalogRows([{ id }]))
  }
})
