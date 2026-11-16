import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { registerHooks } from 'node:module'

// Node 24 strips TS syntax. This hook resolves the extensionless imports used by Next/TS.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !specifier.match(/\.[cm]?[jt]s$/)) {
      return nextResolve(`${specifier}.ts`, context)
    }
    return nextResolve(specifier, context)
  },
})

const { apiRequest } = await import('../lib/api/http.ts')
const { ApiError } = await import('../lib/api/errors.ts')
const { getApiBaseUrl } = await import('../lib/api/config.ts')
const { isSellerResponseDTO, isProductRequestDTO, isProductListItemDTO } = await import('../lib/api/contracts/seller.ts')
const originalFetch = globalThis.fetch
after(() => { globalThis.fetch = originalFetch })

test('three HTTPS defaults and invalid override', () => {
  for (const service of ['seller', 'user', 'admin']) assert.equal(getApiBaseUrl(service).protocol, 'https:')
  process.env.SIDRA_SELLER_API_URL = 'http://localhost:8080'
  assert.throws(() => getApiBaseUrl('seller'), /HTTPS origin/)
  delete process.env.SIDRA_SELLER_API_URL
})

test('JSON request and response, bearer header and private no-store', async () => {
  globalThis.fetch = async (url, options) => {
    assert.equal(url.toString(), 'https://seller-api.sidra.gold/api/v1/seller/myInfo?x=1')
    assert.equal(options.headers.get('Authorization'), 'Bearer secret')
    assert.equal(options.headers.get('Content-Type'), 'application/json')
    assert.equal(options.cache, 'no-store')
    assert.deepEqual(JSON.parse(options.body), { a: 1 })
    return new Response('{"id":1}', { headers: { 'content-type': 'application/json' } })
  }
  assert.deepEqual(await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/seller/myInfo', query: { x: 1 }, body: { a: 1 }, bearerToken: 'secret' }), { id: 1 })
})

test('text, empty 204, non-JSON HTTP errors, distinct 401/403', async () => {
  globalThis.fetch = async () => new Response('plain', { headers: { 'content-type': 'text/plain' } })
  assert.equal(await apiRequest({ service: 'admin', method: 'GET', path: '/api/v1/test' }), 'plain')
  globalThis.fetch = async () => new Response(null, { status: 204 })
  assert.equal(await apiRequest({ service: 'admin', method: 'GET', path: '/api/v1/test' }), undefined)
  for (const status of [401, 403, 500]) {
    globalThis.fetch = async () => new Response('failure', { status, headers: { 'content-type': 'text/plain' } })
    await assert.rejects(apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/test' }), (error) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.kind, 'http')
      assert.equal(error.status, status)
      assert.equal(error.responseBody, 'failure')
      return true
    })
  }
})

test('malformed successful JSON and timeout', async () => {
  globalThis.fetch = async () => new Response('{', { headers: { 'content-type': 'application/json' } })
  await assert.rejects(apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/test' }), (error) => error.kind === 'invalid_response')
  globalThis.fetch = (_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(options.signal.reason), { once: true })
  })
  await assert.rejects(apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/test', timeoutMs: 5 }), (error) => error.kind === 'timeout')
})

test('seller guards accept observed null profile, reject null/unknown product values', () => {
  assert.equal(isSellerResponseDTO({ id: null, fullName: null, brandName: null }), true)
  assert.equal(isSellerResponseDTO({ id: '123' }), false)
  assert.equal(isProductRequestDTO({ name: 'Ring', gender: 'UNISEX', discountedPrice: 0 }), true)
  assert.equal(isProductRequestDTO({ name: 'Ring', gender: 'OTHER' }), false)
  assert.equal(isProductRequestDTO({ name: 'Ring', gender: null }), false)
  assert.equal(isProductListItemDTO({ id: 1, name: 'Ring' }), true)
  assert.equal(isProductListItemDTO({ id: '1' }), false)
})
