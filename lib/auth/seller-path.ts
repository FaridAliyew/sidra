const publicSellerPaths = new Set(['/admin', '/admin/register', '/admin/account-recovery', '/admin/email-verification'])

export function isPublicSellerPath(path: string): boolean { return publicSellerPaths.has(path) }

export function safeSellerReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/admin/') || value.startsWith('//') || value.includes('\\') || value.includes('?') || value.includes('#') || value.includes('%')) return '/admin/dashboard'
  if (value.split('/').slice(1).some((segment) => segment === '.' || segment === '..' || segment === '')) return '/admin/dashboard'
  if (isPublicSellerPath(value)) return '/admin/dashboard'
  return value
}
