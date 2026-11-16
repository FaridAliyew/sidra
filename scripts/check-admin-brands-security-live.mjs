// Authorized SIDRA TEST backend checks. Does not alter application code.
// Creates at most one isolated signup account, whose credentials stay gitignored.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'

const base = process.env.SIDRA_LOCAL_TEST_URL || 'http://127.0.0.1:3000'
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname))
const privateFile = new URL('../.env.integration-test.local', import.meta.url)
const accounts = JSON.parse(await readFile(privateFile, 'utf8'))
const checks = []
function check(name, passed, facts = {}) {
  const row = { name, passed, ...facts }
  checks.push(row)
  console.log(JSON.stringify(row))
}
function client(initialCookies = {}) {
  const jar = new Map(Object.entries(initialCookies))
  return async (path, options = {}) => {
    const response = await fetch(base + path, {
      ...options,
      headers: { ...(options.headers || {}), Cookie: [...jar].map(([key,value]) => key+'='+value).join('; ') },
      signal: AbortSignal.timeout(60000),
    })
    const cookies = response.headers.getSetCookie()
    for (const cookie of cookies) {
      const pair = cookie.split(';')[0]
      const equals = pair.indexOf('=')
      const key = pair.slice(0,equals)
      if (/max-age=0(?:;|$)/i.test(cookie)) jar.delete(key)
      else jar.set(key,pair.slice(equals+1))
    }
    const text = await response.text()
    let data; try { data=JSON.parse(text) } catch { data=null }
    return { response,data,text,cookies }
  }
}
const json = (body, method='POST', origin=base) => ({method,headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)})
const anonymous = client()
const a = client()
let result

for (const [path, method] of [['/api/seller/auth/login','POST'],['/api/seller/auth/register','POST'],['/api/seller/auth/logout','POST'],['/api/seller/profile','PUT'],['/api/seller/products','POST']]) {
  result=await anonymous(path,{method,headers:{'Content-Type':'application/json'},body:'{}'})
  check('write without Origin denied: '+method+' '+path,result.response.status===403,{status:result.response.status})
}
for (const path of ['/api/seller/auth/login','/api/seller/auth/register']) {
  result=await anonymous(path,json({}))
  check('empty auth form rejected: '+path,result.response.status===400,{status:result.response.status})
}
result=await anonymous('/api/seller/auth/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{"email":'})
check('malformed JSON rejected',result.response.status===400,{status:result.response.status})
result=await anonymous('/api/seller/auth/login',json({email:'x'.repeat(10000),password:'not-used'}))
check('oversized auth request rejected',result.response.status===400,{status:result.response.status})
result=await anonymous('/api/seller/auth/login',{method:'POST',headers:{Origin:base,'Content-Type':'text/plain'},body:'{}'})
check('non-JSON auth body rejected',result.response.status===400,{status:result.response.status})
const tampered=client({sidra_seller_access:'invalid.signature.fixture'})
result=await tampered('/api/seller/auth/session')
check('invalid access token rejected and cleared',result.response.status===401&&result.cookies.some(cookie=>/max-age=0/i.test(cookie)),{status:result.response.status})

result=await a('/api/seller/auth/login',json({email:accounts.sellerA.email,password:accounts.sellerA.password}))
check('test account login for negative cases',result.response.status===200,{status:result.response.status})
if(result.response.ok) {
  for(const id of ['0','-1','not-an-id','9007199254740993']) {
    result=await a('/api/seller/products/'+id)
    check('invalid product identifier rejected: '+id,result.response.status===400,{status:result.response.status})
  }
  result=await a('/api/seller/products',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{}'})
  check('non-multipart product write rejected',result.response.status===415,{status:result.response.status})
  result=await a('/api/seller/profile',json({fullName:'x',brandName:'x',brandEmail:'x',brandVOEN:'x',fatherName:'x',finCode:'x',brandPhone:'x'},'PUT','https://invalid.example'))
  check('cross-origin profile write denied',result.response.status===403,{status:result.response.status})
  result=await a('/api/seller/auth/refresh',{method:'POST',headers:{Origin:base}})
  const refreshStatus=result.response.status
  check('refresh success or safe rejection has no tokens in JSON',[200,401].includes(refreshStatus)&&!/accessToken|refreshToken|eyJ/.test(result.text),{status:refreshStatus,backendOutcome:refreshStatus===200?'refreshed':'backend-refresh-rejected'})
  const after=await a('/api/seller/auth/session')
  check('refresh rejection removes usable local session',refreshStatus===200?after.response.status===200:after.response.status===401,{status:after.response.status})
}

if(process.argv.includes('--signup')) {
  if(!accounts.auditSignup) {
    accounts.auditSignup={fullName:'SIDRA Full Audit Test',email:'sidra.audit.'+Date.now()+'.'+randomBytes(3).toString('hex')+'@example.com',password:randomBytes(24).toString('base64url')+'aA1!',registered:false}
    await writeFile(privateFile,JSON.stringify(accounts,null,2))
  }
  const signup=client()
  const account=accounts.auditSignup
  if(!account.registered) {
    result=await signup('/api/seller/auth/register',json({fullName:account.fullName,email:account.email,password:account.password}))
    check('new test seller registration through application',result.response.status===200&&result.data?.ok===true&&!/accessToken|refreshToken/.test(result.text),{status:result.response.status})
    account.registered=result.response.status===200
    await writeFile(privateFile,JSON.stringify(accounts,null,2))
  } else {
    result=await signup('/api/seller/auth/login',json({email:account.email,password:account.password}))
    check('previous audit signup account can log in',result.response.status===200,{status:result.response.status})
  }
  if(account.registered) {
    result=await signup('/api/seller/auth/session')
    check('registered account resolves its own identity',result.response.status===200&&result.data?.authenticated===true&&result.data?.profile?.fullName===account.fullName,{status:result.response.status,sellerId:result.data?.profile?.id??null})
    result=await signup('/api/seller/auth/logout',{method:'POST',headers:{Origin:base}})
    check('new test account can log out',result.response.status===200,{status:result.response.status})
  }
}

await writeFile(new URL('../docs/openapi/retest-security-observations.json',import.meta.url),JSON.stringify({checkedAtUtc:new Date().toISOString(),checks},null,2)+'\n')
if(checks.some(row=>!row.passed)) process.exitCode=1
