import { clearSellerSession } from '@/lib/auth/seller-session'
import { deniedOrigin, privateHeaders, sameOrigin } from '@/lib/auth/seller-route'

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return deniedOrigin()
  await clearSellerSession()
  // No documented upstream token-revocation endpoint.
  return Response.json({ ok: true }, { headers: privateHeaders })
}
