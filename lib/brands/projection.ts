/** The public response schema contains only these two fields. */
export type PublicBrand = { id: number; name: string; featured?: boolean; description?: string; image?: string }

export class DirectoryError extends Error {
  readonly code: 'configuration' | 'authentication' | 'source'
  constructor(code: 'configuration' | 'authentication' | 'source') {
    super(code)
    this.code = code
  }
}

export type BrandPage = { brands: PublicBrand[]; totalElements: number; totalPages: number; page: number; size: number }
/** Public user-service brand IDs are not seller IDs. Only display fields cross this boundary. */
export function projectPublicBrandPage(input: unknown, expectedPage: number): BrandPage {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new DirectoryError('source')
  const row = input as Record<string, unknown>
  const integer = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
  if (!Array.isArray(row.brands) || !integer(row.totalElements) || !integer(row.totalPages) || row.page !== expectedPage || row.size !== 60
    || Number(row.totalPages) > 1000 || row.brands.length > 60 || row.totalPages !== Math.ceil(Number(row.totalElements) / 60)) throw new DirectoryError('source')
  const seen = new Set<number>()
  const brands = row.brands.map(value => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new DirectoryError('source')
    const brand = value as Record<string, unknown>
    if (typeof brand.id !== 'number' || !Number.isSafeInteger(brand.id) || brand.id < 1 || typeof brand.name !== 'string' || !brand.name.trim() || seen.has(brand.id)) throw new DirectoryError('source')
    seen.add(brand.id)
    const metadata = brand.metadata && typeof brand.metadata === 'object' && !Array.isArray(brand.metadata) ? brand.metadata as Record<string, unknown> : {}
    const featured = typeof brand.featured === 'boolean' ? brand.featured : typeof metadata.featured === 'boolean' ? metadata.featured : undefined
    const description = typeof brand.description === 'string' ? brand.description : undefined
    let image: string | undefined
    for (const value of [brand.coverImageUrl, brand.bannerImageUrl, brand.logoUrl]) {
      if (typeof value !== 'string') continue
      try {
        const url = new URL(value)
        if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) { image = url.href; break }
      } catch { /* Invalid media does not become a fabricated brand picture. */ }
    }
    return { id: brand.id, name: brand.name.trim(), ...(featured === undefined ? {} : { featured }), ...(description === undefined ? {} : { description }), ...(image ? { image } : {}) }
  })
  return { brands, totalElements: Number(row.totalElements), totalPages: Number(row.totalPages), page: expectedPage, size: 60 }
}

/** Construct a new object with an explicit allowlist; never spread seller data. */
export function projectBrands(input: unknown): PublicBrand[] {
  if (!Array.isArray(input)) throw new DirectoryError('source')
  const ids = new Set<number>()
  const brands: PublicBrand[] = []
  for (const seller of input) {
    if (!seller || typeof seller !== 'object' || Array.isArray(seller)) continue
    const row = seller as Record<string, unknown>
    const id = row.id
    const name = row.brandName
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 ||
        typeof name !== 'string' || !name.trim() || ids.has(id)) continue
    ids.add(id)
    brands.push({ id, name: name.trim() })
  }
  return brands.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id)
}
