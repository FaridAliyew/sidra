import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import vm from 'node:vm'
import test from 'node:test'

const require = createRequire(import.meta.url), ts = require('typescript')
const code = ts.transpileModule(readFileSync('lib/seller-workspace/commerce-actions.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
class ClientError extends Error { constructor(status, uncertain = false) { super('Mock error'); this.status = status; this.uncertain = uncertain } }
const values = { weight: '0.35', length: '20', width: '15', height: '10', declared: '65', declaredCurrency: 'EUR', seal: 'REAL-SEAL', tracking: 'TRACK-22' }
const rejection = { resolution: 'Reject Return', issueNow: false, shipping: false, deductFee: false, notes: 'Actual rejection reason', internalNote: 'Actual internal note' }
function environment() {
  const calls = [], storage = new Map(), scope = { exports: {} }
  const state = {
    order: { sellerId: 7, sellerOrderId: 22, status: 'PROCESSING', currency: 'EUR', carrierName: 'PTT', trackingNumber: 'TRACK-22' },
    workflow: { sellerId: 7, sellerOrderId: 22, packageCount: 2, weightGrams: 350, lengthMm: 200, widthMm: 150, heightMm: 100,
      declaredValue: 65, declaredCurrency: 'EUR', sealNumber: 'REAL-SEAL', pickedAt: '2026-11-21T01:00:00Z', packedAt: '2026-11-21T02:00:00Z', missingRequiredGates: [] },
    return: { sellerId: 7, sellerOrderId: 22, id: 33, state: 'REQUESTED' }, failure: null,
  }
  async function workspaceRequest(operation, params, body) {
    calls.push({ operation, params: structuredClone(params), body: structuredClone(body) })
    if (operation === state.failure?.operation) throw state.failure.error
    if (operation === 'workflow') return structuredClone(state.workflow)
    if (operation === 'order') return structuredClone(state.order)
    if (operation === 'return') return structuredClone(state.return)
    if (operation === 'savePackage' || operation === 'saveSeal') { Object.assign(state.workflow, body); if (operation === 'saveSeal' && state.changeCurrencyOnSeal) state.workflow.declaredCurrency = state.changeCurrencyOnSeal; return structuredClone(state.workflow) }
    if (operation === 'saveShipping') { Object.assign(state.order, body); if (state.changeStateOnShipping) state.order.status = 'SHIPPED'; return structuredClone(state.order) }
    if (operation === 'shipOrder') { if (!state.skipPersistence) state.order.status = 'SHIPPED'; return { ...structuredClone(state.order), status: 'SHIPPED' } }
    if (operation === 'reviewReturn') { if (!state.skipPersistence) state.return.state = 'REJECTED'; return { ...structuredClone(state.return), state: 'REJECTED' } }
    throw Error('Unexpected operation ' + operation)
  }
  vm.runInNewContext(code, { module: scope, exports: scope.exports, crypto: { randomUUID },
    sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    require: key => { assert.equal(key, './client'); return { workspaceRequest, WorkspaceClientError: ClientError } },
  })
  return { ...scope.exports, calls, state, storage, writes: () => calls.filter(call => !['order', 'workflow', 'return'].includes(call.operation)) }
}
test('shipment save preserves the server package count, converts exact units, and never picks/packs/ships', async () => {
  const env = environment()
  env.state.workflow.weightGrams = 100; env.state.workflow.sealNumber = 'OLD'; env.state.order.trackingNumber = 'OLD-TRACK'
  const result = await env.saveShipmentServerDraft(7, 22, values, 'PTT')
  assert.equal(result.confirmed.length, 3)
  assert.equal(env.writes().map(call => call.operation).join(','), 'savePackage,saveSeal,saveShipping')
  assert.equal(env.writes()[0].body.packageCount, 2)
  assert.equal(env.writes()[0].body.weightGrams, 350)
})
test('missing package count and mismatched input units cause gaps instead of invented count/currency', async () => {
  const env = environment()
  delete env.state.workflow.packageCount
  env.state.order.currency = 'AZN'; env.state.workflow.declaredCurrency = 'AZN'; env.state.order.trackingNumber = 'OLD-TRACK'
  const result = await env.saveShipmentServerDraft(7, 22, values, 'PTT')
  assert.equal(env.writes().map(call => call.operation).join(','), 'saveShipping')
  assert.equal(result.gaps.length, 3)
})
test('an explicitly entered AZN amount uses the actual declared unit without any currency conversion', async () => {
  const env = environment()
  env.state.workflow.declaredCurrency = 'AZN'; env.state.workflow.sealNumber = 'OLD'
  await env.saveShipmentServerDraft(7, 22, { ...values, declaredCurrency: 'AZN' }, 'PTT')
  assert.equal(env.writes().length, 1)
  assert.equal(env.writes()[0].operation, 'saveSeal')
  assert.equal(env.writes()[0].body.declaredValue, 65)
  assert.equal(Object.hasOwn(env.writes()[0].body, 'declaredCurrency'), false)
})
test('a service response changing the monetary unit cannot be reported as a confirmed seal/value save', async () => {
  const env = environment()
  env.state.workflow.declaredCurrency = 'AZN'; env.state.workflow.sealNumber = 'OLD'; env.state.changeCurrencyOnSeal = 'EUR'
  await assert.rejects(env.saveShipmentServerDraft(7, 22, { ...values, declaredCurrency: 'AZN' }, 'PTT'), /declared currency changed/)
  assert.equal(env.writes().map(call => call.operation).join(','), 'saveSeal')
})
test('fractional millimetres are not silently rounded or submitted', async () => {
  const env = environment()
  await env.saveShipmentServerDraft(7, 22, { ...values, length: '20.01' }, 'PTT')
  assert.equal(env.writes().length, 0)
})
test('partial saves retain confirmed work and stop after a failed write', async () => {
  const env = environment()
  env.state.workflow.weightGrams = 100; env.state.workflow.sealNumber = 'OLD'
  env.state.failure = { operation: 'saveSeal', error: new ClientError(403) }
  await assert.rejects(env.saveShipmentServerDraft(7, 22, values, 'PTT'), /Already confirmed: package measurements/)
  assert.equal(env.writes().map(call => call.operation).join(','), 'savePackage,saveSeal')
})
test('a changed order state during draft saving is reported rather than claiming an unchanged shipment', async () => {
  const env = environment()
  env.state.order.trackingNumber = 'OLD-TRACK'; env.state.changeStateOnShipping = true
  await assert.rejects(env.saveShipmentServerDraft(7, 22, values, 'PTT'), /changed order state/)
  assert.equal(env.writes().map(call => call.operation).join(','), 'saveShipping')
})
test('shipping requires actual ready gates, matching data and no unconfirmed local evidence', async () => {
  for (const mutate of [env => { env.state.workflow.missingRequiredGates = ['PICKED'] }, env => { delete env.state.workflow.missingRequiredGates }, env => { env.state.workflow.lengthMm = 999 }, env => { env.state.order.sellerId = 8 }]) {
    const env = environment(); mutate(env)
    await assert.rejects(env.shipPreparedOrder(7, 22, values, 'PTT', false))
    assert.equal(env.writes().length, 0)
  }
  const env = environment()
  await assert.rejects(env.shipPreparedOrder(7, 22, values, 'PTT', true), /evidence files are still local/)
  assert.equal(env.writes().length, 0)
})
test('ready shipping sends only ship once and verifies the final order status', async () => {
  const env = environment()
  assert.equal((await env.shipPreparedOrder(7, 22, values, 'PTT', false)).alreadyConfirmed, false)
  assert.equal((await env.shipPreparedOrder(7, 22, values, 'PTT', false)).alreadyConfirmed, true)
  assert.equal(env.writes().map(call => call.operation).join(','), 'shipOrder')
})
test('uncertain transition blocks duplicate writes until the server confirms the result', async () => {
  const env = environment()
  env.state.failure = { operation: 'shipOrder', error: new ClientError(504, true) }
  await assert.rejects(env.shipPreparedOrder(7, 22, values, 'PTT', false))
  env.state.failure = null
  await assert.rejects(env.shipPreparedOrder(7, 22, values, 'PTT', false), /earlier action is unconfirmed/)
  assert.equal(env.writes().length, 1)
  env.state.order.status = 'SHIPPED'
  assert.equal((await env.shipPreparedOrder(7, 22, values, 'PTT', false)).alreadyConfirmed, true)
  assert.equal(env.storage.size, 0)
})
test('rejection never truncates notes or sends a refund/fee/restock action', async () => {
  for (const patch of [{ issueNow: true }, { shipping: true }, { deductFee: true }, { resolution: 'Restock Item' }, { notes: 'x'.repeat(301) }]) {
    const env = environment()
    await assert.rejects(env.rejectRequestedReturn(7, 22, 33, { ...rejection, ...patch }))
    assert.equal(env.calls.length, 0)
  }
  const env = environment()
  await env.rejectRequestedReturn(7, 22, 33, rejection)
  assert.equal(env.writes().length, 1)
  assert.equal(env.writes()[0].operation, 'reviewReturn')
  assert.equal(env.writes()[0].body.action, 'REJECT')
  assert.equal(env.writes()[0].body.note, rejection.notes + '\n' + rejection.internalNote)
  assert.ok(env.writes()[0].body.correlationId)
  assert.equal((await env.rejectRequestedReturn(7, 22, 33, rejection)).alreadyConfirmed, true)
  assert.equal(env.writes().length, 1)
})
test('rejection checks the exact seller/order/return and current review phase before writing', async () => {
  for (const patch of [{ sellerId: 8 }, { sellerOrderId: 23 }, { id: 34 }, { state: 'INSPECTED' }, { state: 'REFUND_DECIDED' }]) {
    const env = environment(); Object.assign(env.state.return, patch)
    await assert.rejects(env.rejectRequestedReturn(7, 22, 33, rejection))
    assert.equal(env.writes().length, 0)
  }
})
test('an optimistic POST response without persisted state is not success and cannot be blindly repeated', async () => {
  for (const action of ['ship', 'reject']) {
    const env = environment(); env.state.skipPersistence = true
    const run = () => action === 'ship' ? env.shipPreparedOrder(7, 22, values, 'PTT', false) : env.rejectRequestedReturn(7, 22, 33, rejection)
    await assert.rejects(run(), /did not persist on readback/)
    await assert.rejects(run(), /earlier action is unconfirmed/)
    assert.equal(env.writes().length, 1)
    assert.equal(env.storage.size, 1)
  }
})
