import 'server-only'
import { apiRequest } from '@/lib/api/http'
import { DirectoryError, projectPublicBrandPage, type PublicBrand } from './projection'

/** Public brands use their own IDs; never authenticate as a seller to build this directory. */
export async function getPublicBrands(): Promise<PublicBrand[]> {
  try {
    const read = async (page: number) => projectPublicBrandPage(await apiRequest<unknown>({
      service: 'user', method: 'GET', path: '/api/v1/brands', query: { page, size: 60 },
    }), page)
    const first = await read(0)
    const brands = [...first.brands]
    const ids = new Set(brands.map(brand => brand.id))
    for (let page = 1; page < first.totalPages; page++) {
      const next = await read(page)
      if (next.totalElements !== first.totalElements || next.totalPages !== first.totalPages) throw new DirectoryError('source')
      for (const brand of next.brands) {
        if (ids.has(brand.id)) throw new DirectoryError('source')
        ids.add(brand.id); brands.push(brand)
      }
    }
    if (brands.length !== first.totalElements) throw new DirectoryError('source')
    return brands.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id)
  } catch { throw new DirectoryError('source') }
}
