// Explicitly authorized test-backend experiment. Only creates/deletes our marked fixture.
import { readFile, writeFile } from 'node:fs/promises';

const privatePath = new URL('../.env.integration-test.local', import.meta.url);
const accounts = JSON.parse(await readFile(privatePath, 'utf8'));
const logPath = new URL('../docs/openapi/product-observations.json', import.meta.url);
const events = [];
try { events.push(...JSON.parse(await readFile(logPath, 'utf8'))); } catch { /* First run. */ }
const tokens = {};
const apiBase = 'https://seller-api.sidra.gold';
const shape = (data) => data === null ? 'null' : Array.isArray(data) ? { type: 'array', count: data.length, fields: data[0] && typeof data[0] === 'object' ? Object.keys(data[0]) : [] } : typeof data === 'object' ? Object.fromEntries(Object.entries(data).map(([key,value]) => [key, value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value])) : typeof data;
async function call(account, method, path, body) {
  const row = { checkedAtUtc: new Date().toISOString(), account, method, path };
  try {
    const response = await fetch(apiBase + path, {
      method, headers: { ...(tokens[account] ? { Authorization: 'Bearer ' + tokens[account] } : {}), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? body instanceof FormData ? body : JSON.stringify(body) : undefined, signal: AbortSignal.timeout(25000),
    });
    const raw = await response.text();
    let data; try { data = JSON.parse(raw); } catch { data = raw; }
    Object.assign(row, { status: response.status, shape: shape(data) });
    if (!response.ok) row.error = (typeof data === 'string' ? data : String(data?.message ?? data?.error ?? '')).slice(0,800).replace(/eyJ[A-Za-z0-9_.-]+/g,'[redacted]');
    events.push(row); console.log(JSON.stringify(row));
    return { status: response.status, data };
  } catch(error) { row.error=error.name; events.push(row); console.log(JSON.stringify(row)); return { status: null, data: null }; }
}
for (const name of ['sellerA','sellerB']) {
  const login = await call(name,'POST','/api/v1/auth/login',{ email: accounts[name].email, password: accounts[name].password });
  tokens[name] = login.data?.accessToken;
}
if (!tokens.sellerA) throw new Error('No test session');
const sellers = await call('sellerA','GET','/api/v1/seller');
if (Array.isArray(sellers.data)) for (const name of ['sellerA','sellerB']) {
  const match = sellers.data.find((seller)=> seller.brandEmail === accounts[name].email || seller.fullName === accounts[name].fullName);
  events.push({ label: name + ': directory exact own identity match', found: Boolean(match), emailMatches:match?.brandEmail===accounts[name].email, fullNameMatches:match?.fullName===accounts[name].fullName, fields: match ? shape(match) : null, sellerId: match?.id ?? null });
  if (match?.id) accounts[name].sellerId = match.id;
}
const categories = await call('sellerA','GET','/api/v1/category');
const categoryId = categories.data?.[0]?.id;
let subCategoryId;
if (categoryId) {
  const subcategories = await call('sellerA','GET','/api/v1/sub-category/category?categoryId='+categoryId);
  subCategoryId = subcategories.data?.[0]?.id;
  if (!subCategoryId && process.argv.includes('--write')) {
    const created = await call('sellerA','POST','/api/v1/sub-category',{ name: 'SIDRA Integration Test Only',categoryId,specification:[] });
    subCategoryId=created.data?.id;
    if(subCategoryId) accounts.testSubCategoryId=subCategoryId;
  }
}
if (process.argv.includes('--write')) {
  const fixture = { name: 'SIDRA Integration Test Ring '+Date.now(),originalPrice:42.5,discountedPrice:40,...(subCategoryId ? { subCategoryId } : {}),gender:'UNISEX',description:'Isolated API integration fixture; not a real sale item.',colorAndSizeRequests:[{color:'GOLD',photoCount:1,stock:2,sizeStockMap:{'7':2}}],pluses:[],specifications:{} };
  const imageBytes = await readFile(new URL('../app/images/engagementRing.png',import.meta.url));
  const multipart = (part='productRequest',jsonBlob=false)=>{
    const form = new FormData();
    form.append(part,jsonBlob ? new Blob([JSON.stringify(fixture)],{type:'application/json'}) : JSON.stringify(fixture));
    form.append('images',new Blob([imageBytes],{type:'image/png'}),'sidra-integration-ring.png');
    return form;
  };
  const created = await call('sellerA','POST','/api/v1/product',multipart());
  const productId = created.data?.id ?? created.data?.productId;
  if(created.status===200 && Number.isSafeInteger(productId)) {
    accounts.testProductId=productId;
    await writeFile(privatePath,JSON.stringify(accounts,null,2));
    const detail=await call('sellerA','GET','/api/v1/product/'+productId);
    events.push({ label:'created fixture round-trip', nameMatches:detail.data?.productName===fixture.name, priceMatches:detail.data?.originalPrice===fixture.originalPrice, stockMatches:detail.data?.totalStock===2, actualSellerId:detail.data?.sellerId??null });
    if(detail.data?.sellerId) accounts.sellerA.sellerId=detail.data.sellerId;
    if(accounts.sellerA.sellerId) await call('sellerA','GET','/api/v1/product/seller?sellerId='+accounts.sellerA.sellerId);
    fixture.name+=' Updated';
    await call('sellerA','PUT','/api/v1/product?id='+productId,multipart('request',true));
    await call('sellerB','PUT','/api/v1/product?id='+productId,multipart('request',true));
    await call('sellerA','DELETE','/api/v1/product?id='+productId);
    await call('sellerA','GET','/api/v1/product/'+productId);
  }
}
await writeFile(privatePath,JSON.stringify(accounts,null,2));
await writeFile(logPath,JSON.stringify(events,null,2)+'\n');
