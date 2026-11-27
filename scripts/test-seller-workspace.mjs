import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'

const require = createRequire(import.meta.url), ts = require('typescript')
function load(file, imports={}, extra={}) {
  const scope={exports:{}}
  const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  vm.runInNewContext(code,{module:scope,exports:scope.exports,require:key=>{if(!(key in imports))throw Error('Unexpected import '+key);return imports[key]},Response,Request,URL,URLSearchParams,TextDecoder,Uint8Array,AbortSignal,...extra})
  return scope.exports
}
const validation=load('lib/seller-workspace/validation.ts'), operations=load('lib/seller-workspace/operations.ts')
const {workspaceSchemas}=load('lib/seller-workspace/schemas.ts')
const {validateContract}=validation,{workspaceOperations,operationPath}=operations

test('actor metadata stays outside the API payload and is attached to intended private reads/writes',async()=>{
  const calls=[]
  const client=load('lib/seller-workspace/client.ts',{'./operations':operations},{fetch:async(url,options)=>{calls.push({url,options});return Response.json({data:{saved:true}})}})
  await client.workspaceRequest('saveProfile',{}, {displayName:'Actual brand'},undefined,7)
  assert.equal(calls[0].options.headers['X-Sidra-Seller-Id'],'7')
  const payload=JSON.parse(calls[0].options.body)
  assert.equal(Object.hasOwn(payload,'sellerId'),false);assert.equal(Object.hasOwn(payload.data,'sellerId'),false)
  await client.workspaceRequest('profile',{},undefined,undefined,7)
  assert.equal(calls[1].options.headers['X-Sidra-Seller-Id'],'7')
  await assert.rejects(client.workspaceRequest('saveProfile',{}, {},undefined,0))
  await assert.rejects(client.workspaceRequest('allReturns',{},undefined,undefined,7))
  await assert.rejects(client.workspaceRequest('requestOtp',{},undefined,undefined,7))
  assert.equal(calls.length,2)
})

test('a changed or forged actor context cannot execute a private operation',async()=>{
  let executions=0
  const route=load('app/api/seller/workspace/[operation]/route.ts',{
    'next/headers':{cookies:async()=>({})},
    '@/lib/auth/seller-route':{sameOrigin:()=>true,privateHeaders:{}},
    '@/lib/seller-products/server':{sellerContext:async()=>({id:8,token:'test-token'})},
    '@/lib/seller-workspace/operations':operations,
    '@/lib/seller-workspace/schemas':{workspaceSchemas},
    '@/lib/seller-workspace/validation':validation,
    '@/lib/seller-workspace/server':{
      readWorkspaceBody:request=>request.json(),workspaceError:(status,error)=>Response.json({error},{status}),
      runWorkspaceOperation:async()=>{executions++;return{sellerId:8}},workspaceFailure:()=>Response.json({}, {status:500}),
    },
  })
  async function request(expected){return route.PUT(new Request('https://local.test/api/seller/workspace/saveProfile',{
    method:'PUT',headers:{'Content-Type':'application/json',...(expected===undefined?{}:{'X-Sidra-Seller-Id':expected})},
    body:JSON.stringify({params:{},data:{displayName:'Actual brand',contactEmail:'business@example.test',supportPhone:'+994000000000'}}),
  }),{params:Promise.resolve({operation:'saveProfile'})})}
  for(const expected of ['7','0','8bad','9007199254740992'])assert.equal((await request(expected)).status,403)
  assert.equal(executions,0)
  assert.equal((await request('8')).status,200);assert.equal((await request(undefined)).status,200)
  assert.equal(executions,2)
})
class ApiError extends Error {constructor(kind,service,status){super(kind);this.kind=kind;this.service=service;this.status=status}}
function server(apiRequest) {return load('lib/seller-workspace/server.ts',{'@/lib/api/http':{apiRequest},'@/lib/api/errors':{ApiError},'./operations':operations,'./schemas':{workspaceSchemas},'./validation':validation,'@/lib/auth/seller-route':{privateHeaders:{'Cache-Control':'private, no-store'}}})}

