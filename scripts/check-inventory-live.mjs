// Uses only the explicitly authorized test backend and our own temporary product.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

const base = 'http://127.0.0.1:3000'
const accounts = JSON.parse(await readFile('.env.integration-test.local', 'utf8'))
const checks = []
function check(name, passed, facts = {}) {
  checks.push({ name, passed, ...facts })
  console.log(JSON.stringify(checks.at(-1)))
  assert.ok(passed, name)
}
function client() {
  const jar = new Map()
  return async (path, options = {}) => {
    const response = await fetch(base + path, { ...options, headers: { ...options.headers, Cookie: [...jar].map(([key, value]) => key + '=' + value).join('; ') }, signal: AbortSignal.timeout(90000) })
    for (const cookie of response.headers.getSetCookie()) { const pair = cookie.split(';')[0]; const index = pair.indexOf('='); jar.set(pair.slice(0, index), pair.slice(index + 1)) }
    const text = await response.text()
    let data; try { data = JSON.parse(text) } catch { /* 204 */ }
    return { status: response.status, data }
  }
}
const a = client(), b = client()
const json = { Origin: base, 'Content-Type': 'application/json' }
const marker = 'SIDRA Inventory Integration ' + Date.now()
let fixtureId = null
let owned = false
async function login(request, account) {
  const result = await request('/api/seller/auth/login', { method: 'POST', headers: json, body: JSON.stringify({ email: account.email, password: account.password }) })
  check('test seller BFF login', result.status === 200)
}
const bytes = await readFile('app/images/engagementRing.png')
function multipart(product, put = false) {
  const form = new FormData()
  form.append(put ? 'request' : 'productRequest', put ? new Blob([JSON.stringify(product)], { type: 'application/json' }) : JSON.stringify(product))
  form.append('images', new Blob([bytes], { type: 'image/png' }), 'sidra-inventory-test.png')
  return form
}
try {
  const anonymous = await a('/api/seller/inventory')
  check('anonymous inventory denied', anonymous.status === 401, { status: anonymous.status })
  await login(a, accounts.sellerA)
  await login(b, accounts.sellerB)
  const session = await a('/api/seller/auth/session')
  const sellerId = session.data?.profile?.id
  check('verified fixture owner', Number.isSafeInteger(sellerId) && sellerId > 0)
  const catalog = await a('/api/seller/catalog')
  const subCategoryId = catalog.data?.subcategories?.[0]?.id
  check('existing subcategory read', Number.isSafeInteger(subCategoryId))
  const product = { name: marker, originalPrice: 42, discountedPrice: 40, subCategoryId, gender: 'UNISEX', description: 'Own temporary inventory integration test.', colorAndSizeRequests: [{ color: 'GOLD', photoCount: 1, stock: 5, sizeStockMap: { '7': 2, '8': 3 } }], pluses: [], specifications: {} }
  const created = await a('/api/seller/products', { method: 'POST', headers: { Origin: base }, body: multipart(product) })
  fixtureId = created.data?.product?.id ?? null
  owned = Number.isSafeInteger(fixtureId) && created.data?.product?.sellerId === sellerId && created.data?.product?.name === marker
  check('own marker product created', created.status === 201 && owned, { status: created.status, fixtureId })
  const inventory = await a('/api/seller/inventory')
  check('authenticated inventory loaded', inventory.status === 200 && Array.isArray(inventory.data?.rows), { status: inventory.status })
  const rows = inventory.data.rows.filter(row => row.source === 'legacy' && row.productId === fixtureId)
  check('real per-size stock, without fabricated allocations', rows.length === 2 && rows.reduce((total, row) => total + row.onHand, 0) === 5 && rows.every(row => row.reserved === null && row.available === null && row.sku === null))
  check('no sample products in server inventory', inventory.data.rows.every(row => !String(row.productId).startsWith('sample-')))
  const other = await b('/api/seller/inventory')
  check('other seller cannot see own marker', other.status === 200 && !other.data.rows.some(row => row.source === 'legacy' && row.productId === fixtureId))
  const edited = { ...product, name: marker + ' updated', colorAndSizeRequests: [{ color: 'GOLD', photoCount: 1, stock: 7, sizeStockMap: { '7': 4, '8': 3 } }] }
  const put = await a('/api/seller/products/' + fixtureId, { method: 'PUT', headers: { Origin: base }, body: multipart(edited, true) })
  check('product BFF uses working new PUT path and verifies persistence', put.status === 200, { status: put.status })
  const reloaded = await a('/api/seller/inventory')
  const after = reloaded.data?.rows.filter(row => row.source === 'legacy' && row.productId === fixtureId)
  check('updated backend stock reflected on inventory reload', reloaded.status === 200 && after?.reduce((total, row) => total + row.onHand, 0) === 7 && after.every(row => row.name === edited.name))
} finally {
  if (fixtureId && owned) {
    const deleted = await a('/api/seller/products/' + fixtureId, { method: 'DELETE', headers: { Origin: base } })
    checks.push({ name: 'own marker cleanup', passed: deleted.status === 204, fixtureId, status: deleted.status })
    if (deleted.status === 204) fixtureId = null
  }
  await writeFile('docs/inventory-live-checks-2026-11-18.json', JSON.stringify({ checkedAtUtc: new Date().toISOString(), checks, remainingFixtureId: fixtureId }, null, 2) + '\n')
}
if (fixtureId || checks.some(check => !check.passed)) process.exitCode = 1
