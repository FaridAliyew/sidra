import { ApiError } from '@/lib/api/errors'

export const privateHeaders = { 'Cache-Control': 'private, no-store' }

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    const parsed = new URL(origin)
    if (origin !== parsed.origin) return false
    const internal = new URL(request.url)
    const allowedProtocol = process.env.NODE_ENV === 'production' ? 'https:' : internal.protocol
    if (origin === internal.origin && parsed.protocol === allowedProtocol) return true
    // Next dev may canonicalize Request.url to localhost while preserving the
    // browser's original Host (127.0.0.1). Match that Host exactly, same scheme.
    const host = request.headers.get('host')
    return !!host && parsed.host === host && parsed.protocol === allowedProtocol
  } catch { return false }
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return null
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > 8192) return null
  try {
    if (!request.body) return null
    const reader = request.body.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > 8192) {
        await reader.cancel()
        return null
      }
      chunks.push(value)
    }
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    const data: unknown = JSON.parse(raw)
    return data !== null && typeof data === 'object' && !Array.isArray(data) ? data as Record<string, unknown> : null
  } catch { return null }
}

export function authFailure(error: unknown): Response {
  if (error instanceof ApiError) {
    if (error.status === 400 || error.status === 401 || error.status === 403) return Response.json({ error: 'Invalid credentials or access denied.' }, { status: error.status, headers: privateHeaders })
    if (error.kind === 'timeout' || error.kind === 'network') return Response.json({ error: 'Seller service is temporarily unavailable.' }, { status: 503, headers: privateHeaders })
  }
  return Response.json({ error: 'Seller service request failed.' }, { status: 502, headers: privateHeaders })
}

export function deniedOrigin(): Response { return Response.json({ error: 'Origin is not allowed.' }, { status: 403, headers: privateHeaders }) }
export function invalidInput(): Response { return Response.json({ error: 'Invalid request.' }, { status: 400, headers: privateHeaders }) }
