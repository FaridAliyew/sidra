'use client'

import { useEffect, useState, type FormEvent } from 'react'
import type { UpdateSellerRequestDto } from '@/lib/api/contracts/seller'
import styles from './SellerApiProfilePanel.module.css'

const labels: Record<keyof UpdateSellerRequestDto, string> = {
  fullName: 'Account full name', brandName: 'Brand name', brandEmail: 'Brand email',
  brandVOEN: 'VOEN', fatherName: 'Father name', finCode: 'FIN code', brandPhone: 'Brand phone',
}
const fields = Object.keys(labels) as (keyof UpdateSellerRequestDto)[]
const empty = (): UpdateSellerRequestDto => Object.fromEntries(fields.map((field) => [field, ''])) as unknown as UpdateSellerRequestDto

export function SellerApiProfilePanel() {
  const [values, setValues] = useState<UpdateSellerRequestDto>(empty)
  const [profileId, setProfileId] = useState<number | null>(null)
  const [source, setSource] = useState('')
  const [status, setStatus] = useState('Loading saved seller profile...')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/seller/profile', { cache: 'no-store', signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error('Profile unavailable')
      const data = await response.json() as { profile: Record<string, unknown>; source: string }
      if (controller.signal.aborted) return
      setValues(Object.fromEntries(fields.map((field) => [field, typeof data.profile[field] === 'string' ? data.profile[field] : ''])) as unknown as UpdateSellerRequestDto)
      setProfileId(typeof data.profile.id === 'number' ? data.profile.id : null)
      setSource(data.source)
      setStatus(data.source === 'incomplete' ? 'Seller account is authenticated, but profile details are incomplete.' : 'Saved seller fields loaded. Account or business verification is not implied.')
    }).catch(() => { if (!controller.signal.aborted) setStatus('Saved seller profile could not be loaded. Reload to try again.') })
    return () => controller.abort()
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || fields.some((field) => !values[field].trim())) return
    setBusy(true)
    setStatus('Saving and checking persistence...')
    try {
      const response = await fetch('/api/seller/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      if (!response.ok) {
        setStatus(response.status === 401 ? 'Session expired. Sign in again.' : 'The seller service did not confirm this profile save. Your entries are still in this form.')
        return
      }
      const data = await response.json() as { profile: Record<string, unknown>; source: string }
      setValues(Object.fromEntries(fields.map((field) => [field, typeof data.profile[field] === 'string' ? data.profile[field] : ''])) as unknown as UpdateSellerRequestDto)
      setProfileId(typeof data.profile.id === 'number' ? data.profile.id : null)
      setSource(data.source)
      setStatus('Seller profile saved and reloaded from the service.')
      window.dispatchEvent(new Event('sidra-seller-profile-updated'))
    } catch { setStatus('Save result could not be confirmed. Check the profile before trying again.') }
    finally { setBusy(false) }
  }

  return <section className={styles.panel} aria-labelledby="seller-api-profile-title">
    <h2 id="seller-api-profile-title">Seller account profile</h2>
    <p>These seven fields use the seller API. Supported store profile and story fields use their own services; images, policies, KTBS and unsupported settings remain local drafts unless confirmed by the service.</p>
    <p role="status">{status}</p>
    {profileId !== null && <p>Seller ID: {profileId} · Source: {source === 'directory' ? 'seller directory' : 'account profile'}</p>}
    <form onSubmit={save} className={styles.form}>{fields.map((field) => <label key={field}>{labels[field]}<input required value={values[field]} onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))} /></label>)}
      <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save supported seller fields'}</button>
    </form>
  </section>
}
