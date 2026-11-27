'use client'

import { workspaceRequest, WorkspaceClientError } from './client'
type RecordData = Record<string, unknown>
function own(record: RecordData, actorId: number) {
  if (!Number.isSafeInteger(actorId) || actorId < 1 || !record || record.sellerId !== actorId) throw Error('The service record does not match this seller.')
  return record
}
const inFlight = new Set<string>()
/** Existing Acknowledge intent; verify the exact notice rather than trusting the POST response. */
export async function acknowledgeSellerNotice(actorId: number, caseId: number, noticeId: number) {
  if (![actorId, caseId, noticeId].every(value => Number.isSafeInteger(value) && value > 0)) throw Error('Choose a valid seller notice.')
  const key = `notice:${actorId}:${caseId}:${noticeId}`
  if (inFlight.has(key)) throw Error('This acknowledgement is already being checked.')
  inFlight.add(key)
  try {
    const read = async () => {
      const record = own(await workspaceRequest<RecordData>('communication', { caseId }, undefined, undefined, actorId), actorId)
      const notice = record.officialNotice as RecordData | undefined
      if (record.id !== caseId || !notice || notice.id !== noticeId || notice.caseId !== caseId || notice.sellerId !== actorId) throw Error('The notice could not be verified for this case.')
      return notice
    }
    const acknowledged = (notice: RecordData) => typeof notice.acknowledgedAt === 'string' && Number.isFinite(Date.parse(notice.acknowledgedAt))
    if (acknowledged(await read())) return
    await workspaceRequest('acknowledgeCommunication', { caseId }, {}, undefined, actorId)
    if (!acknowledged(await read())) throw Error('Acknowledgement was not confirmed by the separate service read. Refresh before retrying.')
  } finally { inFlight.delete(key) }
}

/** Submission may not be repeated after an uncertain result, including after page reload. */
export async function submitSellerOnboarding(actorId: number, storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) {
  if (!Number.isSafeInteger(actorId) || actorId < 1) throw Error('Sign in again before submitting.')
  const key = `sidra:onboarding-submit-pending:${actorId}`
  if (inFlight.has(key)) throw Error('Application submission is already being checked.')
  inFlight.add(key)
  try {
    const read = async () => own(await workspaceRequest<RecordData>('onboarding', {}, undefined, undefined, actorId), actorId)
    const before = await read()
    if (before.status === 'SUBMITTED') { storage.removeItem(key); return before }
    if (storage.getItem(key)) throw Error('A previous submission is unconfirmed. Check application status before another submit; no duplicate request was sent.')
    if (!['DRAFT', 'IN_PROGRESS', 'ACTION_REQUIRED'].includes(String(before.status))) throw Error('This application is not open for submission.')
    await workspaceRequest('saveOnboarding', {}, { step: 'REVIEW' }, undefined, actorId)
    storage.setItem(key, 'pending') // If retry protection cannot be stored, do not POST.
    try { await workspaceRequest('submitOnboarding', {}, undefined, undefined, actorId) }
    catch (error) {
      if (error instanceof WorkspaceClientError && !error.uncertain && error.status >= 400 && error.status < 500) storage.removeItem(key)
      throw error
    }
    const after = await read()
    if (after.status !== 'SUBMITTED') throw Error('Submission was not confirmed by the separate service read. Check application status before retrying.')
    storage.removeItem(key)
    return after
  } finally { inFlight.delete(key) }
}
