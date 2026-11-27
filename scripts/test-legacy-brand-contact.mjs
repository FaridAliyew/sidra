import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'
const require = createRequire(import.meta.url), ts = require('typescript'), scope = { exports: {} }
const code = ts.transpileModule(readFileSync('lib/seller-workspace/legacy-brand-contact.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
vm.runInNewContext(code, { module: scope, exports: scope.exports, require: key => { assert.equal(key, './client'); return {} } })
const { legacyBrandContact } = scope.exports
test('only existing business contact fields of the exact seller can seed a new profile', () => {
  const result = legacyBrandContact({ profile: { id: 7, brandName: 'Actual brand', brandEmail: 'business@example.test', brandPhone: '+994000000000' } }, 7)
  assert.equal(result.sellerId, 7); assert.equal(result.displayName, 'Actual brand')
  assert.equal(result.contactEmail, 'business@example.test'); assert.equal(result.supportPhone, '+994000000000')
})
test('account login contacts and personal names are never relabelled as brand data', () => {
  assert.equal(legacyBrandContact({ profile: { id: 7, fullName: 'Personal name', email: 'login@example.test', phone: '+994000000000' } }, 7), null)
  const result = legacyBrandContact({ profile: { id: 7, fullName: 'Personal name', brandEmail: 'business@example.test', brandPhone: '+994000000000' } }, 7)
  assert.equal(result.displayName, undefined)
})
test('foreign, missing and invalid seller identity cannot supply contact fields', () => {
  const data = { profile: { id: 8, brandEmail: 'business@example.test', brandPhone: '+994000000000' } }
  assert.equal(legacyBrandContact(data, 7), null)
  assert.equal(legacyBrandContact(data, 0), null)
  assert.equal(legacyBrandContact({ profile: [] }, 7), null)
  assert.equal(legacyBrandContact(null, 7), null)
})
test('partial or blank business contacts remain unavailable instead of acquiring defaults', () => {
  for (const fields of [{ brandEmail: '', brandPhone: '+994000000000' }, { brandEmail: 'business@example.test', brandPhone: ' ' }, { brandEmail: 'business@example.test' }]) {
    assert.equal(legacyBrandContact({ profile: { id: 7, ...fields } }, 7), null)
  }
})

class ClientError extends Error { constructor(status) { super('Service response'); this.status = status } }
function saveEnvironment(status = 200, legacySellerId = 7) {
  const calls = [], state = { profile: { sellerId: 7, contactEmail: 'fresh-business@example.test', supportPhone: '+994111111111' }, writes: 0, legacyReads: 0 }
  const testScope = { exports: {} }
  vm.runInNewContext(code, { module: testScope, exports: testScope.exports, require: () => ({ WorkspaceClientError: ClientError,
    workspaceRequest: async (operation, params, body, signal, actor) => {
      calls.push({ operation, body, actor })
      if (operation === 'profile') { if (!state.writes && status !== 200) throw new ClientError(status); return state.profile }
      if (operation === 'saveProfile') { state.writes++; state.profile = { sellerId: 7, ...body }; return state.profile }
      throw Error('Unexpected operation')
    },
  }), fetch: async () => { state.legacyReads++; return { ok: true, json: async () => ({ profile: { id: legacySellerId, brandEmail: 'legacy-business@example.test', brandPhone: '+994000000000' } }) } } })
  return { ...testScope.exports, state, calls }
}
test('a profile save re-reads the current business contacts and preserves another form changes', async () => {
  const env = saveEnvironment()
  const result = await env.saveBrandProfile(7, { name: 'Actual brand', description: 'Actual about text' })
  assert.equal(env.state.legacyReads, 0)
  assert.equal(result.profile.contactEmail, 'fresh-business@example.test')
  assert.equal(result.profile.supportPhone, '+994111111111')
  assert.equal(env.calls.map(call => call.operation).join(','), 'profile,saveProfile,profile')
  assert.ok(env.calls.every(call => call.actor === 7))
})
test('only a canonical 404 permits same-owner legacy business contact fallback', async () => {
  const env = saveEnvironment(404)
  const result = await env.saveBrandProfile(7, { name: 'Actual brand', description: 'Actual about text' })
  assert.equal(result.usedLegacyContacts, true)
  assert.equal(result.profile.contactEmail, 'legacy-business@example.test')
  assert.equal(env.state.legacyReads, 1); assert.equal(env.state.writes, 1)
  for (const status of [403, 500]) {
    const denied = saveEnvironment(status)
    await assert.rejects(denied.saveBrandProfile(7, { name: 'Actual', description: 'Actual' }))
    assert.equal(denied.state.legacyReads, 0); assert.equal(denied.state.writes, 0)
  }
})
test('foreign legacy contact data cannot be written to the current profile', async () => {
  const env = saveEnvironment(404, 8)
  await assert.rejects(env.saveBrandProfile(7, { name: 'Actual', description: 'Actual' }))
  assert.equal(env.state.writes, 0)
})

test('business contact save preserves an existing public brand name and about text', async () => {
  const env = saveEnvironment()
  env.state.profile.displayName = 'Existing public brand'
  env.state.profile.about = 'Existing about text'
  const profile = await env.saveBusinessContactProfile(7, { tradeName: 'Actual legal alias', email: 'new-business@example.test', phone: '+905321234567' })
  assert.equal(profile.displayName, 'Existing public brand'); assert.equal(profile.about, 'Existing about text')
  assert.equal(profile.contactEmail, 'new-business@example.test'); assert.equal(profile.supportPhone, '+905321234567')
  const body = env.calls.find(call => call.operation === 'saveProfile').body
  assert.equal(Object.hasOwn(body, 'jurisdiction'), false); assert.equal(Object.hasOwn(body, 'countryCode'), false)
})
test('an absent profile can use only explicitly entered business contacts and alias', async () => {
  const env = saveEnvironment(404)
  const profile = await env.saveBusinessContactProfile(7, { tradeName: 'Actual brand alias', email: 'business@example.test', phone: '+994501234567' })
  assert.equal(profile.displayName, 'Actual brand alias')
  assert.equal(env.state.legacyReads, 0)
  assert.equal(env.calls.find(call => call.operation === 'saveProfile').body.about, undefined)
})
test('business contact rejection and invalid values cannot silently bypass permission or invent fields', async () => {
  const env = saveEnvironment(403)
  await assert.rejects(env.saveBusinessContactProfile(7, { tradeName: 'Actual', email: 'business@example.test', phone: '+994501234567' }))
  assert.equal(env.state.writes, 0); assert.equal(env.state.legacyReads, 0)
  const invalid = saveEnvironment()
  await assert.rejects(invalid.saveBusinessContactProfile(7, { tradeName: '', email: 'business@example.test', phone: 'unknown' }))
  assert.equal(invalid.calls.length, 0)
})
