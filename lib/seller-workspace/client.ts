import { workspaceOperations } from './operations'

export class WorkspaceClientError extends Error {
  constructor(message: string, readonly status: number, readonly uncertain = false) { super(message) }
}
export type WorkspaceFile = { id: number; reference: string; contentSha256: string; fileName: string; mimeType: string; sizeBytes: number }
export async function uploadWorkspaceFile(file: File, category: 'KYB'|'COMPLIANCE'|'RETURNS'|'IP'): Promise<WorkspaceFile> {
  if (!file.size || file.size > 10 * 1024 * 1024) throw new Error('Choose a document under 10 MB.')
  const form = new FormData(); form.set('file',file)
  const response = await fetch('/api/seller/files?category='+category,{method:'POST',body:form})
  const data = await response.json()
  if (!response.ok) throw new WorkspaceClientError(data.error || 'The upload could not be confirmed.',response.status,data.uncertain===true)
  return data.file as WorkspaceFile
}
export async function workspaceRequest<T = unknown>(key: string, params: Record<string, string | number> = {}, data?: unknown, signal?: AbortSignal, expectedActorId?: number): Promise<T> {
  if (expectedActorId !== undefined && (!Number.isSafeInteger(expectedActorId) || expectedActorId < 1)) throw new Error('A verified seller is required.')
  const operation = key === 'allReturns' ? { method: 'GET' } : Object.hasOwn(workspaceOperations, key) ? workspaceOperations[key] : null
  if (!operation) throw new Error('Action is unavailable.')
  if (expectedActorId !== undefined && (key === 'allReturns' || 'public' in operation && operation.public)) throw new Error('Seller context is available only for authenticated workspace operations.')
  const query = new URLSearchParams(Object.entries(params).map(([name, value]) => [name, String(value)]))
  let response: Response
  try {
    response = await fetch((key === 'allReturns' ? '/api/seller/returns' : '/api/seller/workspace/' + encodeURIComponent(key)) + (operation.method === 'GET' && query.size ? '?' + query : ''), {
      method: operation.method, cache: 'no-store', signal,
      headers: { ...(operation.method === 'GET' ? {} : { 'Content-Type': 'application/json' }), ...(expectedActorId === undefined ? {} : { 'X-Sidra-Seller-Id': String(expectedActorId) }) },
      body: operation.method === 'GET' ? undefined : JSON.stringify({ params, data: data ?? {} }),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new WorkspaceClientError(operation.method === 'GET' ? 'The service could not be reached.' : 'The result is unconfirmed. Refresh before trying again.', 0, operation.method !== 'GET')
  }
  const body = await response.json()
  if (!response.ok) throw new WorkspaceClientError(body.error ?? 'The request was not accepted.', response.status, body.uncertain === true)
  return body.data as T
}
