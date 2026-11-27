import type { ReturnFilters, SellerReturn } from './seller-returns-model';

export type CanonicalReturn = { id:number; sellerOrderId:number; rmaNumber?:string; quantity?:number; reason?:string;
  requestedAmount?:number; currency?:string; state?:string; skuId?:number; inspectionOutcome?:string };
export type LiveSellerReturn = Omit<SellerReturn,'status'|'image'> & { status:string; image:''; currency?:string;
  rmaNumber:string; quantity:number; rawState:string; skuId?:number; inspectionOutcome?:string };
export function liveReturn(row:CanonicalReturn):LiveSellerReturn {
  const labels:Record<string,string>={REQUESTED:'Requested',APPROVED:'Approved',RECEIVED:'Received',REJECTED:'Rejected'};
  return {id:String(row.id),orderId:String(row.sellerOrderId),rmaNumber:row.rmaNumber||'',quantity:typeof row.quantity==='number'?row.quantity:NaN,
    reason:row.reason||'—',amount:typeof row.requestedAmount==='number'?row.requestedAmount:NaN,currency:row.currency,
    status:labels[row.state||'']||row.state||'—',rawState:row.state||'—',skuId:row.skuId,inspectionOutcome:row.inspectionOutcome,
    customer:'—',country:'',product:'—',image:'',requested:'',carrier:'—',tracking:'—',condition:'—',review:false,method:'—',location:'—',resolved:''};
}
export function readReturnRows(value:unknown):{rows:LiveSellerReturn[];error:string} {
  if(value===null)return {rows:[],error:''};
  if(!Array.isArray(value)||value.some(row=>!row||typeof row!=='object'||!Number.isSafeInteger(row.id)||row.id<=0||!Number.isSafeInteger(row.sellerOrderId)||row.sellerOrderId<=0)
    ||new Set(value.map(row=>row.id)).size!==value.length)return {rows:[],error:'The service returned invalid return identifiers.'};
  return {rows:value.map(row=>liveReturn(row as CanonicalReturn)),error:''};
}
export const returnReference=(row:LiveSellerReturn)=>row.rmaNumber?row.rmaNumber+' (#'+row.id+')':row.id;
export const returnMetric=(value:number,digits=0)=>Number.isFinite(value)?value.toFixed(digits):'—';
export function filterLiveReturns(rows:LiveSellerReturn[],filters:ReturnFilters,tab='All',sort='newest',now=Date.now()) {
  const currencies=new Set(rows.map(row=>row.currency));
  if(filters.minimum&&(currencies.size!==1||currencies.has(undefined)))return [];
  const query=filters.query.trim().toLowerCase();
  return rows.filter(row=>(tab==='All'||row.status===tab)&&(!query||[row.id,row.rmaNumber,row.orderId,row.customer,row.product].join(' ').toLowerCase().includes(query))
    &&(filters.reason==='All'||row.reason===filters.reason)&&(filters.status==='All'||row.status===filters.status)
    &&(filters.method==='All'||row.method===filters.method)&&(filters.location==='All locations'||row.location===filters.location)
    &&(filters.condition==='All'||row.condition===filters.condition)&&(!filters.review||row.review)
    &&(!filters.minimum||row.amount>=Number(filters.minimum))
    &&(filters.days==='All'||Number.isFinite(Date.parse(row.requested))&&Date.parse(row.requested)>=now-Number(filters.days)*86400000))
    .sort((a,b)=>{if(sort==='highest'||sort==='lowest')return a.currency&&a.currency===b.currency&&Number.isFinite(a.amount)&&Number.isFinite(b.amount)?(a.amount-b.amount)*(sort==='highest'?-1:1):0;
      const left=Date.parse(a.requested),right=Date.parse(b.requested);return Number.isFinite(left)&&Number.isFinite(right)?(left-right)*(sort==='oldest'?1:-1):0;});
}
export function liveReturnMetrics(rows:LiveSellerReturn[]) {
  return {review:[] as LiveSellerReturn[],incoming:[] as LiveSellerReturn[],approved:rows.filter(row=>row.rawState==='APPROVED'),
    reviewCount:NaN,incomingCount:NaN,pending:NaN,resolution:NaN,days:NaN};
}
export function liveReasonCount(rows:LiveSellerReturn[],periodRows:LiveSellerReturn[],reason:string) {
  return rows.some(row=>!Number.isFinite(Date.parse(row.requested)))?NaN:periodRows.filter(row=>row.reason===reason).length;
}
export function liveReturnsCSV(rows:LiveSellerReturn[]) {
  const cell=(value:string|number)=>'"'+String(value).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
  return [['Return','RMA','Order','Quantity','Customer','Product','Reason','Requested','Carrier','Tracking','Condition','Requested Amount','Currency','State','Refund Method'],
    ...rows.map(row=>[row.id,row.rmaNumber||'—',row.orderId,returnMetric(row.quantity),row.customer,row.product,row.reason,row.requested||'—',row.carrier,row.tracking,row.condition,
      Number.isFinite(row.amount)?row.amount:'—',row.currency||'—',row.rawState,row.method])].map(row=>row.map(cell).join(',')).join('\r\n');
}
