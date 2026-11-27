'use client'

import { workspaceRequest, WorkspaceClientError } from './client'

export type FulfillmentWorkflow = {
  sellerOrderId: number; sellerId: number; packageCount?: number; weightGrams?: number;
  lengthMm?: number; widthMm?: number; heightMm?: number; sealNumber?: string;
  declaredValue?: number; declaredCurrency?: string; carrierService?: string;
  carrierName?: string; trackingNumber?: string; missingRequiredGates?: string[];
  pickedAt?: string; packedAt?: string;
}
type Order = { sellerOrderId: number; sellerId: number; status?: string; currency?: string; carrierName?: string; trackingNumber?: string }
export type ShipmentValues = { weight: string; length: string; width: string; height: string; seal: string; declared: string; declaredCurrency?: string; tracking: string }
type ReturnCase = { id: number; sellerOrderId: number; sellerId: number; state?: string }
const positiveId = (value: number) => Number.isSafeInteger(value) && value > 0
function ownOrder<T extends { sellerOrderId: number; sellerId: number }>(record: T, actorId: number, orderId: number): T {
  if (!positiveId(actorId) || !positiveId(orderId) || !record || record.sellerId !== actorId || record.sellerOrderId !== orderId) throw Error('The service record could not be verified for this seller and order.')
  return record
}
function measurements(values: ShipmentValues) {
  const result: Record<string, number> = {}
  for (const [field, source, multiplier, limit] of [
    ['weightGrams', values.weight, 1000, 1000000], ['lengthMm', values.length, 10, 100000],
    ['widthMm', values.width, 10, 100000], ['heightMm', values.height, 10, 100000],
  ] as const) {
    const converted = Number(source) * multiplier
    // Conversion must produce an exact whole unit; never round the seller's measurements.
    const whole = Math.round(converted)
    if (!/^\d+(?:\.\d{1,3})?$/.test(source) || Math.abs(converted - whole) > 1e-7 || !Number.isSafeInteger(whole) || whole < 1 || whole > limit) return null
    result[field] = whole
  }
  return result
}
function tracking(values: ShipmentValues, carrierName: string) {
  if (carrierName.trim().length < 2 || carrierName.trim().length > 80 || values.tracking.trim().length < 4 || values.tracking.trim().length > 80) return null
  return { carrierName: carrierName.trim(), trackingNumber: values.tracking.trim() }
}
const sameFields = (record: object, fields: Record<string, unknown>) => Object.entries(fields).every(([key, value]) => (record as Record<string, unknown>)[key] === value)

/** Stores only represented draft fields. It never picks, packs or ships the order. */
export async function saveShipmentServerDraft(actorId: number, orderId: number, values: ShipmentValues, carrierName: string) {
  const params = { sellerOrderId: orderId }
  let workflow = ownOrder(await workspaceRequest<FulfillmentWorkflow>('workflow', params), actorId, orderId)
  const order = ownOrder(await workspaceRequest<Order>('order', params), actorId, orderId)
  if (!['RESERVED', 'PROCESSING'].includes(order.status || '')) throw Error('This order is not open for shipment preparation. The local draft is retained.')
  const confirmed: string[] = [], gaps: string[] = []
  async function saveWorkflow(operation: string, body: Record<string, unknown>, label: string) {
    if (!sameFields(workflow, body)) {
      workflow = ownOrder(await workspaceRequest<FulfillmentWorkflow>(operation, params, body), actorId, orderId)
      if (!sameFields(workflow, body)) throw Error('The service did not confirm the submitted ' + label + '.')
    }
    if (operation === 'saveSeal' && workflow.declaredCurrency !== values.declaredCurrency) throw Error('The declared currency changed in the service response. Re-read and confirm the amount unit before continuing.')
    confirmed.push(label)
  }
  try {
    const size = measurements(values)
    if (size && Number.isSafeInteger(workflow.packageCount) && workflow.packageCount! >= 1 && workflow.packageCount! <= 500) {
      await saveWorkflow('savePackage', { ...size, packageCount: workflow.packageCount }, 'package measurements')
    } else gaps.push('Package saving needs exact whole-unit measurements and an existing server package count; this form does not collect package count.')
    // The input unit must match the fresh authoritative declared currency; no exchange-rate inference.
    if (values.declaredCurrency && workflow.declaredCurrency === values.declaredCurrency && values.seal.trim().length >= 2 && values.seal.trim().length <= 80 && /^\d+(?:\.\d{1,2})?$/.test(values.declared) && Number(values.declared) > 0) {
      await saveWorkflow('saveSeal', { sealNumber: values.seal.trim(), declaredValue: Number(values.declared) }, 'seal and declared ' + workflow.declaredCurrency + ' value')
    } else gaps.push('Seal/value saving needs a known service currency matching the entered amount, plus a valid seal and positive value.')
    const shipping = tracking(values, carrierName)
    if (shipping) {
      const saved = sameFields(order, shipping) ? order : ownOrder(await workspaceRequest<Order>('saveShipping', params, shipping), actorId, orderId)
      if (!sameFields(saved, shipping)) throw Error('The service did not confirm the carrier and tracking number.')
      if (saved.status !== order.status) throw Error('The service returned a changed order state while saving tracking. Check the order before continuing.')
      confirmed.push('carrier and tracking number')
    } else gaps.push('Carrier/tracking was not saved: enter an actual carrier and a 4–80 character tracking number.')
    const finalOrder = ownOrder(await workspaceRequest<Order>('order', params), actorId, orderId)
    if (finalOrder.status !== order.status) throw Error('The order state changed during preparation. Re-read the order before continuing.')
    gaps.push('Carrier service, picking/packing checks and local evidence files are not confirmed by this draft save.')
    return { confirmed, gaps }
  } catch (error) {
    throw Error((confirmed.length ? 'Already confirmed: ' + confirmed.join(', ') + '. ' : '') + (error instanceof Error ? error.message : 'The remaining save result is unconfirmed.') + ' The local draft is retained; re-read before retrying.')
  }
}

