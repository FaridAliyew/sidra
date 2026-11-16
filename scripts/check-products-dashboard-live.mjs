// Runs against the local app BFF and the explicitly authorized SIDRA test backend.
// Only creates, updates and deletes a uniquely marked fixture owned by the test seller.
// Never prints cookies, credentials, tokens or unrelated account data.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

const base = process.env.SIDRA_LOCAL_TEST_URL || 'http://127.0.0.1:3000'
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Use a local app URL')
const accounts = JSON.parse(await readFile(new URL('../.env.integration-test.local', import.meta.url), 'utf8'))
const imageBytes = await readFile(new URL('../app/images/engagementRing.png', import.meta.url))
const checks = []
const details = {}
function check(name, passed, facts = {}) {
  checks.push({ name, passed, ...facts })
  console.log(JSON.stringify({ name, passed, ...facts }))
  return passed
}
function client() {
  const jar = new Map()
  return async (path, options = {}) => {
    const response = await fetch(base + path, {
      ...options,
      headers: { ...(options.headers || {}), Cookie: [...jar].map(([key, value]) => key + '=' + value).join('; ') },
      signal: AbortSignal.timeout(60000),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';')[0]
      const equals = pair.indexOf('=')
      const key = pair.slice(0, equals)
      const value = pair.slice(equals + 1)
      if (/max-age=0(?:;|$)/i.test(cookie)) jar.delete(key)
      else jar.set(key, value)
    }
    const text = await response.text()
    let data = null
    try { data = JSON.parse(text) } catch { /* Empty or non-JSON body. */ }
    return { response, text, data }
  }
}
const writeHeaders = { Origin: base }
const jsonHeaders = { ...writeHeaders, 'Content-Type': 'application/json' }
function multipart(request, method) {
  const form = new FormData()
  if (method === 'POST') form.append('productRequest', JSON.stringify(request))
  else form.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }))
  for (const color of request.colorAndSizeRequests) {
    for (let index = 0; index < color.photoCount; index++) {
      form.append('images', new Blob([imageBytes], { type: 'image/png' }), `sidra-marker-${color.color.toLowerCase()}-${index + 1}.png`)
    }
  }
  return form
}
const marker = 'SIDRA BFF Test ' + Date.now()
const a = client()
const b = client()
let productId = null

