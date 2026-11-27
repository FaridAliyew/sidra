import { apiRequest } from '@/lib/api/http'
import { clearSellerSession, isTokenPair, setSellerSession } from '@/lib/auth/seller-session'
import { authFailure, deniedOrigin, invalidInput, privateHeaders, readJsonObject, sameOrigin } from '@/lib/auth/seller-route'
import { workspaceError, workspaceFailure } from '@/lib/seller-workspace/server'

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return deniedOrigin()
  const body = await readJsonObject(request)
  if (!body || ['fullName','email','password','phone'].some((key) => typeof body[key] !== 'string' || !(body[key] as string).trim()) || (body.password as string).length < 8 || (body.password as string).length > 72 || (body.fullName as string).length > 150) return invalidInput()
  let created = false
  try {
    const account = await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/seller-center/accounts', body: { fullName: body.fullName, email: body.email, password: body.password, phone: body.phone } })
    if (!account || typeof account !== 'object' || !Number.isSafeInteger((account as Record<string, unknown>).sellerId) || Number((account as Record<string, unknown>).sellerId) <= 0 || (account as Record<string, unknown>).email !== body.email) return workspaceError(502, 'Account creation could not be verified. Check the account before retrying.', { uncertain: true })
    created = true
    const tokens = await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/auth/login', body: { email: body.email, password: body.password } })
    const signedIn = isTokenPair(tokens) && await setSellerSession(tokens, false)
    if (!signedIn) await clearSellerSession()
    return Response.json({ ok: true, signedIn }, { status: 201, headers: privateHeaders })
  } catch (error) {
    if (created) { await clearSellerSession(); return Response.json({ ok: true, signedIn: false }, { status: 201, headers: privateHeaders }) }
    return error instanceof Error ? workspaceFailure(error, true) : authFailure(error)
  }
}
