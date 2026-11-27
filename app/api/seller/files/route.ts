import { createHash } from 'node:crypto'
import { apiRequest } from '@/lib/api/http'
import { sellerContext } from '@/lib/seller-products/server'
import { sameOrigin, privateHeaders } from '@/lib/auth/seller-route'
import { isObject } from '@/lib/seller-workspace/validation'
import { workspaceError, workspaceFailure } from '@/lib/seller-workspace/server'

const MAX_FILE = 10 * 1024 * 1024 // Application memory limit, not a claimed backend limit.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return workspaceError(403, 'Origin is not allowed.')
  const state = await sellerContext()
  if (state instanceof Response) return state
  const category = new URL(request.url).searchParams.get('category')
  if (!['KYB','COMPLIANCE','RETURNS','IP'].includes(category ?? '')) return workspaceError(400, 'Choose a document category.')
  if (Number(request.headers.get('content-length') ?? 0) > MAX_FILE + 65536 || !request.body) return workspaceError(413, 'Choose a file under 10 MB.')
  try {
    const reader = request.body.getReader(), chunks: Uint8Array[] = []
    let size = 0
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > MAX_FILE + 65536) { await reader.cancel(); return workspaceError(413, 'Choose a file under 10 MB.') }; chunks.push(value) }
    const bytes = Buffer.concat(chunks)
    const form = await new Request('https://local.invalid', { method: 'POST', headers: { 'content-type': request.headers.get('content-type') ?? '' }, body: bytes }).formData()
    const file = form.get('file')
    if (!(file instanceof File) || !file.size || file.size > MAX_FILE || [...form.keys()].some(key => key !== 'file')) return workspaceError(400, 'Choose one valid document under 10 MB.')
    const upstream = new FormData()
    upstream.set('file', file)
    const result = await apiRequest({ service: 'seller', method: 'POST', path: '/api/v1/seller-center/private-files', query: { category: category! }, body: upstream, bearerToken: state.token, timeoutMs: 30000 })
    const hash = createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex')
    if (!isObject(result) || !Number.isSafeInteger(result.id) || result.sellerId !== state.id || result.contentSha256 !== hash || typeof result.signedUrl !== 'string' || typeof result.mimeType!=='string' || result.sizeBytes!==file.size || !['CLEAN','SKIPPED'].includes(String(result.malwareScanStatus))) return workspaceError(502, 'The uploaded document could not be verified.')
    // Preserve the provider's actual reference; never invent a download URL or signature.
    return Response.json({ file: { id: result.id, reference: result.signedUrl, expiresAt: result.signedUrlExpiresAt, contentSha256: hash, fileName: file.name, mimeType: result.mimeType, sizeBytes: result.sizeBytes } }, { headers: privateHeaders })
  } catch (error) { return workspaceFailure(error, true) }
}
