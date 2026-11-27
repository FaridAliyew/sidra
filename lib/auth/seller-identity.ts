import { isSellerResponseDTO, type SellerResponseDTO } from '../api/contracts/seller'

/** Never return a public directory response or guess identity from a display name. */
export function selectExactSellerByEmail(value: unknown, email: string): SellerResponseDTO | null {
  if (!Array.isArray(value) || !value.every(isSellerResponseDTO)) return null
  const matches = value.filter((seller) => seller.brandEmail === email && Number.isSafeInteger(seller.id))
  return matches.length === 1 ? matches[0] : null
}

/** Canonical account identity is authenticated by accounts/me, not inferred from legacy role access. */
export function canonicalAccountProfile(value: unknown, subjectEmail: string | null): SellerResponseDTO | null {
  if (!value || typeof value !== 'object' || !subjectEmail) return null
  const account = value as Record<string, unknown>
  if (!Number.isSafeInteger(account.sellerId) || Number(account.sellerId) <= 0 || account.email !== subjectEmail || !['USER', 'SELLER', 'ADMIN'].includes(String(account.role))) return null
  // Account contact details are not silently relabelled as brand contact details.
  return { id: account.sellerId as number, fullName: typeof account.fullName === 'string' ? account.fullName : null, brandName: null }
}
