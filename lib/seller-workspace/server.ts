import { apiRequest } from '@/lib/api/http'
import { ApiError } from '@/lib/api/errors'
import { workspaceOperations, operationPath } from './operations'
import { workspaceSchemas } from './schemas'
import { isObject, validateContract, projectContract } from './validation'
import { privateHeaders } from '@/lib/auth/seller-route'

class WriteVerificationUnconfirmed extends Error {}

export function workspaceError(status: number, error: string, extra = {}) {
  return Response.json({ error, ...extra }, { status, headers: privateHeaders })
}
export function workspaceFailure(error: unknown, write = false) {
  if (error instanceof WriteVerificationUnconfirmed) return workspaceError(502, 'The write was accepted but its saved result could not be verified. Re-read before retrying.', { uncertain: true })
  if (error instanceof ApiError) {
    if (error.kind === 'network' || error.kind === 'timeout') return workspaceError(write ? 504 : 503, write ? 'The result is unconfirmed. Refresh before trying again.' : 'The service is temporarily unavailable.', { uncertain: write })
    if (error.status === 401) return workspaceError(401, 'Sign in again to continue.')
    if (error.status === 403) return workspaceError(403, 'Your account cannot perform this action.')
    if (error.status === 404) return workspaceError(404, 'No saved record was found.')
    if (error.status && error.status >= 400 && error.status < 500) {
      const message = isObject(error.responseBody) && typeof error.responseBody.message === 'string' ? error.responseBody.message : 'The request was not accepted.'
      return workspaceError(error.status, message.slice(0,240))
    }
  }
  return workspaceError(502, 'The service returned an invalid response. No successful change has been confirmed.')
}

export async function readWorkspaceBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.startsWith('application/json') || Number(request.headers.get('content-length') ?? 0) > 65536 || !request.body) return null
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let count = 0
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; count += value.length; if (count > 65536) { await reader.cancel(); return null }; chunks.push(value) }
    const bytes = new Uint8Array(count)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
    const body: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    return isObject(body) ? body : null
  } catch { return null }
}

export function assertOwnResponse(value: unknown, sellerId: number): void {
  if (Array.isArray(value)) { value.forEach(item => assertOwnResponse(item, sellerId)); return }
  if (!isObject(value)) return
  if (value.sellerId !== undefined && value.sellerId !== null && value.sellerId !== sellerId) throw new ApiError('invalid_response', 'seller')
  if (value.organizationSellerId !== undefined && value.organizationSellerId !== null && value.organizationSellerId !== sellerId) throw new ApiError('invalid_response', 'seller')
  for (const child of Object.values(value)) if (child && typeof child === 'object') assertOwnResponse(child, sellerId)
}

