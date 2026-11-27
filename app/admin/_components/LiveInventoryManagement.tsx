'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useCallback, useEffect, useState } from 'react'
import { SearchIcon } from '@/components/Icons'
import { inventoryTotal, type InventoryRow } from '@/lib/seller-inventory/model'
import { SellerOnboardingFrame } from './SellerOnboardingFrame'
import styles from './InventoryManagement.module.css'
import common from './IdentityVerification.module.css'

const display = (value: number | null) => value === null ? '—' : value.toLocaleString('en-GB')
const status = (row: InventoryRow) => {
  const available = row.available ?? row.onHand
  return available === null ? 'Not provided' : available === 0 ? 'Out of Stock' : row.available === null ? 'Stock recorded' : 'In Stock'
}
const csvCell = (value: unknown) => '"' + String(value ?? '').replace(/^[\s=+@-]/, "'$&").replaceAll('"', '""') + '"'

export function LiveInventoryManagement() {
  const [rows, setRows] = useState<InventoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)
  const [checkedAt, setCheckedAt] = useState('')
  const [source, setSource] = useState<InventoryRow['source']>('legacy')
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    try {
      const response = await fetch('/api/seller/inventory', { cache: 'no-store', signal })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Inventory could not be loaded.')
      if (!Array.isArray(data.rows)) throw new Error('Inventory response is invalid.')
      setRows(data.rows)
      setSource(current => data.rows.some((row: InventoryRow) => row.source === current) ? current : data.rows.some((row: InventoryRow) => row.source === 'legacy') ? 'legacy' : 'catalog')
      setCheckedAt(data.checkedAt)
      setError('')
    } catch (cause) {
      if (signal?.aborted) return
      setRows([])
      setCheckedAt('')
      setError(cause instanceof Error ? cause.message : 'Inventory could not be loaded.')
    } finally { if (!signal?.aborted) setLoading(false) }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Initial authenticated server read, with cancellation on unmount.
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  // The contracts do not establish shared IDs between product and SKU catalogs.
  // Keep their inventories separate instead of merging/double-counting stock.
  const activeRows = rows.filter(row => row.source === source)
  const categories = [...new Set(activeRows.map(row => row.category).filter((value): value is string => value !== null))].sort()
  const filtered = activeRows.filter(row => `${row.name} ${row.sku ?? ''} ${row.variant ?? ''}`.toLowerCase().includes(query.toLowerCase().trim()) && (category === 'all' || row.category === category) && (filter === 'all' || filter === 'out' && (row.available ?? row.onHand) === 0 || filter === 'available' && row.available !== null && row.available > 0 || filter === 'reserved' && row.reserved !== null && row.reserved > 0))
  const pageCount = Math.max(1, Math.ceil(filtered.length / 6))
  const current = Math.min(page, pageCount)
  const visible = filtered.slice((current - 1) * 6, current * 6)
  const stats = [['Total On Hand', inventoryTotal(activeRows, 'onHand')], ['Available', inventoryTotal(activeRows, 'available')], ['Reserved / Committed', inventoryTotal(activeRows, 'reserved')], ['Out of Stock', activeRows.filter(row => (row.available ?? row.onHand) === 0).length]] as const
  function exportRows() {
    const data = [['Product', 'SKU', 'Variant', 'Category', 'On Hand', 'Reserved', 'Available'], ...filtered.map(row => [row.name, row.sku, row.variant, row.category, row.onHand, row.reserved, row.available])]
    const url = URL.createObjectURL(new Blob(['\uFEFF' + data.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'sidra-inventory.csv'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const heading = <div className={styles.liveHeading}><h1>Inventory Management</h1><p>Manage and review your product stock.</p></div>
  function product(row: InventoryRow) {
    const content = <>{row.image ? <Image src={row.image} alt="" width={48} height={48} unoptimized /> : <span className={styles.noImage}>—</span>}<span><strong>{row.name}</strong><small>{row.category ?? '—'}</small></span></>
    return row.source === 'legacy' ? <Link className={styles.productCell} href={`/admin/products/${row.productId}/edit`}>{content}</Link> : <div className={styles.productCell}>{content}</div>
  }
  return <SellerOnboardingFrame current={0} completed={[]} businessName="" dashboard activeSection="Inventory" headerContent={heading}>
    <main className={`${styles.page} ${styles.livePage}`}>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.stats}>{stats.map(([title, value]) => <button type="button" key={title} onClick={() => { setFilter(title === 'Out of Stock' ? 'out' : title === 'Available' ? 'available' : title === 'Reserved / Committed' ? 'reserved' : 'all'); setPage(1) }}><span><span>{title}</span><strong>{loading || error ? '—' : display(value)}</strong></span></button>)}</div>
      <p className={styles.sourceNote}>Stock is loaded from your seller account. “—” means the information is not provided.{checkedAt && !loading && ` Updated ${new Date(checkedAt).toLocaleTimeString('en-GB')}.`}</p>
      <p className={styles.sourceNote}>Stock adjustments, warehouse locations, incoming stock and adjustment history are not available yet.</p>
      {rows.some(row => row.source === 'legacy') && rows.some(row => row.source === 'catalog') && <label className={styles.sourceNote}>Inventory view <select aria-label="Inventory view" value={source} onChange={event => { setSource(event.target.value as InventoryRow['source']); setCategory('all'); setFilter('all'); setPage(1) }}><option value="legacy">Product stock</option><option value="catalog">SKU stock</option></select></label>}
      <section className={styles.stockPanel} aria-label="Seller inventory" aria-busy={loading}>
        <div className={styles.toolbar}><label className={styles.search}><SearchIcon /><input aria-label="Search inventory" placeholder="Search by product name, SKU or variant..." value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} /></label><div className={styles.filters} data-open="true"><select aria-label="Filter by stock status" value={filter} onChange={event => { setFilter(event.target.value); setPage(1) }}><option value="all">All Status</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="out">Out of Stock</option></select><select aria-label="Filter by category" value={category} onChange={event => { setCategory(event.target.value); setPage(1) }}><option value="all">All Categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select></div><div className={styles.tools}><button className={common.outlineButton} disabled={loading} onClick={() => void load()}>Refresh</button><button className={common.continueButton} disabled title="Stock adjustments are not available yet">＋ Adjust Stock</button><button className={common.outlineButton} disabled={loading || !!error || !filtered.length} onClick={exportRows}>Export</button></div></div>
        {loading ? <p className={styles.sourceNote} role="status">Loading inventory…</p> : error ? <div className={styles.empty}><p>Inventory is unavailable.</p><button onClick={() => void load()}>Retry</button></div> : <>
          <div className={styles.tableScroll}><table className={styles.stockTable}><thead><tr>{['Product', 'SKU', 'Variant', 'Location', 'On Hand', 'Reserved', 'Available', 'Incoming', 'Status', 'Actions'].map(title => <th key={title}>{title}</th>)}</tr></thead><tbody>{visible.map(row => <tr key={row.key}><td>{product(row)}</td><td>{row.sku ?? '—'}</td><td>{row.variant ?? '—'}</td><td>—</td><td>{display(row.onHand)}</td><td>{display(row.reserved)}</td><td>{display(row.available)}</td><td>—</td><td><span className={styles.statusBadge} data-status={status(row)}>{status(row)}</span></td><td><button className={common.outlineButton} disabled title="Stock adjustments are not available yet">Adjust</button></td></tr>)}</tbody></table></div>
          <div className={styles.stockCards}>{visible.map(row => <article key={row.key} className={styles.stockCard}>{product(row)}<p>{row.sku ?? '—'} · {row.variant ?? '—'}</p><dl>{[['On Hand', row.onHand], ['Reserved', row.reserved], ['Available', row.available]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{display(value as number | null)}</dd></div>)}</dl><span className={styles.statusBadge} data-status={status(row)}>{status(row)}</span><button disabled>Adjust Stock</button></article>)}</div>
          {!filtered.length && <div className={styles.empty}><h2>{rows.length ? 'No matching stock rows' : 'No inventory returned for your seller account'}</h2></div>}
          <footer className={styles.pagination}><p>{filtered.length ? `Showing ${(current - 1) * 6 + 1}–${Math.min(current * 6, filtered.length)} of ${filtered.length} stock rows` : '0 stock rows'}</p><nav aria-label="Inventory pagination"><button aria-label="Previous stock page" disabled={current <= 1} onClick={() => setPage(current - 1)}>‹</button><span>{current} / {pageCount}</span><button aria-label="Next stock page" disabled={current >= pageCount} onClick={() => setPage(current + 1)}>›</button></nav></footer>
        </>}
      </section>
    </main>
  </SellerOnboardingFrame>
}
