import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'
import ts from 'typescript'
function load(file, imports = {}) {
  const scope = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
    { module: scope, exports: scope.exports, require: key => imports[key] })
  return scope.exports
}
class WorkspaceClientError extends Error { constructor(status, uncertain = false) { super('Denied or uncertain'); this.status = status; this.uncertain = uncertain } }
function environment() {
  const state = { status: 'DRAFT', sellerId: 7, posts: 0, acknowledged: false, persist: true, failure: null, calls: [] }
  const values = new Map()
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
  const api = load('lib/seller-workspace/confirmed-actions.ts', { './client': { WorkspaceClientError, workspaceRequest: async (key, params, data, signal, actor) => {
    assert.equal(actor, 7); state.calls.push(key)
    if (key === 'onboarding') return { sellerId: state.sellerId, status: state.status }
    if (key === 'submitOnboarding') { state.posts++; if (state.failure) throw state.failure; if (state.persist) state.status = 'SUBMITTED'; return { sellerId: 7, status: 'SUBMITTED' } }
    if (key === 'saveOnboarding') return { sellerId: 7, status: state.status }
    if (key === 'communication') return { id: 2, sellerId: state.sellerId, officialNotice: { id: 3, caseId: 2, sellerId: state.sellerId, acknowledgedAt: state.acknowledged ? '2026-11-21T12:00:00Z' : null } }
    if (key === 'acknowledgeCommunication') { state.posts++; if (state.persist) state.acknowledged = true; return {} }
    throw Error('Unexpected action')
  } } })
  return { api, state, storage }
}
test('onboarding success requires actual own SUBMITTED readback and never repeats an already submitted application', async () => {
  const e = environment(); await e.api.submitSellerOnboarding(7, e.storage); await e.api.submitSellerOnboarding(7, e.storage)
  assert.equal(e.state.posts, 1); assert.deepEqual(e.state.calls.slice(0, 4), ['onboarding', 'saveOnboarding', 'submitOnboarding', 'onboarding'])
})
test('optimistic submission without persistence is not success and cannot be repeated after remount', async () => {
  const e = environment(); e.state.persist = false
  await assert.rejects(e.api.submitSellerOnboarding(7, e.storage), /not confirmed/)
  await assert.rejects(e.api.submitSellerOnboarding(7, e.storage), /previous submission/)
  assert.equal(e.state.posts, 1)
})
test('uncertain POST stays protected while a definitive 403 may be retried after permission is fixed', async () => {
  const e = environment(); e.state.failure = new WorkspaceClientError(504, true)
  await assert.rejects(e.api.submitSellerOnboarding(7, e.storage)); e.state.failure = null
  await assert.rejects(e.api.submitSellerOnboarding(7, e.storage), /previous submission/)
  const denied = environment(); denied.state.failure = new WorkspaceClientError(403)
  await assert.rejects(denied.api.submitSellerOnboarding(7, denied.storage)); denied.state.failure = null
  await denied.api.submitSellerOnboarding(7, denied.storage); assert.equal(denied.state.posts, 2)
})
test('foreign onboarding records and unavailable retry storage prevent writes', async () => {
  const e = environment(); e.state.sellerId = 8
  await assert.rejects(e.api.submitSellerOnboarding(7, e.storage), /match/); assert.equal(e.state.posts, 0)
  e.state.sellerId = 7; e.storage.setItem = () => { throw Error('Storage denied') }
  await assert.rejects(e.api.submitSellerOnboarding(7, e.storage), /Storage denied/); assert.equal(e.state.posts, 0)
})
test('exact own notice is acknowledged and separately read; already acknowledged does not POST again', async () => {
  const e = environment(); await e.api.acknowledgeSellerNotice(7, 2, 3); await e.api.acknowledgeSellerNotice(7, 2, 3)
  assert.equal(e.state.posts, 1)
})
test('foreign notices, wrong notice IDs and optimistic acknowledgements do not report success', async () => {
  const e = environment(); e.state.sellerId = 8
  await assert.rejects(e.api.acknowledgeSellerNotice(7, 2, 3), /match/); e.state.sellerId = 7
  await assert.rejects(e.api.acknowledgeSellerNotice(7, 2, 4), /verified/); assert.equal(e.state.posts, 0)
  e.state.persist = false; await assert.rejects(e.api.acknowledgeSellerNotice(7, 2, 3), /not confirmed/)
})
test('agreement fees keep all actual tax categories, raw rates and currency; absent fees remain unknown', () => {
  const { agreementFeeRows, agreementFeeDetails } = load('app/admin/_components/agreement-api-data.ts', { '@/lib/seller-workspace/validation': { isObject: value => value && typeof value === 'object' && !Array.isArray(value) } })
  const value = { feeSchedules: [{ taxCategory: 'GOLD', commissionRate: 0.1, paymentFeeRate: 0.02, listingFeeAmount: 3, currency: 'AZN' }, { taxCategory: 'GENERAL', commissionRate: 0.2 }] }
  const rows = agreementFeeRows(value); assert.match(rows[0][1], /GOLD: 0.1/); assert.match(rows[0][1], /GENERAL: 0.2/)
  assert.match(agreementFeeDetails(value), /Listing fee: 3 AZN/); assert.equal(agreementFeeRows(null)[0][1], '—')
})