// Preserve an uncertain transition across reloads; a correlation ID is not assumed to be an idempotency key.
async function transition<T>(key: string, operation: string, params: Record<string, number>, body: unknown, verify: (value: T) => void | Promise<void>): Promise<T> {
  if (sessionStorage.getItem(key)) throw Error('An earlier action is unconfirmed. Check the server result before retrying; no duplicate action was sent.')
  sessionStorage.setItem(key, 'unconfirmed')
  let accepted = false
  try {
    const result = await workspaceRequest<T>(operation, params, body)
    accepted = true
    await verify(result)
    sessionStorage.removeItem(key)
    return result
  } catch (error) {
    if (!accepted && error instanceof WorkspaceClientError && !error.uncertain && [400, 401, 403, 404, 409, 422].includes(error.status)) sessionStorage.removeItem(key)
    throw error
  }
}

/** Explicit Mark as Shipped only; a ready server workflow is required, with no automatic prior transitions. */
export async function shipPreparedOrder(actorId: number, orderId: number, values: ShipmentValues, carrierName: string, hasLocalEvidence: boolean) {
  const params = { sellerOrderId: orderId }, key = `sidra-commerce-transition-v1:${actorId}:ship:${orderId}`
  const order = ownOrder(await workspaceRequest<Order>('order', params), actorId, orderId)
  if (order.status === 'SHIPPED' || order.status === 'DELIVERED') { sessionStorage.removeItem(key); return { alreadyConfirmed: true } }
  const workflow = ownOrder(await workspaceRequest<FulfillmentWorkflow>('workflow', params), actorId, orderId)
  if (!['RESERVED', 'PROCESSING'].includes(order.status || '') || !Array.isArray(workflow.missingRequiredGates) || workflow.missingRequiredGates.length || !Number.isFinite(Date.parse(workflow.pickedAt || '')) || !Number.isFinite(Date.parse(workflow.packedAt || ''))) throw Error('Complete the service shipment gates first. Picking and packing were not performed automatically.')
  if (hasLocalEvidence) throw Error('The selected evidence files are still local. Their server attachment must be confirmed before shipping.')
  const size = measurements(values), shipping = tracking(values, carrierName)
  if (!size || !shipping || !sameFields(workflow, size) || !sameFields(order, shipping)
    || !values.declaredCurrency || workflow.declaredCurrency !== values.declaredCurrency || workflow.sealNumber !== values.seal.trim()
    || !values.declared.trim() || workflow.declaredValue !== Number(values.declared)) throw Error('The displayed shipment details do not match the verified service workflow. Save and confirm them first.')
  await transition<Order>(key, 'shipOrder', params, shipping, async record => {
    ownOrder(record, actorId, orderId)
    if (record.status !== 'SHIPPED' || !sameFields(record, shipping)) throw Error('Shipping was not confirmed by the service. Re-read the order before retrying.')
    const saved = ownOrder(await workspaceRequest<Order>('order', params), actorId, orderId)
    if (saved.status !== 'SHIPPED' || !sameFields(saved, shipping)) throw Error('Shipping did not persist on readback. Check the service result before retrying.')
  })
  return { alreadyConfirmed: false }
}

/** Exact non-financial Reject Return intent; financial/inspection resolutions need a different contract. */
export async function rejectRequestedReturn(actorId: number, orderId: number, returnId: number, draft: {
  resolution: string; issueNow: boolean; shipping: boolean; deductFee: boolean; notes: string; internalNote: string;
}) {
  if (!positiveId(returnId) || draft.resolution !== 'Reject Return' || draft.issueNow || draft.shipping || draft.deductFee) throw Error('Only a rejection without refund, shipping reimbursement or fee deduction is supported by this action.')
  const note = [draft.notes.trim(), draft.internalNote.trim()].filter(Boolean).join('\n')
  if (!note || note.length > 300) throw Error('Rejection notes and internal note together must be 1–300 characters; no text was truncated or sent.')
  const params = { sellerOrderId: orderId, returnId }, key = `sidra-commerce-transition-v1:${actorId}:reject:${orderId}:${returnId}`
  const current = ownOrder(await workspaceRequest<ReturnCase>('return', params), actorId, orderId)
  if (current.id !== returnId) throw Error('The return could not be verified.')
  if (current.state === 'REJECTED') { sessionStorage.removeItem(key); return { alreadyConfirmed: true } }
  if (!['REQUESTED', 'MORE_INFO_REQUESTED'].includes(current.state || '')) throw Error('This return is no longer in the request-review phase. Inspection and financial resolution require a separate action.')
  await transition<ReturnCase>(key, 'reviewReturn', params, { action: 'REJECT', note, correlationId: crypto.randomUUID() }, async record => {
    ownOrder(record, actorId, orderId)
    if (record.id !== returnId || record.state !== 'REJECTED') throw Error('The service did not confirm rejection. Re-read before retrying.')
    const saved = ownOrder(await workspaceRequest<ReturnCase>('return', params), actorId, orderId)
    if (saved.id !== returnId || saved.state !== 'REJECTED') throw Error('Rejection did not persist on readback. Check the service result before retrying.')
  })
  return { alreadyConfirmed: false }
}
