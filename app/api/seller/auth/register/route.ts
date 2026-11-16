import { apiRequest } from '@/lib/api/http'
import { isTokenPair, setSellerSession } from '@/lib/auth/seller-session'
import { authFailure, deniedOrigin, invalidInput, privateHeaders, readJsonObject, sameOrigin } from '@/lib/auth/seller-route'

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return deniedOrigin()
  const body = await readJsonObject(request)
  if (!body || ['fullName','email','password'].some((key) => typeof body[key] !== 'string' || !(body[key] as string).trim())) return invalidInput()
  try {
    const tokens = await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/auth/register', body: { fullName: body.fullName, email: body.email, password: body.password } })
    if (!isTokenPair(tokens) || !await setSellerSession(tokens, false)) return authFailure(null)
    return Response.json({ ok: true }, { headers: privateHeaders })
  } catch (error) { return authFailure(error) }
}
