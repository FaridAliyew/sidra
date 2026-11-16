import { isSellerResponseDTO, type SellerResponseDTO } from '../api/contracts/seller'

/** Never return a public directory response or guess identity from a display name. */
export function selectExactSellerByEmail(value: unknown, email: string): SellerResponseDTO | null {
  if (!Array.isArray(value) || !value.every(isSellerResponseDTO)) return null
  const matches = value.filter((seller) => seller.brandEmail === email && Number.isSafeInteger(seller.id))
  return matches.length === 1 ? matches[0] : null
}