test('every configured operation and request schema matches the supplied OpenAPI',()=>{
  const spec=JSON.parse(readFileSync('docs/openapi/integration-only-2026-11-19/seller.json','utf8'))
  for(const [name,op]of Object.entries(workspaceOperations)){
    const actual=spec.paths['/api/v1/seller-center/'+op.path]?.[op.method.toLowerCase()]
    assert.ok(actual,name)
    assert.equal(actual.requestBody?.content?.['application/json']?.schema?.$ref?.split('/').at(-1),op.request,name)
  }
})
test('resource paths reject traversal, extra parameters, decimals and unsafe integers',()=>{
  assert.equal(operationPath(workspaceOperations.listing,{productId:'12'}),'/api/v1/seller-center/listings/12')
  for(const productId of ['../12','12?x=1','0','-1','1.5','9007199254740992',''])assert.throws(()=>operationPath(workspaceOperations.listing,{productId}))
  assert.throws(()=>operationPath(workspaceOperations.profile,{sellerId:7}))
})
test('validation distinguishes missing required fields, false, zero, enums and numeric constraints',()=>{
  assert.equal(validateContract({replacementSkuId:2,settlePriceDifference:false,idempotencyKey:'test-key-123',correlationId:'test-key-456'},workspaceSchemas.OpenExchangeRequest,workspaceSchemas),null)
  assert.ok(validateContract({declaredValue:0,sealNumber:'Test'},workspaceSchemas.FulfillmentSealRequest,workspaceSchemas))
  assert.ok(validateContract({metal:'INVALID',hallmark:'Test',weightGrams:1},workspaceSchemas.JewelleryAttributeRequest,workspaceSchemas))
  assert.ok(validateContract({iban:'x'},workspaceSchemas.SellerFinanceRequest,workspaceSchemas))
  assert.ok(validateContract({displayName:'x',contactEmail:'x',supportPhone:'x',sellerId:99},workspaceSchemas.SellerProfileRequest,workspaceSchemas))
})
test('prototype keys and malformed nested values are rejected',()=>{
  assert.ok(validateContract(JSON.parse('{"__proto__":{}}'),{type:'object',additionalProperties:true},workspaceSchemas))
  assert.ok(validateContract({stock:{'7':'bad'}},{type:'object',properties:{stock:{type:'object',additionalProperties:{type:'integer'}}}},workspaceSchemas))
  assert.ok(validateContract({stockOnHand:-1,skuCode:'T',unitPrice:5},workspaceSchemas.ListingSkuRequest,workspaceSchemas))
})

test('listing edits omit absent optional response fields while retaining false and zero',()=>{
  const {listingBody}=load('lib/seller-workspace/listing-request.ts')
  const body=listingBody({name:'Owned listing',description:'Test',originalPrice:44.5,categoryId:null,subCategoryId:null,brand:null,gender:null,jewellery:false},{originalPrice:0})
  assert.equal(body.jewellery,false);assert.equal(body.originalPrice,0)
  for(const key of ['categoryId','subCategoryId','brand','gender'])assert.equal(Object.hasOwn(body,key),false)
  assert.equal(validateContract(body,workspaceSchemas.UpdateListingRequest,workspaceSchemas),null)
  assert.ok(validateContract(listingBody({name:null,description:'Test',originalPrice:1}),workspaceSchemas.UpdateListingRequest,workspaceSchemas))
})
test('cross-seller listing mutation is blocked before any write',async()=>{
  const calls=[];const s=server(async op=>{calls.push(op);return{id:12,sellerId:99}})
  await assert.rejects(s.runWorkspaceOperation('updateListing',{productId:12},{name:'x',description:'x',originalPrice:1},'test-token',7),error=>error.status===403)
  assert.equal(calls.length,1);assert.equal(calls[0].method,'GET')
})
test('a same-seller response with the wrong resource ID cannot authorize a mutation',async()=>{
  const calls=[];const s=server(async op=>{calls.push(op);return{id:13,sellerId:7,variants:[]}})
  await assert.rejects(s.runWorkspaceOperation('updateListing',{productId:12},{name:'x',description:'x',originalPrice:1},'test-token',7),error=>error.status===403)
  assert.equal(calls.length,1)
})
test('own writes are re-read and mismatched persisted fields fail verification',async()=>{
  let writes=0
  const s=server(async op=>{if(op.method==='PUT'){writes++;return{sellerId:7,displayName:'Expected',contactEmail:'test',supportPhone:'test'}};return{sellerId:7,displayName:'Wrong',contactEmail:'test',supportPhone:'test'}})
  await assert.rejects(s.runWorkspaceOperation('saveProfile',{}, {displayName:'Expected',contactEmail:'test',supportPhone:'test'},'test-token',7))
  assert.equal(writes,1)
})
test('own response checks reject foreign nested objects and staff organizations',()=>{
  const s=server(()=>{})
  assert.throws(()=>s.assertOwnResponse({sellerId:7,children:[{sellerId:8}]},7))
  assert.throws(()=>s.assertOwnResponse({organizationSellerId:8,memberSellerId:7},7))
  s.assertOwnResponse({organizationSellerId:7,memberSellerId:8},7)
})
test('only declared response fields are forwarded, including inside nested records',()=>{
  const value=validation.projectContract({sellerId:7,displayName:'Own name',password:'secret',accessToken:'secret',internalNotes:'private'},workspaceSchemas.SellerProfileResponse,workspaceSchemas)
  assert.equal(value.displayName,'Own name');assert.equal(value.password,undefined);assert.equal(value.accessToken,undefined);assert.equal(value.internalNotes,undefined)
})
test('uncertain writes and missing records retain accurate status codes',async()=>{
  const s=server(()=>{})
  const r=s.workspaceFailure(new ApiError('timeout','seller'),true)
  assert.equal(r.status,504);assert.equal((await r.json()).uncertain,true)
  assert.equal(s.workspaceFailure(new ApiError('http','seller',404)).status,404)
})

