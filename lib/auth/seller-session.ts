import { cookies } from 'next/headers'
import { ApiError } from '@/lib/api/errors'
import { apiRequest } from '@/lib/api/http'
import { isSellerResponseDTO, type SellerResponseDTO } from '@/lib/api/contracts/seller'
import { ACCESS_COOKIE, REFRESH_COOKIE, sellerCookieOptions, isTokenPair, accessLifetimeSeconds, authenticatedSubjectEmail } from './seller-cookie'
import { canonicalAccountProfile, selectExactSellerByEmail } from './seller-identity'

export { isTokenPair, accessLifetimeSeconds }

export async function setSellerSession(tokens: { accessToken: string; refreshToken: string }, remember: boolean): Promise<boolean> {
  const lifetime = accessLifetimeSeconds(tokens.accessToken)
  if (!lifetime) return false
  const jar = await cookies()
  jar.set(ACCESS_COOKIE, tokens.accessToken, { ...sellerCookieOptions, ...(remember ? { maxAge: lifetime } : {}) })
  // Refresh expiry is undocumented; it remains a browser-session cookie.
  jar.set(REFRESH_COOKIE, tokens.refreshToken, sellerCookieOptions)
  return true
}

export async function clearSellerSession(): Promise<void> {
  const jar = await cookies()
  jar.set(ACCESS_COOKIE, '', { ...sellerCookieOptions, maxAge: 0 })
  jar.set(REFRESH_COOKIE, '', { ...sellerCookieOptions, maxAge: 0 })
}

export async function readSellerTokens(): Promise<{ accessToken?: string; refreshToken?: string }> {
  const jar = await cookies()
  return { accessToken: jar.get(ACCESS_COOKIE)?.value, refreshToken: jar.get(REFRESH_COOKIE)?.value }
}

export async function verifySellerSession(): Promise<SellerResponseDTO | null> {
  const identity = await resolveSellerIdentity()
  return identity?.profile ?? null
}

export interface SellerIdentity { profile: SellerResponseDTO; source: 'canonical' | 'myInfo' | 'directory' | 'incomplete' }

export async function resolveSellerIdentity({ legacyProfile = false }: { legacyProfile?: boolean } = {}): Promise<SellerIdentity | null> {
  const { accessToken } = await readSellerTokens()
  if (!accessToken) return null
  if (!legacyProfile) {
    try {
      const account = await apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/seller-center/accounts/me', bearerToken: accessToken })
      const profile = canonicalAccountProfile(account, authenticatedSubjectEmail(accessToken))
      if (!profile) throw new ApiError('invalid_response', 'seller')
      return { profile, source: 'canonical' }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null
      // Keep the exact existing identity lookup only for accounts lacking the new record.
      if (!(error instanceof ApiError) || error.status !== 404) throw error
    }
  }
  try {
    const profile = await apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/seller/myInfo', bearerToken: accessToken })
    if (!isSellerResponseDTO(profile)) throw new ApiError('invalid_response', 'seller')
    if (Number.isSafeInteger(profile.id) && profile.id !== null) return { profile, source: 'myInfo' }
    const email = authenticatedSubjectEmail(accessToken)
    if (!email) return { profile, source: 'incomplete' }
    try {
      const sellers = await apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/seller', bearerToken: accessToken })
      const matched = selectExactSellerByEmail(sellers, email)
      return matched ? { profile: matched, source: 'directory' } : { profile, source: 'incomplete' }
    } catch { return { profile, source: 'incomplete' } }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}
