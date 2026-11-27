// Existing synthetic account and an existing draft only. No create/delete/publish or browser session changes.
import fs from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'
const listingId = Number(process.argv.find(value => value.startsWith('--listing='))?.slice(10))
if (!Number.isSafeInteger(listingId) || listingId < 1) throw Error('Pass the existing synthetic listing ID with --listing=')
const credentials = JSON.parse(await fs.readFile('.env.integration-test.local', 'utf8')).sellerA
const base = 'http://127.0.0.1:3000', rows = []
const result = { testAccountOnly: true, browserStateUnchanged: true, listingId, sameValueWriteAttempted: false, rows }
const restorePath = '.env.canonical-editor-restore.local'
let cookie = ''
let writePurpose = 'sameValue'
async function request(path, method = 'GET', body) {
  const response = await fetch(base + path, { method, headers: { Origin: base,
    ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
  body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(35000) })
  const data = await response.json().catch(() => null)
  rows.push({ path, method, status: response.status })
  if (path.endsWith('/login') && response.ok) cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  if (!response.ok) throw Error(path + ': HTTP ' + response.status)
  return data
}
async function load(file, imports) {
  const scope = { exports: {} }
  const code = ts.transpileModule(await fs.readFile(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(code, { module: scope, exports: scope.exports, URL, require: key => {
    if (!Object.hasOwn(imports, key)) throw Error('Unexpected import ' + key)
    return imports[key]
  } })
  return scope.exports
}
try {
  const upstream = await fetch('https://seller-api.sidra.gold/api/v1/auth/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: credentials.email, password: credentials.password }), signal: AbortSignal.timeout(25000) })
  rows.push({ service: 'seller', path: '/api/v1/auth/login', method: 'POST', status: upstream.status,
    requestId: upstream.headers.get('x-request-id') || upstream.headers.get('cf-ray') })
  await upstream.arrayBuffer() // Never record a token or credential-bearing response.
  if (!upstream.ok) throw Error('Upstream seller login HTTP ' + upstream.status)
  await request('/api/seller/auth/login', 'POST', { email: credentials.email, password: credentials.password })
  const session = await request('/api/seller/auth/session')
  const actorId = session.profile?.id
  if (!Number.isSafeInteger(actorId) || actorId < 1) throw Error('Test seller identity could not be verified')
  const listingRequest = await load('lib/seller-workspace/listing-request.ts', {})
  const editor = await load('lib/seller-workspace/canonical-editor.ts', { './listing-request': listingRequest, './client': {
    workspaceRequest: async (key, params, body) => {
      if (key !== 'listing' && key !== 'updateListing') throw Error('Unexpected action')
      if (key === 'updateListing') result[writePurpose + 'WriteAttempted'] = true
      const data = key === 'listing'
        ? await request('/api/seller/workspace/listing?productId=' + params.productId)
        : await request('/api/seller/workspace/updateListing', 'PUT', { params, data: body })
      return data.data
    },
  } })
  const listing = await editor.readCanonicalEdit(actorId, listingId)
  result.ownListingReadVerified = true
  const directory = await request('/api/seller/catalog')
  if (process.argv.includes('--write-same') || process.argv.includes('--change-and-restore')) {
    if (listing.publishStatus !== 'DRAFT') throw Error('The retained test listing is not an unpublished DRAFT; no write was sent')
    const fields = { name: listing.name, description: listing.description,
      originalPrice: String(listing.originalPrice), gender: listing.gender || '',
      categoryId: listing.categoryId ? String(listing.categoryId) : '', subCategoryId: listing.subCategoryId ? String(listing.subCategoryId) : '' }
    if (process.argv.includes('--change-and-restore')) {
      if (listing.name !== listing.name.trim()) throw Error('The test name cannot be restored exactly with this editor; no change was sent')
      const probeName = 'SIDRA canonical editor check ' + Date.now()
      // Exclusive recovery file: an earlier un-restored fixture must not be overwritten.
      await fs.writeFile(restorePath, JSON.stringify({ actorId, listingId, originalName: listing.name, probeName }), { flag: 'wx' })
      result.sameValueWriteAttempted = false
      try {
        writePurpose = 'changedValue'
        await editor.saveCanonicalEdit(actorId, listingId, { ...fields, name: probeName }, [], directory)
        result.changedNamePersisted = true
      } finally {
        const latest = await editor.readCanonicalEdit(actorId, listingId)
        if (latest.name === probeName) {
          writePurpose = 'restore'
          await editor.saveCanonicalEdit(actorId, listingId, { ...fields, name: listing.name,
            description: latest.description, originalPrice: String(latest.originalPrice) }, [], directory)
          result.originalNameRestored = true
          await fs.unlink(restorePath)
        } else if (latest.name === listing.name) {
          result.originalNameRestored = true
          await fs.unlink(restorePath)
        } else throw Error('The fixture name changed independently. Recovery information retained in ' + restorePath)
      }
    } else {
      await editor.saveCanonicalEdit(actorId, listingId, fields, [], directory)
      result.sameFieldsPersisted = true
    }
  }
} catch (error) { result.blocked = error.message; process.exitCode = 1 }
try { await fs.access(restorePath); result.pendingRecoveryFile = restorePath; process.exitCode = 1 } catch { /* No pending fixture recovery. */ }
result.checkedAtUtc = new Date().toISOString()
await fs.writeFile('docs/admin-api-integration-only/canonical-editor-live.json', JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
