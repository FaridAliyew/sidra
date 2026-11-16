/** The public response schema contains only these two fields. */
export type PublicBrand = { id: number; name: string }

export class DirectoryError extends Error {
  readonly code: 'configuration' | 'authentication' | 'source'
  constructor(code: 'configuration' | 'authentication' | 'source') {
    super(code)
    this.code = code
  }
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
