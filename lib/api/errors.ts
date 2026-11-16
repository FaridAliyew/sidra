export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'aborted' | 'invalid_response'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly service: 'seller' | 'user' | 'admin'
  readonly status?: number
  readonly responseBody?: unknown

  constructor(
    kind: ApiErrorKind,
    service: 'seller' | 'user' | 'admin',
    status?: number,
    responseBody?: unknown,
  ) {
    super(kind === 'http' ? `API returned HTTP ${status}` : `API ${kind}`)
    this.name = 'ApiError'
    this.kind = kind
    this.service = service
    this.status = status
    this.responseBody = responseBody
  }
}
