// These addresses are read only by server code. No NEXT_PUBLIC_ variables here.
export type ApiService = 'seller' | 'user' | 'admin'

const defaults: Record<ApiService, string> = {
  seller: 'https://seller-api.sidra.gold',
  user: 'https://user-api.sidra.gold',
  admin: 'https://admin-api.sidra.gold',
}

const envNames: Record<ApiService, string> = {
  seller: 'SIDRA_SELLER_API_URL',
  user: 'SIDRA_USER_API_URL',
  admin: 'SIDRA_ADMIN_API_URL',
}

export function getApiBaseUrl(service: ApiService): URL {
  if (typeof window !== 'undefined') throw new Error('API configuration is server-only')
  const raw = process.env[envNames[service]] || defaults[service]
  const url = new URL(raw)
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error(`Invalid ${envNames[service]}: an HTTPS origin is required`)
  }
  return url
}
