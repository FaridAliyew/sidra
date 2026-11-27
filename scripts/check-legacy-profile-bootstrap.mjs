// Existing synthetic seller only. No new account, role change or store publication.
import fs from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'
const credentials = JSON.parse(await fs.readFile('.env.integration-test.local', 'utf8')).sellerA
const base = 'http://127.0.0.1:3000', rows = []
let cookie = '', actorId
const result = { testAccountOnly: true, browserStateUnchanged: true, writeAttempted: false, rows }
async function request(path, method = 'GET', body, expected = actorId) {
  const response = await fetch(base + path, { method, headers: { Origin: base,
    ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(expected ? { 'X-Sidra-Seller-Id': String(expected) } : {}) },
  body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(35000) })
  const data = await response.json().catch(() => null)
  rows.push({ path, method, status: response.status })
  if (path.endsWith('/login') && response.ok) cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  return { status: response.status, data }
}
try {
  const login = await request('/api/seller/auth/login', 'POST', { email: credentials.email, password: credentials.password })
  if (login.status !== 200) throw Error('Test seller login HTTP ' + login.status)
  const session = await request('/api/seller/auth/session')
  actorId = session.data?.profile?.id
  if (!Number.isSafeInteger(actorId) || actorId < 1) throw Error('The test seller identity could not be verified')
  const before = await request('/api/seller/workspace/profile')
  result.absentBeforeSave = before.status === 404
  if (![200, 404].includes(before.status)) throw Error('The current profile could not be read: HTTP ' + before.status)
  const guard = await request('/api/seller/workspace/profile', 'GET', undefined, actorId + 1)
  result.mismatchedActorRejected = guard.status === 403
  if (!result.mismatchedActorRejected) throw Error('The frontend actor-context guard did not reject a mismatched identity')
  let payload
  if (before.status === 404) {
    const legacy = await request('/api/seller/profile')
    if (legacy.status !== 200) throw Error('Legacy business contacts HTTP ' + legacy.status)
    const scope = { exports: {} }
    const code = ts.transpileModule(await fs.readFile('lib/seller-workspace/legacy-brand-contact.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText
    vm.runInNewContext(code, { module: scope, exports: scope.exports, require: () => ({}) })
    const contact = scope.exports.legacyBrandContact(legacy.data, actorId)
    if (!contact?.displayName) throw Error('Actual stored business name/contact context is unavailable; no defaults were supplied')
    payload = { displayName: contact.displayName, contactEmail: contact.contactEmail, supportPhone: contact.supportPhone,
      about: 'Synthetic seller profile used for admin integration verification.' }
    result.contactSource = 'authenticated legacy business profile'
  } else {
    const current = before.data?.data
    if (current?.sellerId !== actorId) throw Error('The current profile is not owned by this test seller')
    payload = { displayName: current.displayName, contactEmail: current.contactEmail, supportPhone: current.supportPhone,
      ...(current.about == null ? {} : { about: current.about }) }
  }
  if (process.argv.includes('--write-owned-profile')) {
    result.writeAttempted = true
    const saved = await request('/api/seller/workspace/saveProfile', 'PUT', { params: {}, data: payload })
    const after = await request('/api/seller/workspace/profile')
    result.writeStatus = saved.status
    result.verifiedAfterSave = saved.status === 200 && after.status === 200 && after.data?.data?.sellerId === actorId
      && Object.entries(payload).every(([key, value]) => after.data.data[key] === value)
    if (!result.verifiedAfterSave) throw Error('Profile persistence was not confirmed')
    result.retainedSyntheticProfileSellerId = actorId
  }
} catch (error) { result.blocked = error.message; process.exitCode = 1 }
result.checkedAtUtc = new Date().toISOString()
await fs.writeFile('docs/admin-api-integration-only/legacy-profile-bootstrap-live.json', JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