test('accepted writes followed by denied readback remain uncertain instead of looking like a rejected write',async()=>{
  let writes=0
  const s=server(async operation=>{
    if(operation.method==='PUT') { writes++; return {sellerId:7,displayName:'Test',contactEmail:'test@example.test',supportPhone:'+994000000000'} }
    throw new ApiError('http','seller',403)
  })
  let failure
  try { await s.runWorkspaceOperation('saveProfile',{}, {displayName:'Test',contactEmail:'test@example.test',supportPhone:'+994000000000'},'test-token',7) }
  catch(error) { failure=error }
  assert.ok(failure)
  const response=s.workspaceFailure(failure,true)
  assert.equal(response.status,502)
  assert.equal((await response.json()).uncertain,true)
  assert.equal(writes,1)
})
test('large JSON and unexpected content types are rejected without upstream calls',async()=>{
  const s=server(()=>{})
  assert.equal(await s.readWorkspaceBody(new Request('https://local.test',{method:'POST',headers:{'Content-Type':'application/json'},body:' '.repeat(70000)})),null)
  assert.equal(await s.readWorkspaceBody(new Request('https://local.test',{method:'POST',body:'{}'})),null)
})

test('agreement URL keeps its existing download intent and requires actual service versions',async()=>{
  async function route(identity,current,accepted=[],version='current'){
    const s=server(()=>{})
    return load('app/admin/settings/agreement/document/route.ts',{
      '@/lib/seller-products/server':{sellerContext:async()=>identity},
      '@/lib/auth/seller-route':{privateHeaders:{'Cache-Control':'private, no-store'}},
      '@/lib/seller-workspace/server':{runWorkspaceOperation:async key=>key==='acceptedAgreements'?accepted:current,workspaceError:s.workspaceError,workspaceFailure:s.workspaceFailure},
      '@/lib/seller-workspace/validation':validation,
    }).GET(new Request('http://127.0.0.1:3000/admin/settings/agreement/document?version='+version))
  }
  assert.equal((await route(new Response(null,{status:401}),{})).status,401)
  const absent=await route({token:'test',id:7},{currentPublished:null})
  assert.equal(absent.status,404);assert.equal(absent.headers.get('Location'),null)
  const actual=await route({token:'test',id:7},{currentPublished:{id:19}})
  assert.equal(actual.status,307);assert.equal(actual.headers.get('Location'),'/api/seller/export?kind=agreementPdf&id=19')
  const previous=await route({token:'test',id:7},{currentPublished:{id:19,previousVersionId:18}},[{agreementVersionId:17},{agreementVersionId:18}],'previous')
  assert.equal(previous.headers.get('Location'),'/api/seller/export?kind=agreementPdf&id=18')
  assert.equal((await route({token:'test',id:7},{currentPublished:{id:19,previousVersionId:18}},[{agreementVersionId:17}],'previous')).status,404)
})

test('support projections use only returned cases/notices and retain local drafts separately',()=>{
  const data=load('app/admin/_components/support-api-data.ts',{'@/lib/seller-workspace/validation':validation})
  const model=load('app/admin/_components/support-notices-model.ts')
  assert.equal(data.supportCasesFromApi([]).length,0)
  const cases=data.supportCasesFromApi([{caseId:9,subject:'Own case',channel:'SUPPORT_CASE',status:'CLOSED'}])
  assert.equal(cases[0].priority,'—');assert.equal(cases[0].status,'Closed');assert.equal(cases[0].created,'')
  assert.equal(model.supportCounts(cases).Closed,1)
  const saved=model.parseSupportWorkspace(JSON.stringify({replies:{9:{reply:'Local draft',note:''}}}),cases)
  assert.equal(saved.replies['9'].reply,'Local draft')
  assert.equal(saved.cases.length,0)
  assert.equal(data.supportNoticesFromApi([{id:1,caseId:9,title:'Own notice',noticeType:'AGREEMENT'}])[0].agreement,true)
})

