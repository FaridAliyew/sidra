import 'server-only'

import { apiRequest } from '@/lib/api/http'
import { ApiError } from '@/lib/api/errors'
import { DirectoryError, projectBrands, type PublicBrand } from './projection'

export async function getPublicBrands(): Promise<PublicBrand[]> {
  const email = process.env.SIDRA_DIRECTORY_EMAIL?.trim()
  const password = process.env.SIDRA_DIRECTORY_PASSWORD
  if (!email || !password) throw new DirectoryError('configuration')

  let token: string
  try {
    const login = await apiRequest<unknown>({
      service: 'seller', method: 'POST', path: '/api/v1/auth/login',
      body: { email, password },
    })
    if (!login || typeof login !== 'object' || Array.isArray(login) ||
        typeof (login as Record<string, unknown>).accessToken !== 'string' ||
        !(login as Record<string, string>).accessToken) throw new DirectoryError('authentication')
    token = (login as Record<string, string>).accessToken
  } catch (error) {
    if (error instanceof DirectoryError) throw error
    if (error instanceof ApiError && (error.status === 400 || error.status === 401 || error.status === 403)) {
      throw new DirectoryError('authentication')
    }
    throw new DirectoryError('source')
  }

  try {
    const sellers = await apiRequest<unknown>({
      service: 'seller', method: 'GET', path: '/api/v1/seller', bearerToken: token,
    })
    return projectBrands(sellers)
  } catch (error) {
    if (error instanceof DirectoryError) throw error
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      throw new DirectoryError('authentication')
    }
    throw new DirectoryError('source')
  }
}
