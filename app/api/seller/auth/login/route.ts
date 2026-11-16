import { apiRequest } from '@/lib/api/http'
import { isTokenPair, setSellerSession } from '@/lib/auth/seller-session'
import { authFailure, deniedOrigin, invalidInput, privateHeaders, readJsonObject, sameOrigin } from '@/lib/auth/seller-route'

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return deniedOrigin()
  const body = await readJsonObject(request)
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string' || !body.email || !body.password || (body.remember !== undefined && typeof body.remember !== 'boolean')) return invalidInput()
  try {
    const tokens = await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/auth/login', body: { email: body.email, password: body.password } })
    if (!isTokenPair(tokens) || !await setSellerSession(tokens, body.remember === true)) return authFailure(null)
    return Response.json({ ok: true }, { headers: privateHeaders })
  } catch (error) { return authFailure(error) }
}
