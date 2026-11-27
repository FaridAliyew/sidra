'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { legacyCatalogRows, listingCatalogRows, legacyProductId, type CatalogProduct } from './products-api-adapter'
import { SellerOnboardingFrame } from './SellerOnboardingFrame'
import styles from './LiveProducts.module.css'

type Sort = 'name' | 'price-low' | 'price-high' | 'id'
const price = (value?: number) => typeof value === 'number' ? new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value) : '—'

export function SellerProducts() {
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<CatalogProduct["id"] | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('id')
  const load = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        fetch('/api/seller/products', { cache: 'no-store' }).then(async response => {
          const body = await response.json()
          if (!response.ok) throw new Error(body.error || 'Legacy products could not be loaded.')
          return legacyCatalogRows(body.products)
        }),
        fetch('/api/seller/workspace/listings', { cache: 'no-store' }).then(async response => {
          const body = await response.json()
          if (!response.ok) throw new Error(body.error || 'Listing products could not be loaded.')
          return listingCatalogRows(body.data)
        }),
      ])
      setProducts(results.flatMap(result => result.status === 'fulfilled' ? result.value : []))
      setError(results.flatMap(result => result.status === 'rejected' ? [result.reason instanceof Error ? result.reason.message : 'A product source could not be loaded.'] : []).join(' '))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Products could not be loaded.') }
    finally { setLoading(false) }
  }, [])
  // One-shot authenticated fetch; every state update happens after `await`.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load() }, [load])
  const visible = useMemo(() => products.filter((item) => (item.name ?? '').toLowerCase().includes(query.toLowerCase())).sort((a, b) => {
    if (sort === 'name') return (a.name ?? '').localeCompare(b.name ?? '')
    if (sort === 'price-low') return (a.discountedPrice ?? a.originalPrice ?? 0) - (b.discountedPrice ?? b.originalPrice ?? 0)
    if (sort === 'price-high') return (b.discountedPrice ?? b.originalPrice ?? 0) - (a.discountedPrice ?? a.originalPrice ?? 0)
    return b.numericId - a.numericId
  }), [products, query, sort])
  async function remove(item: CatalogProduct) {
    const legacyId = legacyProductId(item)
    if (!legacyId) { setError("Deleting this product is not supported by the current service. Nothing was deleted."); return }
    if (!item.id || !window.confirm(`Delete ${item.name || `product ${item.id}`}? This cannot be undone.`)) return
    setBusy(item.id)
    setError('')
    try {
      const response = await fetch(`/api/seller/products/${legacyId}`, { method: 'DELETE' })
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || 'Delete failed.') }
      await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Delete failed.') }
    finally { setBusy(null) }
  }
  return <SellerOnboardingFrame current={0} completed={[]} businessName="" dashboard activeSection="Products">
    <main className={styles.page}>
      <div className={styles.heading}><div><h1>Products</h1><p>Products returned for your verified seller account. Search and sort apply to this loaded list.</p></div><Link className={styles.primary} href="/admin/products/new">Add product</Link></div>
      {error && <div role="alert" className={styles.error}>{error} <button onClick={() => { setLoading(true); void load() }}>Retry</button></div>}
      <div className={styles.controls}><label>Search products<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Product name" /></label><label>Sort<select value={sort} onChange={(event) => setSort(event.target.value as Sort)}><option value="id">Newest ID</option><option value="name">Name</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>
      {loading ? <p>Loading products…</p> : visible.length ? <div className={styles.tableWrap}><table><thead><tr><th>Image</th><th>Name</th><th>Product ID</th><th>Original price</th><th>Discounted price</th><th>Actions</th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td>{item.imageUrl ? <img className={styles.thumb} src={item.imageUrl} alt="" /> : <span>—</span>}</td><td>{item.name || 'Unnamed product'}</td><td>{item.source === 'listing' ? `Listing #${item.numericId}` : item.id}</td><td>{price(item.originalPrice)}</td><td>{price(item.discountedPrice)}</td><td><div className={styles.actions}><Link href={`/admin/products/${item.id}/edit`}>Edit</Link><button disabled={busy === item.id} onClick={() => void remove(item)}>Delete</button></div></td></tr>)}</tbody></table></div> : <p>{query ? 'No matching products.' : 'No products returned for this seller.'}</p>}
    </main>
  </SellerOnboardingFrame>
}
