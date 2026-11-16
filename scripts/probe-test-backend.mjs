// Test environment only. Credentials remain in a gitignored local file.
import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';

const credentialsPath = new URL('../.env.integration-test.local', import.meta.url);
const logPath = new URL('../docs/openapi/authenticated-observations.json', import.meta.url);
const observations = [];
try { observations.push(...JSON.parse(await readFile(logPath, 'utf8'))); } catch { /* First run. */ }
let credentials;
try { credentials = JSON.parse(await readFile(credentialsPath, 'utf8')); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  if (!process.argv.includes('--create-test-accounts')) throw new Error('Pass --create-test-accounts to create isolated test accounts.');
  const suffix = Date.now() + '.' + randomBytes(4).toString('hex');
  credentials = Object.fromEntries(['sellerA', 'sellerB'].map((key) => [key, {
    fullName: 'Sidra Integration ' + key,
    email: 'sidra.integration.' + key.toLowerCase() + '.' + suffix + '@example.com',
    password: randomBytes(24).toString('base64url') + 'aA1!',
    registered: false,
  }]));
  await writeFile(credentialsPath, JSON.stringify(credentials, null, 2));
}

function shape(value, depth = 0) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return { type: 'array', count: value.length, item: value.length ? shape(value[0], depth + 1) : null };
  if (typeof value !== 'object') return typeof value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, depth < 3 ? shape(item, depth + 1) : typeof item]));
}
function findTokens(value) {
  if (!value || typeof value !== 'object') return null;
  if (typeof value.accessToken === 'string' && typeof value.refreshToken === 'string') return value;
  for (const item of Object.values(value)) { const result = findTokens(item); if (result) return result; }
  return null;
}
async function request(service, method, path, { body, token, label, redactQuery = false, rawAuthorization = false } = {}) {
  const url = 'https://' + service + '-api.sidra.gold' + path;
  const row = { checkedAtUtc: new Date().toISOString(), label, service, method, path: redactQuery ? path.split('?')[0] : path, authenticated: Boolean(token) };
  try {
    const response = await fetch(url, {
      method, signal: AbortSignal.timeout(20000),
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: rawAuthorization ? token : 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    Object.assign(row, { status: response.status, responseShape: shape(data) });
    if (response.ok && typeof data === 'string' && path.includes('/dashboard/')) row.primitiveResponse = data.slice(0, 200);
    // Only error descriptions, with credentials explicitly removed, may be logged.
    if (!response.ok) {
      const candidate = typeof data === 'string' ? data : data?.message ?? data?.error ?? data?.detail;
      if (typeof candidate === 'string') {
        let message = candidate.slice(0, 500);
        for (const account of Object.values(credentials)) for (const secret of [account.email, account.password, token]) if (secret) message = message.replaceAll(secret, '[redacted]');
        row.error = message.replace(/eyJ[A-Za-z0-9_.-]+/g, '[redacted-token]');
      }
    }
    observations.push(row);
    console.log(JSON.stringify(row));
    return { status: response.status, data, tokens: findTokens(data) };
  } catch (error) {
    row.error = error.name + ': request failed';
    observations.push(row); console.log(JSON.stringify(row));
    return { status: null, data: null, tokens: null };
  }
}

for (const [key, account] of Object.entries(credentials)) {
  if (!account.registered) {
    if (!process.argv.includes('--create-test-accounts')) continue;
    const registration = await request('seller', 'POST', '/api/v1/auth/register', { body: { fullName: account.fullName, email: account.email, password: account.password }, label: key + ': register' });
    account.registered = registration.status >= 200 && registration.status < 300;
    await writeFile(credentialsPath, JSON.stringify(credentials, null, 2));
  }
  const login = await request('seller', 'POST', '/api/v1/auth/login', { body: { email: account.email, password: account.password }, label: key + ': login' });
  const tokens = login.tokens;
  if (!tokens) continue;
  // Decoding here records claim NAMES and role only, never email, signature or token.
  try {
    const payload = JSON.parse(Buffer.from(tokens.accessToken.split('.')[1], 'base64url').toString('utf8'));
    const role = payload.role ?? payload.roles ?? payload.authorities ?? null;
    observations.push({ label: key + ': JWT contract (decoded, NOT signature verified)', claims: Object.keys(payload), role, lifetimeSeconds: typeof payload.exp === 'number' && typeof payload.iat === 'number' ? payload.exp - payload.iat : null });
    console.log(JSON.stringify(observations.at(-1)));
  } catch { /* Opaque tokens need no decoding. */ }
  const profile = await request('seller', 'GET', '/api/v1/seller/myInfo', { token: tokens.accessToken, label: key + ': profile' });
  if (process.argv.includes('--raw-header')) {
    await request('seller', 'GET', '/api/v1/seller/myInfo', { token: tokens.accessToken, rawAuthorization: true, label: key + ': profile raw Authorization' });
    if (process.argv.includes('--write-profile')) await request('seller', 'PUT', '/api/v1/seller', { token: tokens.accessToken, rawAuthorization: true, label: key + ': save profile raw Authorization', body: { fullName: account.fullName, brandName: 'SIDRA Test Brand ' + key.slice(-1), brandEmail: account.email, brandVOEN: key === 'sellerA' ? '0000000001' : '0000000002', fatherName: 'Integration Test', finCode: key === 'sellerA' ? 'TEST00A' : 'TEST00B', brandPhone: '+994000000000' } });
  }
  if (profile.status === 200 && Number.isSafeInteger(profile.data?.id)) {
    account.sellerId = profile.data.id;
    await writeFile(credentialsPath, JSON.stringify(credentials, null, 2));
  }
  if (process.argv.includes('--write-profile')) {
    const updated = await request('seller', 'PUT', '/api/v1/seller', {
      token: tokens.accessToken, label: key + ': save synthetic test profile',
      body: { fullName: account.fullName, brandName: 'SIDRA Test Brand ' + key.slice(-1), brandEmail: account.email, brandVOEN: key === 'sellerA' ? '0000000001' : '0000000002', fatherName: 'Integration Test', finCode: key === 'sellerA' ? 'TEST00A' : 'TEST00B', brandPhone: '+994000000000' },
    });
    if (updated.status === 200) {
      const after = await request('seller', 'GET', '/api/v1/seller/myInfo', { token: tokens.accessToken, label: key + ': profile after save' });
      if (Number.isSafeInteger(after.data?.id)) {
        account.sellerId = after.data.id;
        await writeFile(credentialsPath, JSON.stringify(credentials, null, 2));
      }
    }
  }
  if (key === 'sellerA') {
    for (const path of ['/api/v1/category', '/api/v1/seller', '/api/v1/seller/dashboard/total-sales', '/api/v1/seller/dashboard/total-revenue', '/api/v1/seller/dashboard/monthly-stats']) {
      const result = await request('seller', 'GET', path, { token: tokens.accessToken, label: key + ': read' });
      if (path === '/api/v1/seller' && Array.isArray(result.data)) {
        const own = result.data.find((seller) => seller.brandEmail === account.email);
        if (own?.id) { account.sellerId = own.id; await writeFile(credentialsPath, JSON.stringify(credentials, null, 2)); observations.push({ label: key + ': own seller directory match', found: true, sellerId: own.id }); }
      }
    }
    await request('user', 'GET', '/api/v1/order', { token: tokens.accessToken, label: key + ': cross-service orders' });
    const refresh = await request('seller', 'POST', '/api/v1/auth/refresh?refreshToken=' + encodeURIComponent(tokens.refreshToken), { label: key + ': refresh', redactQuery: true });
    if (refresh.tokens) await request('seller', 'GET', '/api/v1/seller/myInfo', { token: refresh.tokens.accessToken, label: key + ': refreshed profile' });
    if (process.argv.includes('--refresh-with-auth')) await request('seller', 'POST', '/api/v1/auth/refresh?refreshToken=' + encodeURIComponent(tokens.refreshToken), { token: tokens.accessToken, label: key + ': refresh with bearer', redactQuery: true });
  }
}
await writeFile(logPath, JSON.stringify(observations, null, 2) + '\n');