export async function runWorkspaceOperation(key: string, params: Record<string, unknown>, data: unknown, token?: string, sellerId?: number): Promise<unknown> {
  const operation = Object.hasOwn(workspaceOperations, key) ? workspaceOperations[key] : undefined
  if (!operation) throw new Error('Unknown operation')
  operationPath(operation, params)
  const guard = async (path: `/api/v1/${string}`) => {
    const record = await apiRequest({ service: 'seller', method: 'GET', path, bearerToken: token })
    if (!isObject(record) || record.sellerId !== sellerId) throw new ApiError('http', 'seller', 403)
    return record
  }
  if (operation.method !== 'GET') {
    for (const [param, resource] of [['productId','listings'],['caseId','communications'],['complaintId','ip-complaints'],['restrictionId','account-restrictions']] as const) {
      if (params[param]) {
        const own=await guard(`/api/v1/seller-center/${resource}/${params[param]}`)
        if(own.id!==Number(params[param]))throw new ApiError('http','seller',403)
        if(param==='productId'&&isObject(data)&&data.variantId!==undefined&&(!Array.isArray(own.variants)||!own.variants.some(variant=>isObject(variant)&&variant.id===data.variantId)))throw new ApiError('http','seller',403)
      }
    }
    if (params.membershipId) {
      const members = await apiRequest({ service: 'seller', method: 'GET', path: '/api/v1/seller-center/staff/members', bearerToken: token })
      if (!Array.isArray(members) || !members.some(member => isObject(member) && member.id === Number(params.membershipId) && member.organizationSellerId === sellerId)) throw new ApiError('http', 'seller', 403)
    }
  }
  // Scope every order write/read to the current seller before making the request.
  if (params.sellerOrderId && operation.path !== 'fulfillment/{sellerOrderId}') {
    const order = await apiRequest({ service: 'seller', method: 'GET', path: `/api/v1/seller-center/fulfillment/${params.sellerOrderId}`, bearerToken: token })
    if (!isObject(order) || order.sellerId !== sellerId || order.sellerOrderId!==Number(params.sellerOrderId)) throw new ApiError('http', 'seller', 403)
  }
  if (params.returnId && operation.method !== 'GET') {
    const record = await guard(`/api/v1/seller-center/orders/${params.sellerOrderId}/returns/${params.returnId}`)
    if (record.sellerOrderId !== Number(params.sellerOrderId) || record.id!==Number(params.returnId)) throw new ApiError('http', 'seller', 403)
  }
  if(operation.method!=='GET'&&isObject(data)&&data.branchId!==undefined){
    if(!Number.isSafeInteger(data.branchId)||(data.branchId as number)<=0)throw new ApiError('http','seller',400)
    const branch=await guard(`/api/v1/seller-center/branches/${data.branchId}`)
    if(branch.id!==data.branchId)throw new ApiError('http','seller',403)
  }
  if(operation.method!=='GET'&&isObject(data)&&data.replacementSkuId!==undefined){
    const products=await apiRequest({service:'seller',method:'GET',path:'/api/v1/seller-center/catalog',bearerToken:token})
    if(!Array.isArray(products)||!products.some(product=>isObject(product)&&product.sellerId===sellerId&&Array.isArray(product.skus)&&product.skus.some(sku=>isObject(sku)&&sku.id===data.replacementSkuId&&sku.sellerId===sellerId)))throw new ApiError('http','seller',403)
  }
  let result = await apiRequest({ service: 'seller', method: operation.method, path: operationPath(operation, params), body: operation.method === 'GET' || !operation.request ? undefined : data as object, bearerToken: token, timeoutMs: 30000 })
  if (operation.response) {
    const schema = operation.list ? { type: 'array', items: { $ref: '#/components/schemas/' + operation.response } } : workspaceSchemas[operation.response]
    if (result === undefined || validateContract(result, schema, workspaceSchemas, false)) throw new ApiError('invalid_response', 'seller')
    if (sellerId && workspaceSchemas[operation.response]?.properties?.sellerId) {
      const items = operation.list && Array.isArray(result) ? result : [result]
      if (items.some(item => !isObject(item) || item.sellerId !== sellerId)) throw new ApiError('invalid_response', 'seller')
    }
  }
  if (sellerId) assertOwnResponse(result, sellerId)
  if(operation.response)result=projectContract(result,operation.list?{type:'array',items:{$ref:'#/components/schemas/'+operation.response}}:workspaceSchemas[operation.response],workspaceSchemas)
  if (operation.recheck) {
    try {
      const check = workspaceOperations[operation.recheck]
      const requiredKeys = [...check.path.matchAll(/\{(\w+)\}/g)].map(match => match[1])
      const checkParams = Object.fromEntries(requiredKeys.map(name => [name, params[name]]))
      const fresh = await runWorkspaceOperation(operation.recheck, checkParams, undefined, token, sellerId)
      if (operation.method === 'PUT' && isObject(data) && isObject(fresh)) {
        for (const [field, expected] of Object.entries(data)) {
          const actual = fresh[field]
          if (expected !== undefined && actual !== undefined && (typeof expected === 'string' || typeof expected === 'number' || typeof expected === 'boolean') && expected !== actual) throw new ApiError('invalid_response', 'seller')
        }
      }
    } catch (error) {
      if (operation.method !== 'GET') throw new WriteVerificationUnconfirmed('Saved result unconfirmed')
      throw error
    }
  }
  return result
}
