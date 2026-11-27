import { liveReturn, type CanonicalReturn, type LiveSellerReturn } from './returns-api-adapter';
import { parseReturnsWorkspace, type ReturnsWorkspace } from './seller-returns-model';
export type ReturnDetailSource=CanonicalReturn & {sellerId?:number;routeBranchId?:number;resolution?:string;contractReference?:string};
export type ApiDetailReturn=LiveSellerReturn & {apiSource:true;source?:ReturnDetailSource};
export type CanonicalReturnEvent={id:number;returnCaseId:number;action?:string;previousState?:string;nextState?:string;note?:string};
export function apiDetailReturn(source:ReturnDetailSource):ApiDetailReturn {return {...liveReturn(source),status:source.state||'—',apiSource:true,source};}
export function unavailableDetailReturn(id:number):ApiDetailReturn {return {id:String(id),orderId:'',rmaNumber:'',quantity:NaN,reason:'—',amount:NaN,status:'—',rawState:'—',
  customer:'—',country:'',product:'—',image:'',requested:'',carrier:'—',tracking:'—',condition:'—',review:false,method:'—',location:'—',resolved:'',apiSource:true};}
export function isApiDetailReturn(item:object):item is ApiDetailReturn {return 'apiSource' in item&&item.apiSource===true;}
export function apiReturnStage(item:ApiDetailReturn){return ({REQUESTED:0,APPROVED:1,RECEIVED:3,INSPECTED:4} as Record<string,number>)[item.rawState]??-1;}
export function apiReturnHistory(events:CanonicalReturnEvent[],local:{id:string;at:string;title:string}[]) {
  return [...events.map(event=>({id:'api:'+event.id,at:'',title:event.action||'—',text:[event.note,event.previousState&&event.nextState?event.previousState+' → '+event.nextState:''].filter(Boolean).join('\n')||'—'})),
    ...local.map(event=>({...event,id:'local:'+event.id,text:'Local draft · No action submitted'}))];
}
export function parseApiReturnWorkspace(raw:string):ReturnsWorkspace {
  const result=parseReturnsWorkspace(raw);
  try {const data=JSON.parse(raw);if(data?.drafts&&typeof data.drafts==='object')for(const [id,value]of Object.entries(data.drafts).slice(0,1000)){
    if(!/^[1-9]\d*$/.test(id)||!Number.isSafeInteger(Number(id))||!value||typeof value!=='object')continue;
    const draft=value as Record<string,unknown>;
    if([draft.condition,draft.decision,draft.amount,draft.note].every(value=>typeof value==='string'))result.drafts[id]={condition:(draft.condition as string).slice(0,30),decision:(draft.decision as string).slice(0,30),amount:(draft.amount as string).slice(0,20),note:(draft.note as string).slice(0,1000)};
  }}catch{/* No local draft does not provide backend state. */}return result;
}
