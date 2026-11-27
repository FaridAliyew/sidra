// Authorized test backend only. Tests the nine reported endpoint defects.
// Credentials/tokens stay private; only our verified marker products are removed.
import { readFile, writeFile, mkdir } from 'node:fs/promises'

const runName = process.argv.find(argument => argument.startsWith('--run='))?.slice('--run='.length)
if(runName && !/^[a-zA-Z0-9_-]{1,64}$/.test(runName))throw new Error('Invalid test run name')
const testDate = process.argv.find(argument => argument.startsWith('--date='))?.slice('--date='.length) ?? new Date().toISOString().slice(0,10)
if(!/^\d{4}-\d{2}-\d{2}$/.test(testDate))throw new Error('Invalid test date')
const output = new URL('../docs/openapi/retest-'+testDate+'/'+(runName?runName+'/':''), import.meta.url)
await mkdir(output, { recursive: true })
const accounts = JSON.parse(await readFile(new URL('../.env.integration-test.local', import.meta.url), 'utf8'))
const rows = []
const verdicts = []
const secrets = Object.values(accounts).filter(value => value && typeof value === 'object').flatMap(value => [value.email,value.password]).filter(Boolean)
const tokens = {}
const cleanupIds = new Set()
const isSuccess = status => status >= 200 && status < 300
const save = () => writeFile(new URL('endpoint-results.json',output),JSON.stringify({ checkedAtUtc:new Date().toISOString(),verdicts,requests:rows,remainingFixtureIds:[...cleanupIds] },null,2)+'\n')
function shape(value,depth=0) {
  if(value===null)return 'null'
  if(Array.isArray(value))return {type:'array',count:value.length,item:value.length?shape(value[0],depth+1):null}
  if(typeof value!=='object')return typeof value
  return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,depth<2?shape(item,depth+1):typeof item]))
}
function redact(value) {
  let text=String(value)
  for(const secret of secrets)text=text.replaceAll(secret,'[redacted]')
  return text.replace(/eyJ[A-Za-z0-9_.-]+/g,'[redacted-token]').slice(0,750)
}
async function call(service,method,path,{account='sellerA',body,anonymous=false,label,caseId}={}) {
  const row={checkedAtUtc:new Date().toISOString(),service,method,path:path.startsWith('/api/v1/auth/refresh')?'/api/v1/auth/refresh?refreshToken=[redacted]':path,label,caseId}
  try {
    const response=await fetch('https://'+service+'-api.sidra.gold'+path,{
      method,headers:{'Cache-Control':'no-cache',Pragma:'no-cache',...(!anonymous&&tokens[account]?{Authorization:'Bearer '+tokens[account]}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},
      body:body?body instanceof FormData?body:JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000),redirect:'error',cache:'no-store',
    })
    const text=await response.text()
    let data;try{data=JSON.parse(text)}catch{data=text}
    row.status=response.status;row.responseShape=shape(data);row.bodyBytes=Buffer.byteLength(text)
    row.responseDate=response.headers.get('date')
    row.cacheStatus=response.headers.get('cf-cache-status')??response.headers.get('x-cache')
    row.requestId=response.headers.get('x-request-id')??response.headers.get('x-correlation-id')??response.headers.get('cf-ray')
    if(!response.ok)row.error=redact(typeof data==='string'?data:data?.message??data?.error??data?.detail??'')
    if(typeof data?.accessToken==='string')secrets.push(data.accessToken)
    if(typeof data?.refreshToken==='string')secrets.push(data.refreshToken)
    rows.push(row);console.log(JSON.stringify(row));await save()
    return {status:response.status,data}
  }catch(error){row.error=error.name+': request failed';rows.push(row);console.log(JSON.stringify(row));await save();return {status:null,data:null}}
}
async function login(account) {
  const credentials=accounts[account]
  const result=await call('seller','POST','/api/v1/auth/login',{anonymous:true,body:{email:credentials.email,password:credentials.password},label:account+': fresh login'})
  if(typeof result.data?.accessToken==='string'){tokens[account]=result.data.accessToken;return result.data}
  return null
}
function outcome(id,status,facts={}){const result={id,status,...facts};verdicts.push(result);console.log(JSON.stringify(result));return result}
const profileFields=['fullName','brandName','brandEmail','brandVOEN','fatherName','finCode','brandPhone']
const ownProfile=data=>data&&Number.isSafeInteger(data.id)&&data.id>0&&data.brandEmail===accounts.sellerA.email
let freshTokens=await login('sellerA')
await login('sellerB')
if(!freshTokens){outcome('prerequisite','blocked',{reason:'Seller test account login did not return an access token'});await save();process.exitCode=1}
else {
  const before=await call('seller','GET','/api/v1/seller/myInfo',{caseId:'1',label:'own profile before update'})
  const profileCase=outcome('1',before.status===200&&ownProfile(before.data)?'fixed':'still-failing',{httpStatus:before.status,ownIdentityCorrect:ownProfile(before.data)===true})
  if(process.argv.includes('--writes')) {
    const update={fullName:accounts.sellerA.fullName,brandName:'SIDRA Backend Retest A',brandEmail:accounts.sellerA.email,brandVOEN:'0000000001',fatherName:'Integration Test',finCode:'TEST00A',brandPhone:'+994000000000'}
    const put=await call('seller','PUT','/api/v1/seller',{caseId:'2',body:update,label:'save only our synthetic test profile'})
    if(isSuccess(put.status)) {
      const after=await call('seller','GET','/api/v1/seller/myInfo',{label:'verify profile persistence'})
      const persisted=after.status===200&&ownProfile(after.data)&&profileFields.every(key=>after.data[key]===update[key])
      outcome('2',persisted?'fixed':'needs-verification',{httpStatus:put.status,persistenceVerified:persisted})
      if(ownProfile(after.data)){profileCase.ownIdentityCorrectAfterSave=true;if(!profileCase.ownIdentityCorrect)profileCase.status='works-after-profile-save'}
    } else outcome('2',put.status===400||put.status===422?'fixture-validation-blocked':'still-failing',{httpStatus:put.status})
  }else outcome('2','not-run',{reason:'--writes required'})

  const monthly=await call('seller','GET','/api/v1/seller/dashboard/monthly-stats',{caseId:'4'})
  outcome('4',monthly.status===200&&Array.isArray(monthly.data)?'fixed':'still-failing',{httpStatus:monthly.status,itemKeys:Array.isArray(monthly.data)&&monthly.data[0]&&typeof monthly.data[0]==='object'?Object.keys(monthly.data[0]):[]})
  const revenue=await call('seller','GET','/api/v1/seller/dashboard/total-revenue',{caseId:'5'})
  outcome('5',revenue.status===200&&typeof revenue.data==='number'&&Number.isFinite(revenue.data)?'fixed':'still-failing',{httpStatus:revenue.status,numeric:typeof revenue.data==='number',emptyBody:revenue.data===''})
  const refreshed=await call('seller','POST','/api/v1/auth/refresh?refreshToken='+encodeURIComponent(freshTokens.refreshToken),{caseId:'3'})
  if(isSuccess(refreshed.status)&&typeof refreshed.data?.accessToken==='string') {
    tokens.sellerA=refreshed.data.accessToken
    const verified=await call('seller','GET','/api/v1/seller/myInfo',{label:'new access token accepted'})
    outcome('3',verified.status===200?'fixed':'needs-verification',{httpStatus:refreshed.status,newAccessAccepted:verified.status===200,refreshTokenReturned:typeof refreshed.data.refreshToken==='string'})
  }else {
    outcome('3',isSuccess(refreshed.status)?'response-contract-changed':'still-failing',{httpStatus:refreshed.status})
    freshTokens=await login('sellerA')
  }

  const user=await call('user','POST','/api/v1/auth/login',{anonymous:true,caseId:'9',body:{email:accounts.sellerA.email,password:accounts.sellerA.password},label:'same seller credentials at user service; account-sharing is not assumed'})
  outcome('9',isSuccess(user.status)?'fixed':user.status===401||user.status===403?'proper-auth-rejection':'still-failing',{httpStatus:user.status,sharedAccountFlowVerified:isSuccess(user.status)})

  if(process.argv.includes('--writes')) {
    const own=await call('seller','GET','/api/v1/seller/myInfo',{label:'identity for fixture ownership'})
    let sellerId=ownProfile(own.data)?own.data.id:null
    if(!sellerId){const directory=await call('seller','GET','/api/v1/seller',{label:'server-side exact own email identity fallback'});const matches=Array.isArray(directory.data)?directory.data.filter(item=>item.brandEmail===accounts.sellerA.email):[];if(matches.length===1)sellerId=matches[0].id}
    const categories=await call('seller','GET','/api/v1/sub-category',{label:'existing category contract for fixture'})
    const subCategoryId=Array.isArray(categories.data)?categories.data.find(item=>Number.isSafeInteger(item.id)&&item.id>0)?.id:null
    if(!sellerId||!subCategoryId)outcome('product-prerequisite','blocked',{reason:'No verified own identity or usable subcategory'})
    else {
      const small=await readFile(new URL('../app/images/engagementRing.png',import.meta.url))
      const large=await readFile(new URL('../app/images/ring1.png',import.meta.url))
      const fixture={name:'SIDRA Backend Retest '+Date.now(),originalPrice:42.5,discountedPrice:40,subCategoryId,gender:'UNISEX',description:'Isolated backend fix verification fixture.',colorAndSizeRequests:[{color:'GOLD',photoCount:1,stock:2,sizeStockMap:{'7':2}}],pluses:[],specifications:{purpose:'backend-retest'}}
      const multipart=(data,bytes,method)=>{const form=new FormData();if(method==='PUT')form.append('request',new Blob([JSON.stringify(data)],{type:'application/json'}));else form.append('productRequest',JSON.stringify(data));form.append('images',new Blob([bytes],{type:'image/png'}),'sidra-backend-retest.png');return form}
      async function verifyCreated(result,name) {
        const id=result.data?.id??result.data?.productId
        if(!isSuccess(result.status)||!Number.isSafeInteger(id)||id<1)return null
        const detail=await call('seller','GET','/api/v1/product/'+id,{label:'verify marker ownership before adding cleanup ID'})
        if(detail.data?.productName!==name||detail.data?.sellerId!==sellerId)return null
        cleanupIds.add(id);await save();return id
      }
      try {
        const created=await call('seller','POST','/api/v1/product',{body:multipart(fixture,small,'POST'),label:'owned small-image fixture prerequisite'})
        const id=await verifyCreated(created,fixture.name)
        if(id) {
          const edit={...fixture,name:fixture.name+' updated'}
          const ownerEdit=await call('seller','PUT','/api/v1/product/'+id,{body:multipart(edit,small,'PUT'),label:'owner edit regression on documented path'})
          const afterOwner=await call('seller','GET','/api/v1/product/'+id,{label:'verify owner edit persistence'})
          const ownerVerified=isSuccess(ownerEdit.status)&&afterOwner.status===200&&afterOwner.data?.productName===edit.name&&afterOwner.data?.sellerId===sellerId
          outcome('product-owner-edit',ownerVerified?'passed':'failed',{httpStatus:ownerEdit.status,persistenceVerified:ownerVerified})
          if(tokens.sellerB){
            const denied=await call('seller','PUT','/api/v1/product/'+id,{account:'sellerB',body:multipart({...edit,name:fixture.name+' unauthorized probe'},small,'PUT'),caseId:'7'})
            const afterDenied=await call('seller','GET','/api/v1/product/'+id,{label:'verify denied edit did not change owner product'})
            const unchanged=afterDenied.status===200&&afterDenied.data?.productName===afterOwner.data?.productName&&afterDenied.data?.sellerId===sellerId
            outcome('7',denied.status===403&&ownerVerified&&unchanged?'fixed':isSuccess(denied.status)?'security-failure':'still-failing',{httpStatus:denied.status,ownerEditVerified:ownerVerified,unchangedAfterDenied:unchanged})
          }else outcome('7','not-run',{reason:'Second seller login did not return an access token'})
          const deleted=await call('seller','DELETE','/api/v1/product?id='+id,{label:'owner fixture cleanup'})
          if(isSuccess(deleted.status)){cleanupIds.delete(id);const absent=await call('seller','GET','/api/v1/product/'+id,{caseId:'8'});outcome('8',absent.status===404?'fixed':'still-failing',{httpStatus:absent.status})}
        }else outcome('product-prerequisite','blocked',{reason:'Fixture creation/ownership verification failed'})
        const largeFixture={...fixture,name:fixture.name+' large-image'}
        const uploaded=await call('seller','POST','/api/v1/product',{body:multipart(largeFixture,large,'POST'),caseId:'6',label:'previously rejected image size '+large.byteLength})
        const largeId=await verifyCreated(uploaded,largeFixture.name)
        outcome('6',uploaded.status===413?'fixed':largeId?'size-now-accepted':uploaded.status===400?'validation-response-needs-review':'still-failing',{httpStatus:uploaded.status,bytes:large.byteLength,createdFixtureVerified:!!largeId})
      }finally {
        for(const id of [...cleanupIds]){const result=await call('seller','DELETE','/api/v1/product?id='+id,{label:'finally cleanup verified own marker'});if(isSuccess(result.status))cleanupIds.delete(id)}
      }
    }
  }else for(const id of ['6','7','8'])outcome(id,'not-run',{reason:'--writes required'})
  const directory=await call('seller','GET','/api/v1/seller',{label:'brands metadata aggregate, no PII saved'})
  if(Array.isArray(directory.data))outcome('brands-data','observed',{totalRows:directory.data.length,namedBrands:directory.data.filter(row=>typeof row.brandName==='string'&&row.brandName.trim()).length})
  await save()
  console.log(JSON.stringify({summary:verdicts,remainingFixtureIds:[...cleanupIds]}))
  if(cleanupIds.size||verdicts.some(result=>['still-failing','security-failure','needs-verification','response-contract-changed','fixture-validation-blocked','blocked','failed','not-run'].includes(result.status)))process.exitCode=1
}
