import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerHooks } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) return nextResolve(pathToFileURL(resolve(process.cwd(), `${specifier.slice(2)}.ts`)).href, context)
  if (specifier.startsWith('.') && !specifier.match(/\.[cm]?[jt]s$/)) return nextResolve(`${specifier}.ts`, context)
  return nextResolve(specifier, context)
} })

const { ACCESS_COOKIE, REFRESH_COOKIE, sellerCookieOptions, isTokenPair, accessLifetimeSeconds, authenticatedSubjectEmail } = await import('../lib/auth/seller-cookie.ts')
const { canonicalAccountProfile, selectExactSellerByEmail } = await import('../lib/auth/seller-identity.ts')
const { sameOrigin, readJsonObject, authFailure } = await import('../lib/auth/seller-route.ts')
const { safeSellerReturnPath, isPublicSellerPath } = await import('../lib/auth/seller-path.ts')
const { ApiError } = await import('../lib/api/errors.ts')

test('seller cookies are private and separate from customer state', () => {
  assert.notEqual(ACCESS_COOKIE, REFRESH_COOKIE)
  assert.match(ACCESS_COOKIE, /seller/)
  assert.equal(sellerCookieOptions.httpOnly, true)
  assert.equal(sellerCookieOptions.sameSite, 'lax')
  assert.equal(sellerCookieOptions.path, '/')
  assert.equal(sellerCookieOptions.secure, process.env.NODE_ENV === 'production')
})

test('canonical pending account identity uses exact subject and leaves brand details separate', () => {
  const account={sellerId:12,email:'pending@example.test',fullName:'Test owner',phone:'private',role:'USER'}
  const profile=canonicalAccountProfile(account,'pending@example.test')
  assert.equal(profile.id,12);assert.equal(profile.fullName,'Test owner')
  assert.equal(profile.brandName,null);assert.equal(profile.brandEmail,undefined);assert.equal(profile.brandPhone,undefined)
  assert.equal(canonicalAccountProfile(account,'other@example.test'),null)
  assert.equal(canonicalAccountProfile({...account,sellerId:0},account.email),null)
  assert.equal(canonicalAccountProfile({...account,role:'UNKNOWN'},account.email),null)
})

test('token envelope and expiry fail closed without exposing token', () => {
  const token = `e30.${Buffer.from(JSON.stringify({ sub: 'seller@example.test', exp: 2000 })).toString('base64url')}.sig`
  assert.equal(accessLifetimeSeconds(token, 1000), 1000)
  assert.equal(accessLifetimeSeconds(token, 2000), null)
  assert.equal(accessLifetimeSeconds('bad', 1000), null)
  assert.equal(isTokenPair({ accessToken: token, refreshToken: 'refresh' }), true)
  assert.equal(isTokenPair({ accessToken: token }), false)
  const response = authFailure(new ApiError('http', 'seller', 401, { accessToken: token }))
  assert.equal(response.status, 401)
  return response.text().then((text) => assert.equal(text.includes(token), false))
})

test('write origin check and bounded JSON input', async () => {
  assert.equal(sameOrigin(new Request('https://shop.test/api/seller/auth/login', { headers: { Origin: 'https://shop.test' } })), true)
  assert.equal(sameOrigin(new Request('http://localhost:3000/api/seller/auth/login', { headers: { Origin: 'http://127.0.0.1:3000', Host: '127.0.0.1:3000' } })), true)
  assert.equal(sameOrigin(new Request('http://localhost:3000/api/seller/auth/login', { headers: { Origin: 'http://evil.test', Host: '127.0.0.1:3000' } })), false)
  assert.equal(sameOrigin(new Request('https://shop.test/api/seller/auth/login', { headers: { Origin: 'https://evil.test' } })), false)
  assert.equal(sameOrigin(new Request('https://shop.test/api/seller/auth/login')), false)
  const request = new Request('https://shop.test/api/seller/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"a"}' })
  assert.deepEqual(await readJsonObject(request), { email: 'a' })
  const tooLarge = new Request('https://shop.test/api/seller/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ x: 'a'.repeat(8192) }) })
  assert.equal(await readJsonObject(tooLarge), null)
  const multiByte = new Request('https://shop.test/api/seller/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ x: '€'.repeat(3000) }) })
  assert.equal(multiByte.headers.has('content-length'), false)
  assert.equal(await readJsonObject(multiByte), null)
})

test('return paths stay on protected seller pages', () => {
  assert.equal(isPublicSellerPath('/admin/register'), true)
  assert.equal(safeSellerReturnPath('/admin/products'), '/admin/products')
  for (const value of ['https://evil.test', '//evil.test', '/admin/register', '/admin/../outside', '/admin/products?next=//evil.test', '/admin\\evil']) {
    assert.equal(safeSellerReturnPath(value), '/admin/dashboard')
  }
})

test('directory fallback selects one exact email only after authenticated subject', () => {
  const token = `e30.${Buffer.from(JSON.stringify({ sub: 'owner@example.test', exp: 2000 })).toString('base64url')}.sig`
  const email = authenticatedSubjectEmail(token)
  assert.equal(email, 'owner@example.test')
  const own = { id: 7, brandEmail: email, brandName: 'Owned' }
  const other = { id: 8, brandEmail: 'other@example.test', brandName: 'Owned' }
  assert.deepEqual(selectExactSellerByEmail([own, other], email), own)
  assert.equal(selectExactSellerByEmail([own, { ...own, id: 9 }], email), null)
  assert.equal(selectExactSellerByEmail([other], email), null)
  assert.equal(selectExactSellerByEmail([{ ...own, id: null }], email), null)
  assert.equal(selectExactSellerByEmail([own, { id: '8', brandEmail: 'other@example.test' }], email), null)
})