test('canonical authentication does not bypass denied accounts and legacy profile reads remain separate',async()=>{
  const contracts=load('lib/api/contracts/seller.ts')
  const identity=load('lib/auth/seller-identity.ts',{'../api/contracts/seller':contracts})
  function session(apiRequest){return load('lib/auth/seller-session.ts',{
    'next/headers':{cookies:async()=>({get:key=>key==='sidra_seller_access'?{value:'test-token'}:undefined})},
    '@/lib/api/errors':{ApiError},'@/lib/api/http':{apiRequest},'@/lib/api/contracts/seller':contracts,
    './seller-identity':identity,
    './seller-cookie':{ACCESS_COOKIE:'sidra_seller_access',REFRESH_COOKIE:'sidra_seller_refresh',sellerCookieOptions:{},isTokenPair:()=>false,accessLifetimeSeconds:()=>10,authenticatedSubjectEmail:()=> 'pending@example.test'},
  })}
  const calls=[]
  const pending=session(async op=>{calls.push(op);return{sellerId:12,email:'pending@example.test',fullName:'Own name',role:'USER'}})
  const own=await pending.resolveSellerIdentity()
  assert.equal(own.profile.id,12);assert.equal(own.source,'canonical');assert.equal(calls.length,1)
  for(const status of [403,502])await assert.rejects(session(async()=>{throw new ApiError('http','seller',status)}).resolveSellerIdentity(),error=>error.status===status)
  assert.equal(await session(async()=>{throw new ApiError('http','seller',401)}).resolveSellerIdentity(),null)
  const legacyCalls=[]
  const legacy=session(async op=>{legacyCalls.push(op.path);if(op.path.endsWith('accounts/me'))throw new ApiError('http','seller',404);return{id:6,fullName:'Existing owner',brandName:'Existing brand'}})
  assert.equal((await legacy.resolveSellerIdentity()).source,'myInfo');assert.equal(legacyCalls.length,2)
  legacyCalls.length=0
  const profile=await legacy.resolveSellerIdentity({legacyProfile:true})
  assert.equal(profile.profile.brandName,'Existing brand');assert.equal(legacyCalls.length,1);assert.equal(legacyCalls[0],'/api/v1/seller/myInfo')
})

test('registration sends only existing account fields and does not confuse creation with login',async()=>{
  const s=server(()=>{})
  async function registration(loginWorks){const calls=[];let cleared=0
    const route=load('app/api/seller/auth/register/route.ts',{
      '@/lib/api/http':{apiRequest:async op=>{calls.push(op);if(op.path.endsWith('/accounts'))return{sellerId:12,email:'pending@example.test'};if(!loginWorks)throw new ApiError('http','seller',401);return{accessToken:'private-token',refreshToken:'private-refresh'}}},
      '@/lib/auth/seller-session':{isTokenPair:()=>true,setSellerSession:async()=>true,clearSellerSession:async()=>{cleared++}},
      '@/lib/auth/seller-route':{sameOrigin:()=>true,deniedOrigin:()=>new Response(null,{status:403}),invalidInput:()=>new Response(null,{status:400}),privateHeaders:{'Cache-Control':'private, no-store'},readJsonObject:async req=>req.json(),authFailure:()=>new Response(null,{status:502})},
      '@/lib/seller-workspace/server':s,
    })
    const response=await route.POST(new Request('http://127.0.0.1:3000/api/seller/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fullName:'Test owner',email:'pending@example.test',password:'Synthetic-Test-123!',phone:'+994501234567',role:'ADMIN'})}))
    const value=await response.json()
    assert.equal(response.status,201);assert.equal(calls[0].path,'/api/v1/seller-center/accounts');assert.equal(calls[0].body.phone,'+994501234567');assert.equal(calls[0].body.role,undefined)
    assert.equal(value.signedIn,loginWorks);assert.equal(value.accessToken,undefined);assert.equal(cleared,loginWorks?0:1)
    assert.equal(calls.filter(op=>op.path.endsWith('/accounts')).length,1)
  }
  await registration(true);await registration(false)
})