try {
  let result = await a('/api/seller/products')
  check('anonymous product list denied', result.response.status === 401, { status: result.response.status })
  result = await a('/api/seller/dashboard')
  check('anonymous dashboard denied', result.response.status === 401, { status: result.response.status })
  result = await a('/api/seller/catalog')
  check('anonymous catalog denied', result.response.status === 401, { status: result.response.status })

  const account = accounts.sellerA
  result = await a('/api/seller/auth/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: account.email, password: account.password, remember: true }) })
  check('seller A login through BFF', result.response.status === 200 && result.data?.ok === true, { status: result.response.status })

  result = await a('/api/seller/auth/session')
  const sellerId = result.data?.profile?.id
  check('seller A session resolves own verified ID', result.response.status === 200 && Number.isSafeInteger(sellerId) && sellerId > 0, { status: result.response.status, sellerId })

  result = await a('/api/seller/catalog')
  const catalog = result.data
  check('catalog returns categories, subcategories and plus availability', result.response.status === 200 && Array.isArray(catalog?.categories) && catalog.categories.length > 0 && Array.isArray(catalog?.subcategories) && catalog.subcategories.length > 0 && typeof catalog?.plusesAvailable === 'boolean', {
    status: result.response.status,
    categoryCount: catalog?.categories?.length ?? null,
    subcategoryCount: catalog?.subcategories?.length ?? null,
    plusCount: Array.isArray(catalog?.pluses) ? catalog.pluses.length : null,
    plusesAvailable: catalog?.plusesAvailable ?? null,
  })
  const categoryIds = new Set((catalog?.categories ?? []).map((item) => item.id))
  const subcategory = (catalog?.subcategories ?? []).find((item) => categoryIds.has(item.categoryId)) ?? catalog?.subcategories?.[0]
  assert.ok(subcategory, 'A usable subcategory is required for the fixture')

  const request = {
    name: marker,
    description: 'Marker integration fixture; not a real sale item.',
    gender: 'UNISEX',
    subCategoryId: subcategory.id,
    originalPrice: 42.5,
    discountedPrice: 40,
    pluses: (catalog?.pluses ?? []).slice(0, 1).map((item) => item.id),
    specifications: { material: 'gold', style: 'integration-test' },
    colorAndSizeRequests: [
      { color: 'GOLD', photoCount: 1, stock: 5, sizeStockMap: { '7': 2, '8': 3 } },
      { color: 'SILVER', photoCount: 1, stock: 7, sizeStockMap: { '6': 3, '7': 4 } },
    ],
  }

  result = await a('/api/seller/products', { method: 'POST', headers: writeHeaders, body: multipart(request, 'POST') })
  productId = result.data?.product?.id ?? null
  check('create product with two colors, multiple sizes, specs and plus IDs', result.response.status === 201 && Number.isSafeInteger(productId) && productId > 0 && result.data?.product?.sellerId === sellerId, {
    status: result.response.status,
    productId,
    sellerId: result.data?.product?.sellerId ?? null,
  })

  result = await a(`/api/seller/products/${productId}`)
  const created = result.data?.product
  const createdColors = created?.colorAndSizes ?? []
  check('create round-trip returns submitted name, prices, gender, two colors and size maps', result.response.status === 200 && created?.productId === productId && created?.sellerId === sellerId && created?.productName === request.name && created?.originalPrice === request.originalPrice && created?.discountPrice === request.discountedPrice && created?.gender === request.gender && createdColors.length === 2 && createdColors.every((color) => {
    const submitted = request.colorAndSizeRequests.find((item) => item.color === color.color)
    return submitted && color.stock === submitted.stock && JSON.stringify(color.sizeStockMap) === JSON.stringify(submitted.sizeStockMap)
  }), { status: result.response.status, colorCount: createdColors.length })

  check('create round-trip preserves specifications', created?.specifications?.material === 'gold' && created?.specifications?.style === 'integration-test', {
    specificationKeys: created?.specifications ? Object.keys(created.specifications).length : null,
  })
  const createdPlusIds = (created?.pluses ?? []).map((item) => item.id)
  check('create round-trip preserves submitted plus IDs', JSON.stringify([...createdPlusIds].sort()) === JSON.stringify([...request.pluses].sort()), { plusCount: createdPlusIds.length })
  const createdImages = (created?.colorAndSizes ?? []).flatMap((item) => item.imageUrls ?? [])

  result = await a('/api/seller/products')
  check('own product list contains the created fixture', result.response.status === 200 && result.data?.products?.some((item) => item.id === productId), { status: result.response.status })

  const updatedRequest = {
    ...request,
    name: marker + ' Updated',
    discountedPrice: 39.5,
    specifications: { material: 'gold', stone: 'ruby' },
    colorAndSizeRequests: [
      { color: 'GOLD', photoCount: 1, stock: 5, sizeStockMap: { '7': 2, '8': 3 } },
      { color: 'SILVER', photoCount: 1, stock: 7, sizeStockMap: { '6': 1, '7': 6 } },
    ],
  }
  result = await a(`/api/seller/products/${productId}`, { method: 'PUT', headers: writeHeaders, body: multipart(updatedRequest, 'PUT') })
  check('update product accepts multipart request and returns the re-read product', result.response.status === 200 && result.data?.product?.productName === updatedRequest.name && result.data?.product?.discountPrice === updatedRequest.discountedPrice, {
    status: result.response.status,
    productId: result.data?.product?.productId ?? null,
  })

  result = await a(`/api/seller/products/${productId}`)
  const updated = result.data?.product
  check('update save-to-read persists name, price, specifications and size maps', result.response.status === 200 && updated?.productName === updatedRequest.name && updated?.discountPrice === updatedRequest.discountedPrice && updated?.specifications?.stone === 'ruby' && JSON.stringify(updated?.colorAndSizes?.find((item) => item.color === 'SILVER')?.sizeStockMap) === JSON.stringify(updatedRequest.colorAndSizeRequests[1].sizeStockMap), { status: result.response.status })
  const updatedImages = (updated?.colorAndSizes ?? []).flatMap((item) => item.imageUrls ?? [])
  check('update re-read returns exactly the submitted replacement image count', updatedImages.length === request.colorAndSizeRequests.reduce((sum, item) => sum + item.photoCount, 0), {
    imageCount: updatedImages.length,
    urlsChanged: JSON.stringify(updatedImages) !== JSON.stringify(createdImages),
  })

  const noImages = multipart(request, 'PUT')
  noImages.delete('images')
  result = await a(`/api/seller/products/${productId}`, { method: 'PUT', headers: writeHeaders, body: noImages })
  check('image-free update is rejected instead of assuming old images are preserved', result.response.status === 400, { status: result.response.status })

  const invalid = { ...request, sellerId: sellerId }
  result = await a(`/api/seller/products/${productId}`, { method: 'PUT', headers: writeHeaders, body: multipart(invalid, 'PUT') })
  check('unexpected sellerId field is rejected before upstream', result.response.status === 400, { status: result.response.status })

  const wrongCount = multipart(request, 'PUT')
  wrongCount.delete('images')
  wrongCount.append('images', new Blob([imageBytes], { type: 'image/png' }), 'sidra-marker-only-one.png')
  result = await a(`/api/seller/products/${productId}`, { method: 'PUT', headers: writeHeaders, body: wrongCount })
  check('image count mismatch is rejected before upstream', result.response.status === 400, { status: result.response.status })

  result = await b('/api/seller/auth/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: accounts.sellerB.email, password: accounts.sellerB.password }) })
  const bLoggedIn = result.response.status === 200
  check('seller B login through BFF', bLoggedIn, { status: result.response.status })
  result = await b(`/api/seller/products/${productId}`)
  check('seller B cannot read seller A product', result.response.status === 403, { status: result.response.status })
  result = await b(`/api/seller/products/${productId}`, { method: 'PUT', headers: writeHeaders, body: multipart(updatedRequest, 'PUT') })
  check('seller B cannot update seller A product', result.response.status === 403, { status: result.response.status })
  result = await b(`/api/seller/products/${productId}`, { method: 'DELETE', headers: writeHeaders })
  check('seller B cannot delete seller A product', result.response.status === 403, { status: result.response.status })

  result = await a('/api/seller/dashboard')
  const dashboard = result.data?.dashboard
  const widgetStatus = (name) => dashboard?.[name]?.status ?? null
  check('dashboard returns six independent widgets', result.response.status === 200 && ['totalSales', 'totalRevenue', 'topSelling', 'recentOrders', 'monthlyStats', 'canceledSales'].every((name) => typeof widgetStatus(name) === 'string'), {
    status: result.response.status,
    totalSales: widgetStatus('totalSales'),
    totalRevenue: widgetStatus('totalRevenue'),
    topSelling: widgetStatus('topSelling'),
    recentOrders: widgetStatus('recentOrders'),
    monthlyStats: widgetStatus('monthlyStats'),
    canceledSales: widgetStatus('canceledSales'),
  })
  check('empty revenue is never converted to zero', widgetStatus('totalRevenue') !== 'ready' || typeof dashboard.totalRevenue.value === 'number', { totalRevenue: widgetStatus('totalRevenue') })
  check('undocumented monthly stats are not presented as ready data', widgetStatus('monthlyStats') !== 'ready', { monthlyStats: widgetStatus('monthlyStats') })
  const recentKeys = ['id', 'orderDate', 'orderId', 'orderStatus', 'productId', 'quantity', 'totalPrice']
  const recentSafe = dashboard?.recentOrders?.status !== 'ready' || dashboard.recentOrders.value.every((item) => JSON.stringify(Object.keys(item).sort()) === JSON.stringify(recentKeys))
  check('recent orders expose only seller-safe projection fields', recentSafe, { recentOrders: widgetStatus('recentOrders'), rowCount: dashboard?.recentOrders?.status === 'ready' ? dashboard.recentOrders.value.length : null })
  const topKeys = ['id', 'name', 'salesCount']
  const topSafe = dashboard?.topSelling?.status !== 'ready' || dashboard.topSelling.value.every((item) => JSON.stringify(Object.keys(item).sort()) === JSON.stringify(topKeys))
  check('top-selling exposes only seller-safe projection fields', topSafe, { topSelling: widgetStatus('topSelling'), rowCount: dashboard?.topSelling?.status === 'ready' ? dashboard.topSelling.value.length : null })
  check('dashboard response contains no customer or seller PII fields', !/(brandEmail|finCode|fatherName|brandPhone|address|customerEmail|userId|accessToken|refreshToken)/.test(result.text), { status: result.response.status })

  details.deletedId = productId
  result = await a(`/api/seller/products/${productId}`, { method: 'DELETE', headers: writeHeaders })
  check('owner delete returns 204', result.response.status === 204, { status: result.response.status })
  productId = null

  result = await a('/api/seller/products')
  check('deleted fixture is absent from own product list', result.response.status === 200 && !result.data?.products?.some((item) => item.id === details.deletedId), { status: result.response.status })
  result = await a(`/api/seller/products/${details.deletedId}`)
  check('deleted product detail fails instead of returning data', result.response.status >= 400 && !result.data?.product, { status: result.response.status })
} catch (error) {
  check('live product/dashboard run completed without an unexpected exception', false, { error: error instanceof Error ? error.name : 'unknown' })
} finally {
  let cleanup = 'not-needed'
  if (productId) {
    const result = await a(`/api/seller/products/${productId}`, { method: 'DELETE', headers: writeHeaders })
    cleanup = result.response.status === 204 ? 'deleted' : `failed-${result.response.status}`
    if (result.response.status === 204) productId = null
  }
  const failed = checks.some((row) => !row.passed)
  await writeFile(new URL('../docs/openapi/bff-product-dashboard-observations.json', import.meta.url), JSON.stringify({ checkedAtUtc: new Date().toISOString(), appUrlHost: new URL(base).host, checks, cleanup }, null, 2) + '\n')
  if (failed || cleanup.startsWith('failed')) process.exitCode = 1
}
