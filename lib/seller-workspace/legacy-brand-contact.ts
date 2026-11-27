'use client'

import { workspaceRequest, WorkspaceClientError } from './client'
export type LegacyBrandContact = { sellerId: number; displayName?: string; contactEmail: string; supportPhone: string }

/** Only the authenticated legacy BUSINESS contact fields may seed an explicitly saved new profile. */
export function legacyBrandContact(value: unknown, actorId: number): LegacyBrandContact | null {
  if (!Number.isSafeInteger(actorId) || actorId < 1 || !value || typeof value !== 'object' || !('profile' in value)) return null
  const profile = value.profile
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return null
  const row = profile as Record<string, unknown>
  if (row.id !== actorId || typeof row.brandEmail !== 'string' || !row.brandEmail.trim()
    || typeof row.brandPhone !== 'string' || !row.brandPhone.trim()) return null
  return { sellerId: actorId, contactEmail: row.brandEmail, supportPhone: row.brandPhone,
    ...(typeof row.brandName === 'string' && row.brandName.trim() ? { displayName: row.brandName } : {}) }
}
export async function readLegacyBrandContact(actorId: number, signal?: AbortSignal): Promise<LegacyBrandContact> {
  if (!Number.isSafeInteger(actorId) || actorId < 1) throw Error('A verified seller is required.')
  const response = await fetch('/api/seller/profile', { cache: 'no-store', signal })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new WorkspaceClientError('Existing business contact details could not be read.', response.status)
  const contact = legacyBrandContact(body, actorId)
  if (!contact) throw Error('An existing business contact email and phone for this seller are required. Login account details were not used as business contacts.')
  return contact
}

type SavedBrandProfile = { sellerId?: number; displayName?: string; about?: string; contactEmail?: string; supportPhone?: string }
async function persistBrandProfile(actorId: number, payload: { displayName: string; contactEmail: string; supportPhone: string; about?: string }) {
  await workspaceRequest('saveProfile', {}, payload, undefined, actorId)
  const profile = await workspaceRequest<SavedBrandProfile>('profile', {}, undefined, undefined, actorId)
  if (profile.sellerId !== actorId || Object.entries(payload).some(([key, value]) => profile[key as keyof SavedBrandProfile] !== value)) throw Error('The save was accepted but the profile could not be confirmed on readback. Reload before retrying.')
  return profile
}
/** Re-read hidden contact context before saving, so another form's updated contacts are not overwritten. */
export async function saveBrandProfile(actorId: number, fields: { name: string; description: string }) {
  let current: SavedBrandProfile, usedLegacyContacts = false
  try { current = await workspaceRequest<SavedBrandProfile>('profile', {}, undefined, undefined, actorId) }
  catch (error) {
    if (!(error instanceof WorkspaceClientError) || error.status !== 404) throw error
    current = await readLegacyBrandContact(actorId)
    usedLegacyContacts = true
  }
  if (current.sellerId !== actorId || typeof current.contactEmail !== 'string' || !current.contactEmail.trim()
    || typeof current.supportPhone !== 'string' || !current.supportPhone.trim()) throw Error('Current business contacts could not be verified for this seller.')
  const payload = { displayName: fields.name, about: fields.description, contactEmail: current.contactEmail, supportPhone: current.supportPhone }
  const profile = await persistBrandProfile(actorId, payload)
  return { profile, usedLegacyContacts }
}

/** The business form explicitly collects these business contacts; account login fields are not a fallback. */
export async function saveBusinessContactProfile(actorId: number, fields: { tradeName: string; email: string; phone: string }) {
  if (!fields.tradeName.trim() || !fields.email.trim() || !/^\+\d{5,20}$/.test(fields.phone)) throw Error('Enter the actual trade name, business email and phone with the selected dialing code.')
  let current: SavedBrandProfile | null = null
  try { current = await workspaceRequest<SavedBrandProfile>('profile', {}, undefined, undefined, actorId) }
  catch (error) { if (!(error instanceof WorkspaceClientError) || error.status !== 404) throw error }
  if (current && current.sellerId !== actorId) throw Error('The current profile is not verified for this seller.')
  const payload = { displayName: current?.displayName?.trim() ? current.displayName : fields.tradeName.trim(),
    contactEmail: fields.email.trim(), supportPhone: fields.phone,
    ...(typeof current?.about === 'string' ? { about: current.about } : {}) }
  if (current && Object.entries(payload).every(([key, value]) => current[key as keyof SavedBrandProfile] === value)) return current
  return persistBrandProfile(actorId, payload)
}
