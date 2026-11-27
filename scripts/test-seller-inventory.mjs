import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const compiled = ts.transpileModule(readFileSync('lib/seller-inventory/model.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const scope = { exports: {} }
vm.runInNewContext(compiled, { module: scope, exports: scope.exports, URL })
const { catalogRows, legacyRows, inventoryTotal } = scope.exports

test('size stock stays per variant, without fabricated allocations or double-counted totals', () => {
  const rows = legacyRows({ productId: 5, sellerId: 8, productName: 'Own ring', totalStock: 99, colorAndSizes: [{ color: 'GOLD', stock: 5, sizeStockMap: { '7': 2, '8': 3 } }, { color: 'SILVER', stock: 0 }] }, 8, 5)
  assert.equal(rows.length, 3)
  assert.equal(inventoryTotal(rows, 'onHand'), 5)
  assert.equal(inventoryTotal(rows, 'reserved'), null)
  assert.equal(inventoryTotal(rows, 'available'), null)
  assert.equal(rows[2].onHand, 0)
  assert.equal(rows[0].sku, null)
})

test('missing physical stock remains unknown and empty backend lists stay empty', () => {
  const rows = legacyRows({ productId: 5, sellerId: 8 }, 8, 5)
  assert.equal(rows[0].onHand, null)
  assert.equal(inventoryTotal(rows, 'onHand'), null)
  assert.equal(catalogRows([], 8).length, 0)
})

test('canonical SKU allocations come from the response and zero remains zero', () => {
  const rows = catalogRows([{ id: 5, sellerId: 8, title: 'Own catalog item', skus: [{ id: 12, productId: 5, sellerId: 8, skuCode: 'TEST-12', stockOnHand: 5, reservedQuantity: 5, availableQuantity: 0 }] }], 8)
  assert.equal(rows[0].sku, 'TEST-12')
  assert.equal(inventoryTotal(rows, 'available'), 0)
  assert.equal(inventoryTotal(rows, 'reserved'), 5)
})

test('foreign products and foreign SKUs are rejected', () => {
  assert.throws(() => legacyRows({ productId: 5, sellerId: 9 }, 8, 5))
  assert.throws(() => legacyRows({ productId: 6, sellerId: 8 }, 8, 5))
  assert.throws(() => catalogRows([{ id: 5, sellerId: 9, skus: [] }], 8))
  assert.throws(() => catalogRows([{ id: 5, sellerId: 8, skus: [{ id: 12, productId: 5, sellerId: 9 }] }], 8))
})

test('malformed or negative stock is rejected instead of presenting false quantities', () => {
  for (const stock of [-1, 1.5, '5', Infinity]) assert.throws(() => legacyRows({ productId: 5, sellerId: 8, totalStock: stock }, 8, 5))
  assert.throws(() => legacyRows({ productId: 5, sellerId: 8, colorAndSizes: {} }, 8, 5))
  assert.throws(() => catalogRows({}, 8))
})
