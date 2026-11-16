export const ACCESS_COOKIE = 'sidra_seller_access'
export const REFRESH_COOKIE = 'sidra_seller_refresh'
export const sellerCookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' }

export function isTokenPair(value: unknown): value is { accessToken: string; refreshToken: string } {
  return !!value && typeof value === 'object' &&
    typeof (value as Record<string, unknown>).accessToken === 'string' &&
    typeof (value as Record<string, unknown>).refreshToken === 'string' &&
    !!(value as Record<string, string>).accessToken && !!(value as Record<string, string>).refreshToken
}

/** JWT expiry is used only to cap local cookie life. Upstream myInfo verifies authentication. */
export function accessLifetimeSeconds(token: string, nowSeconds = Math.floor(Date.now() / 1000)): number | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const data: unknown = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
    if (!data || typeof data !== 'object') return null
    const expiry = (data as Record<string, unknown>).exp
    if (!Number.isSafeInteger(expiry) || (expiry as number) <= nowSeconds) return null
    return (expiry as number) - nowSeconds
  } catch { return null }
}

/** Use only after the same access token has been accepted by seller/myInfo. */
export function authenticatedSubjectEmail(token: string): string | null {
  try {
    const data: unknown = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'))
    if (!data || typeof data !== 'object') return null
    const subject = (data as Record<string, unknown>).sub
    return typeof subject === 'string' && subject.includes('@') ? subject : null
  } catch { return null }
}
