// Runs against the local app and the explicitly authorized SIDRA test backend.
// Never prints cookies, credentials, tokens or real profile values.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const base = process.env.SIDRA_LOCAL_TEST_URL || 'http://127.0.0.1:3000';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Use a local app URL');
const accounts = JSON.parse(await readFile(new URL('../.env.integration-test.local', import.meta.url), 'utf8'));
const checks = [];
function check(name, passed, details = {}) { const row = { name, passed, ...details }; checks.push(row); console.log(JSON.stringify(row)); }
function client() {
  const jar = new Map();
  return async (path, options = {}) => {
    const response = await fetch(base + path, {
      ...options, headers: { ...(options.headers || {}), Cookie: [...jar].map(([key,value])=>key+'='+value).join('; ') },
      signal: AbortSignal.timeout(60000),
    });
    const cookies = response.headers.getSetCookie();
    for (const cookie of cookies) { const pair=cookie.split(';')[0]; const equals=pair.indexOf('='); const key=pair.slice(0,equals); const value=pair.slice(equals+1); if(/max-age=0(?:;|$)/i.test(cookie)) jar.delete(key); else jar.set(key,value); }
    const text = await response.text();
    let data; try { data=JSON.parse(text); } catch { data=null; }
    return { response, cookies, text, data };
  };
}
const a = client();
const requestJson = (body, origin=base) => ({ method:'POST',headers:{ Origin:origin,'Content-Type':'application/json' },body:JSON.stringify(body) });
let result=await a('/api/brands');
check('public brands real response contains only allowed fields',result.response.status===200 && Array.isArray(result.data?.brands) && result.data.brands.every(brand=>Object.keys(brand).every(key=>['id','name'].includes(key))) && !/accessToken|refreshToken|brandEmail|finCode|fatherName/.test(result.text),{status:result.response.status,brandCount:result.data?.brands?.length});
result=await a('/api/seller/auth/session');
check('anonymous seller session denied',result.response.status===401,{status:result.response.status});
const account=accounts.sellerA;
result=await a('/api/seller/auth/login',requestJson({email:account.email,password:account.password,remember:true}));
check('same-origin login returns no tokens',result.response.status===200 && result.data?.ok===true && !/accessToken|refreshToken/.test(result.text),{status:result.response.status});
check('seller credentials live only in HttpOnly SameSite cookies',result.cookies.length===2&&result.cookies.every(cookie=>/httponly/i.test(cookie)&&/samesite=lax/i.test(cookie)),{cookieCount:result.cookies.length});
result=await a('/api/seller/auth/session');
check('authenticated seller session resolves own account',result.response.status===200 && result.data?.authenticated===true,{status:result.response.status,sellerId:result.data?.profile?.id??null});
if(process.argv.includes('--identity')) check('own seller ID equals independently verified test identity',result.data?.profile?.id===account.sellerId,{sellerId:result.data?.profile?.id??null});
result=await a('/api/seller/profile');
check('profile read returns only the authenticated account',result.response.status===200&&result.data?.profile?.id===account.sellerId,{status:result.response.status,sellerId:result.data?.profile?.id??null});
result=await a('/api/seller/profile',{...requestJson({brandName:'incomplete'}),method:'PUT'});
check('partial profile write rejected before upstream',result.response.status===400,{status:result.response.status});
if(process.argv.includes('--write-profile')) {
  const profile={fullName:account.fullName,brandName:'SIDRA Test Brand A',brandEmail:account.email,brandVOEN:'0000000001',fatherName:'Integration Test',finCode:'TEST00A',brandPhone:'+994000000000'};
  result=await a('/api/seller/profile',{...requestJson(profile),method:'PUT'});
  check('profile save is verified or reported as backend failure without false success',result.response.status===200?result.data?.profile?.brandName===profile.brandName:result.response.status===502&&typeof result.data?.error==='string'&&!/base64|SQL|eyJ/.test(result.text),{status:result.response.status,outcome:result.response.status===200?'saved-and-verified':'backend-save-blocked'});
}
result=await a('/api/seller/auth/login',requestJson({},'https://invalid.example'));
check('cross-origin auth write denied',result.response.status===403,{status:result.response.status});
result=await a('/api/seller/auth/logout',{method:'POST',headers:{Origin:base}});
check('logout expires both seller cookies',result.response.status===200&&result.cookies.length===2&&result.cookies.every(cookie=>/max-age=0/i.test(cookie)),{status:result.response.status});
result=await a('/api/seller/auth/session');
check('session denied after logout',result.response.status===401,{status:result.response.status});
result=await a('/api/seller/profile');
check('private profile denied after logout',result.response.status===401,{status:result.response.status});
await writeFile(new URL('../docs/openapi/bff-observations.json',import.meta.url),JSON.stringify({checkedAtUtc:new Date().toISOString(),checks},null,2)+'\n');
if(checks.some(row=>!row.passed))process.exitCode=1;
