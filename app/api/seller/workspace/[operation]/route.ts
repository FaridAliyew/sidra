import { cookies } from 'next/headers'
import { sameOrigin, privateHeaders } from '@/lib/auth/seller-route'
import { sellerContext } from '@/lib/seller-products/server'
import { workspaceOperations, operationPath } from '@/lib/seller-workspace/operations'
import { workspaceSchemas } from '@/lib/seller-workspace/schemas'
import { isObject, validateContract } from '@/lib/seller-workspace/validation'
import { readWorkspaceBody, runWorkspaceOperation, workspaceError, workspaceFailure } from '@/lib/seller-workspace/server'

type Context = { params: Promise<{ operation: string }> }
const RESET_COOKIE = 'sidra_seller_password_reset'

async function handle(request: Request, context: Context): Promise<Response> {
  const { operation: key } = await context.params
  const operation = Object.hasOwn(workspaceOperations, key) ? workspaceOperations[key] : null
  if (!operation) return workspaceError(404, 'Action not found.')
  if (request.method !== operation.method) return workspaceError(405, 'This action does not support that method.')
  if (request.method !== 'GET' && !sameOrigin(request)) return workspaceError(403, 'Origin is not allowed.')
  const body = request.method === 'GET' ? null : await readWorkspaceBody(request)
  if (request.method !== 'GET' && (!body || Object.keys(body).some(name => !['params', 'data'].includes(name)))) return workspaceError(400, 'Invalid form submission.')
  const params = request.method === 'GET' ? Object.fromEntries(new URL(request.url).searchParams) : body?.params ?? {}
  if (!isObject(params)) return workspaceError(400, 'Invalid resource selection.')
  try { operationPath(operation, params) } catch { return workspaceError(400, 'Choose a valid resource.') }
  const state = operation.public ? undefined : await sellerContext()
  if (state instanceof Response) return state
  const expectedActor = request.headers.get('x-sidra-seller-id')
  if (!operation.public && expectedActor !== null && (!/^[1-9]\d*$/.test(expectedActor) || !Number.isSafeInteger(Number(expectedActor)) || Number(expectedActor) !== state?.id)) return workspaceError(403, 'Reload this page for your current seller account.')
  const data: Record<string, unknown> = isObject(body?.data) ? { ...body.data } : {}
  const jar = operation.public ? await cookies() : null
  if (key === 'resetPassword') {
    let reset: { email?: unknown; token?: unknown } = {}
    try { reset = JSON.parse(jar?.get(RESET_COOKIE)?.value ?? '{}') } catch { /* Require a verified code. */ }
    if (typeof reset.token !== 'string' || reset.email !== data.email) return workspaceError(400, 'Verify your recovery code first.')
    data.resetToken = reset.token
  }
  const schema = operation.request ? workspaceSchemas[operation.request] : null
  if (schema?.properties?.organizationSellerId) {
    if (data.organizationSellerId !== undefined && data.organizationSellerId !== state?.id) return workspaceError(403, 'Choose your own organization.')
    data.organizationSellerId = state?.id
  }
  if (schema?.properties?.userAgent) data.userAgent = (request.headers.get('user-agent') ?? '').slice(0,300)
  const invalid = schema ? validateContract(data, schema, workspaceSchemas) : Object.keys(data).length ? 'This action does not accept form fields.' : null
  if (invalid) return workspaceError(400, invalid)
  if (key==='requestPayout' && (typeof data.amount!=='number'||data.amount<=0)) return workspaceError(400,'Enter a positive payout amount.')
  try {
    const result = await runWorkspaceOperation(key, params, data, state?.token, state?.id)
    if (key === 'verifyOtp') {
      if (!isObject(result) || typeof result.resetToken !== 'string') return workspaceError(502, 'The recovery code could not be verified.')
      jar?.set(RESET_COOKIE, JSON.stringify({ email: data.email, token: result.resetToken }), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/seller/workspace', maxAge: 300 })
      return Response.json({ data: { verified: true } }, { headers: privateHeaders })
    }
    if (key === 'requestOtp' || key === 'resetPassword') jar?.set(RESET_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/seller/workspace', maxAge: 0 })
    return Response.json({ data: result ?? null }, { headers: privateHeaders })
  } catch (error) { return workspaceFailure(error, request.method !== 'GET') }
}

export const GET = handle
export const POST = handle
export const PUT = handle
export const DELETE = handle
