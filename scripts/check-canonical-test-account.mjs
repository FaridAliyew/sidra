// Reuses the existing explicitly authorized synthetic account; never creates an account or changes its role.
import { readFile, writeFile } from 'node:fs/promises'
const accountPath = process.argv.find(value => value.startsWith('--account-file='))?.slice(15)
if (!accountPath) throw Error('Pass the existing private synthetic account file with --account-file=')
const credentials = JSON.parse(await readFile(accountPath, 'utf8'))
const base = 'http://127.0.0.1:3000', rows = []
let cookie = ''
async function request(path, method = 'GET', body) {
  try {
    const response = await fetch(base + path, { method, headers: { Origin: base,
      ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(35000) })
    const data = await response.json().catch(() => null)
    rows.push({ path, method, status: response.status, error: data?.error ?? null })
    if (path.endsWith('/login') && response.ok) cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
    return { status: response.status, data }
  } catch (error) { rows.push({ path, method, status: 0, error: error.name }); return { status: 0 } }
}
const login = await request('/api/seller/auth/login', 'POST', { email: credentials.email, password: credentials.password })
if (login.status === 200) {
  const session = await request('/api/seller/auth/session')
  const result = await request('/api/seller/workspace/account')
  const account = result.data?.data
  const own = account?.sellerId === session.data?.profile?.id && account?.sellerId === credentials.sellerId && account?.email === credentials.email
  rows.push({ check: 'canonical own identity', passed: own, role: account?.role })
  if (result.status === 200 && own) {
    const profile = await request('/api/seller/workspace/profile')
    for (const key of ['legal', 'onboarding', 'store']) await request('/api/seller/workspace/' + key)
    if (process.argv.includes('--write-profile')) {
      const existing = profile.data?.data
      const body = existing ? { displayName: existing.displayName, contactEmail: existing.contactEmail,
        supportPhone: existing.supportPhone, ...(existing.about == null ? {} : { about: existing.about }) }
        : { displayName: credentials.fullName, contactEmail: credentials.email, supportPhone: credentials.phone,
          about: 'Synthetic admin integration test profile.' }
      if (body.displayName && body.contactEmail && body.supportPhone) {
        const write = await request('/api/seller/workspace/saveProfile', 'PUT', { params: {}, data: body })
        const after = await request('/api/seller/workspace/profile')
        rows.push({ check: 'own canonical profile persists', passed: write.status === 200 && Object.entries(body).every(([key, value]) => after.data?.data?.[key] === value) })
      } else rows.push({ check: 'profile write', skipped: 'Actual required fields unavailable' })
    }
  }
}
await writeFile('docs/admin-api-integration-only/canonical-readiness-latest.json', JSON.stringify({ checkedAtUtc: new Date().toISOString(), testAccountOnly: true, rows }, null, 2) + '\n')
console.log(JSON.stringify(rows, null, 2))
