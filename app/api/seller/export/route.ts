import { getApiBaseUrl } from '@/lib/api/config'
import { sellerContext } from '@/lib/seller-products/server'
import { runWorkspaceOperation, workspaceError, workspaceFailure } from '@/lib/seller-workspace/server'
import { isObject } from '@/lib/seller-workspace/validation'
import { privateHeaders } from '@/lib/auth/seller-route'

export async function GET(request:Request) {
  const url=new URL(request.url),kind=url.searchParams.get('kind'),id=url.searchParams.get('id')
  if(!id||!/^[1-9]\d*$/.test(id)||!Number.isSafeInteger(Number(id))||!['payoutCsv','payoutPdf','agreementPdf'].includes(kind??''))return workspaceError(400,'Choose a valid document.')
  const state=await sellerContext();if(state instanceof Response)return state
  try {
    const agreement=kind==='agreementPdf'
    const detail=await runWorkspaceOperation(agreement?'agreement':'payout',agreement?{versionId:id}:{payoutId:id},undefined,state.token,state.id)
    if(!isObject(detail)||detail.id!==Number(id))return workspaceError(502,'The document identity could not be verified.')
    if(agreement&&detail.status!=='PUBLISHED'){
      const accepted=detail.status==='SUPERSEDED'?await runWorkspaceOperation('acceptedAgreements',{},undefined,state.token,state.id):null
      if(!Array.isArray(accepted)||!accepted.some(row=>isObject(row)&&row.agreementVersionId===Number(id)))return workspaceError(403,'This agreement is not available for download.')
    }
    const path=agreement?`/api/v1/seller-center/agreements/${id}/download.pdf`:`/api/v1/seller-center/payout-statements/${id}/export.${kind==='payoutCsv'?'csv':'pdf'}`
    const response=await fetch(new URL(path,getApiBaseUrl('seller')),{headers:{Authorization:'Bearer '+state.token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)})
    if(!response.ok||!response.body)return workspaceError(response.status>=400&&response.status<500?response.status:502,'The document could not be downloaded.')
    const csv=kind==='payoutCsv',fileName=`sidra-${agreement?'agreement':'payout'}-${id}.${csv?'csv':'pdf'}`
    const mime=response.headers.get('content-type')??''
    if(!(csv?/text\/(csv|plain)|application\/octet-stream/i:/application\/(pdf|octet-stream)/i).test(mime))return workspaceError(502,'The service did not return the requested document format.')
    return new Response(response.body,{headers:{...privateHeaders,'Content-Type':csv?'text/csv;charset=utf-8':'application/pdf','Content-Disposition':`attachment; filename="${fileName}"`,'X-Content-Type-Options':'nosniff'}})
  }catch(error){return workspaceFailure(error)}
}
