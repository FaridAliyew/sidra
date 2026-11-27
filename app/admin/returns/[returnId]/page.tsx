import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReturnDetail } from "../../_components/ReturnDetail";
import { apiDetailReturn, unavailableDetailReturn, type CanonicalReturnEvent, type ReturnDetailSource } from "../../_components/return-detail-api-adapter";
import { readReturnRows } from "../../_components/returns-api-adapter";
import { GET as readOwnReturns } from "@/app/api/seller/returns/route";
import { sellerContext } from "@/lib/seller-products/server";
import { runWorkspaceOperation, workspaceFailure } from "@/lib/seller-workspace/server";
import { isObject } from "@/lib/seller-workspace/validation";
import { ApiError } from "@/lib/api/errors";

export const metadata: Metadata = { title: "Return Detail | SIDRA Seller Center" };

export default async function ReturnDetailPage({ params }: { params: Promise<{ returnId: string }> }) {
  const { returnId } = await params;
  if (!/^[1-9]\d*$/.test(returnId) || !Number.isSafeInteger(Number(returnId))) notFound();
  const id=Number(returnId);
  let item=unavailableDetailReturn(id);
  let serverEvents:CanonicalReturnEvent[]=[];
  let initialError='';
  let inaccessible=false;
  try {
    const context=await sellerContext();
    if(context instanceof Response){
      inaccessible=context.status===403||context.status===404;
      const body:unknown=await context.json().catch(()=>null);
      initialError=isObject(body)&&typeof body.error==='string'?body.error:'The return could not be loaded.';
    }else{
      const response=await readOwnReturns();
      if(!response.ok){
        inaccessible=response.status===403||response.status===404;
        const body:unknown=await response.json().catch(()=>null);
        initialError=isObject(body)&&typeof body.error==='string'?body.error:'The return could not be loaded.';
      }else{
        const body:unknown=await response.json();
        if(!isObject(body)||!Array.isArray(body.data)||readReturnRows(body.data).error)throw new ApiError('invalid_response','seller');
        const matches=body.data.filter(record=>isObject(record)&&record.id===id);
        if(!matches.length){inaccessible=true;}else{
          const pair=matches[0];
          if(matches.length!==1||!isObject(pair)||pair.sellerId!==context.id||!Number.isSafeInteger(pair.sellerOrderId)||(pair.sellerOrderId as number)<=0)throw new ApiError('invalid_response','seller');
          const sellerOrderId=pair.sellerOrderId as number;
          const record=await runWorkspaceOperation('return',{sellerOrderId,returnId:id},undefined,context.token,context.id);
          if(!isObject(record)||record.id!==id||record.sellerOrderId!==sellerOrderId||record.sellerId!==context.id)throw new ApiError('invalid_response','seller');
          item=apiDetailReturn(record as ReturnDetailSource);
          const events=await runWorkspaceOperation('returnEvents',{sellerOrderId,returnId:id},undefined,context.token,context.id);
          if(!Array.isArray(events)||events.some(event=>!isObject(event)||!Number.isSafeInteger(event.id)||(event.id as number)<=0||event.returnCaseId!==id))throw new ApiError('invalid_response','seller');
          serverEvents=events as CanonicalReturnEvent[];
        }
      }
    }
  }catch(error){
    inaccessible=error instanceof ApiError&&(error.status===403||error.status===404);
    if(!inaccessible){const response=workspaceFailure(error);const body:unknown=await response.json().catch(()=>null);initialError=isObject(body)&&typeof body.error==='string'?body.error:'The return could not be loaded.';}
  }
  if(inaccessible)notFound();
  return <ReturnDetail key={item.id} item={item} serverEvents={serverEvents} initialError={initialError} />;
}
