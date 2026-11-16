import { getApiBaseUrl, type ApiService } from './config'
import { ApiError } from './errors'

type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type ApiBody = BodyInit | object | null

export interface ApiRequest {
  service: ApiService
  method: ApiMethod
  /** Internal, fixed operation path; never sourced directly from a browser URL. */
  path: `/api/v1/${string}`
  query?: Record<string, string | number | boolean | undefined>
  body?: ApiBody
  bearerToken?: string
  signal?: AbortSignal
  timeoutMs?: number
}

export async function apiRequest<T = unknown>(request: ApiRequest): Promise<T | undefined> {
  if (typeof window !== 'undefined') throw new Error('API transport is server-only')
  if (request.path.includes('?') || request.path.includes('#') || request.path.includes('..') || request.path.includes('//')) {
    throw new Error('API path must be a fixed, query-free path')
  }
  const url = new URL(request.path, getApiBaseUrl(request.service))
  for (const [key, value] of Object.entries(request.query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value))
  }
  const headers = new Headers({ Accept: 'application/json, text/plain' })
  if (request.bearerToken) headers.set('Authorization', `Bearer ${request.bearerToken}`)
  const body = request.body
  let payload: BodyInit | null | undefined
  if (body !== undefined && body !== null) {
    if (typeof body === 'object' && !(body instanceof FormData) && !(body instanceof Blob) && !(body instanceof URLSearchParams) && !(body instanceof ArrayBuffer) && !ArrayBuffer.isView(body) && !(body instanceof ReadableStream)) {
      headers.set('Content-Type', 'application/json')
      payload = JSON.stringify(body)
    } else {
      payload = body as BodyInit
    }
  }
  const timeoutMs = request.timeoutMs ?? 15_000
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new Error('timeoutMs must be a positive integer')
  const timeout = AbortSignal.timeout(timeoutMs)
  const signal = request.signal ? AbortSignal.any([request.signal, timeout]) : timeout

  let response: Response
  try {
    response = await fetch(url, {
      method: request.method,
      headers,
      body: payload,
      signal,
      cache: 'no-store',
      redirect: 'error',
    })
  } catch {
    const kind = timeout.aborted ? 'timeout' : request.signal?.aborted ? 'aborted' : 'network'
    throw new ApiError(kind, request.service)
  }

  if (response.status === 204 || response.status === 205) {
    if (!response.ok) throw new ApiError('http', request.service, response.status)
    return undefined
  }
  let text: string
  try {
    text = await response.text()
  } catch {
    throw new ApiError('invalid_response', request.service, response.status)
  }
  const contentType = response.headers.get('content-type') ?? ''
  let result: unknown = text || undefined
  if (text && /(^|\s|;)application\/([\w.+-]*\+)?json\b/i.test(contentType)) {
    try {
      result = JSON.parse(text)
    } catch {
      if (response.ok) throw new ApiError('invalid_response', request.service, response.status)
      // Preserve status and text for malformed error responses.
      result = text
    }
  }
  if (!response.ok) throw new ApiError('http', request.service, response.status, result)
  return result as T | undefined
}
