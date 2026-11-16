import { getPublicBrands } from '@/lib/brands/directory'
import { DirectoryError } from '@/lib/brands/projection'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const brands = await getPublicBrands()
    return Response.json({ brands }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const code = error instanceof DirectoryError ? error.code : 'source'
    const status = code === 'configuration' ? 503 : 502
    return Response.json({ error: code }, { status, headers: { 'Cache-Control': 'no-store' } })
  }
}
