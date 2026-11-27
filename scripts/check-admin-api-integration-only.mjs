// Explicitly supplied test account; no new account, payout, message or publication.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const base='http://127.0.0.1:3000',rows=[],account=JSON.parse(await readFile('.env.integration-test.local','utf8')).sellerA
let cookie=''
const evidencePath='docs/admin-api-integration-only/'+(process.argv.includes('--read-only')?'live-read-checks.json':'live-checks.json')
await mkdir('docs/admin-api-integration-only',{recursive:true})
async function persist(){await writeFile(evidencePath,JSON.stringify({checkedAtUtc:new Date().toISOString(),testAccountOnly:true,browserStateUnchanged:true,rows},null,2)+'\n')}
async function request(path,method='GET',body){
 try{
 const response=await fetch(base+path,{method,headers:{Origin:base,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(35000)})
 const text=await response.text();let result;try{result=text?JSON.parse(text):null}catch{result=null}
 rows.push({path,method,status:response.status,error:result?.error??null})
 await persist()
 return{response,result}
 }catch(error){rows.push({path,method,status:0,error:error.name});await persist();return{response:Response.error(),result:null}}
}
const login=await request('/api/seller/auth/login','POST',{email:account.email,password:account.password})
if(login.response.status===200){
 cookie=login.response.headers.getSetCookie().map(value=>value.split(';')[0]).join('; ')
 const bank=await request('/api/seller/workspace/bank')
 for(const key of ['profile','legal','onboarding','store','balance','statement','payouts','currentAgreement','orders','listings'])await request('/api/seller/workspace/'+key)
 if(process.argv.includes('--bank-write')){
  const saved=bank.result?.data
  if(bank.response.status===200&&saved&&typeof saved.bankName==='string'&&saved.bankName.includes('TEST BANK')){
   const body={bankName:saved.bankName,iban:saved.iban,accountHolder:saved.accountHolder}
   const write=await request('/api/seller/workspace/saveBank','PUT',{params:{},data:body})
   const verified=await request('/api/seller/workspace/bank')
   rows.push({check:'same synthetic bank values read after write',passed:write.response.status===200&&Object.entries(body).every(([k,v])=>verified.result?.data?.[k]===v)})
  }else rows.push({check:'bank write',skipped:'Bank is not the previously retained synthetic fixture.'})
 }
}
const result={checkedAtUtc:new Date().toISOString(),testAccountOnly:true,browserStateUnchanged:true,rows}
await persist();console.log(JSON.stringify(result,null,2))
process.exit(login.response.status!==200||rows.some(r=>r.passed===false)?1:0)
