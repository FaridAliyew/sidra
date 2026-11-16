'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import hero from '@/app/images/brands/hero.png'
import { ArrowRightIcon } from '@/components/Icons'
import { SellerOnboardingFrame } from './SellerOnboardingFrame'
import { useSellerProfile } from './SellerSessionBoundary'
import type { Dashboard, Widget } from '@/lib/seller-dashboard/projection'
import styles from './LiveSellerDashboard.module.css'

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; dashboard: Dashboard }

function WidgetMessage({ status }: { status: 'error' | 'unavailable' }) {
  return <span className={styles.widgetMessage}>{status === 'error' ? 'Could not load this value.' : 'Unavailable from the current API.'}</span>
}

function Metric({ title, widget, integer = false }: { title: string; widget: Widget<number>; integer?: boolean }) {
  return <article className={styles.metric}><h3>{title}</h3>{widget.status === 'ready'
    ? <strong>{widget.value.toLocaleString(undefined, { maximumFractionDigits: integer ? 0 : 2 })}</strong>
    : <WidgetMessage status={widget.status} />}</article>
}

export function LiveSellerDashboard() {
  const router = useRouter()
  const profile = useSellerProfile()
  const displayName = profile?.brandName || profile?.fullName || 'Seller'
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/seller/dashboard', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) { router.replace('/admin'); return }
        if (!response.ok) {
          setState({ status: 'error', message: response.status === 503
            ? 'Dashboard service is temporarily unavailable.'
            : 'Dashboard could not be loaded. Please try again.' })
          return
        }
        const payload: unknown = await response.json()
        if (!payload || typeof payload !== 'object' || !('dashboard' in payload)) throw new Error('Invalid dashboard response')
        setState({ status: 'ready', dashboard: (payload as { dashboard: Dashboard }).dashboard })
      })
      .catch(() => { if (!controller.signal.aborted) setState({ status: 'error', message: 'Dashboard could not be loaded. Please try again.' }) })
    return () => controller.abort()
  }, [attempt, router])

  const header = <section className={styles.hero} aria-labelledby="dashboard-heading">
    <Image src={hero} alt="" fill preload sizes="(min-width: 1024px) 1100px, 100vw" className={styles.heroImage} />
    <div className={styles.heroCopy}><span>SELLER CENTER</span><h1 id="dashboard-heading">Welcome, {displayName}</h1><p>Your store data from the seller service.</p></div>
    <Link href="/admin/products/new" className={styles.addProduct}>Add Product <ArrowRightIcon /></Link>
  </section>

  return <SellerOnboardingFrame current={0} completed={[]} businessName={displayName} dashboard activeSection="Overview" headerContent={header}>
    <div className={styles.dashboard}>
      {state.status === 'loading' && <div role="status" className={styles.status}>Loading dashboard…</div>}
      {state.status === 'error' && <div role="alert" className={styles.status}><p>{state.message}</p><button type="button" onClick={() => { setState({ status: 'loading' }); setAttempt((value) => value + 1) }}>Retry</button></div>}
      {state.status === 'ready' && <>
        <section aria-labelledby="performance-heading" className={styles.section}>
          <h2 id="performance-heading">Performance</h2>
          <div className={styles.metrics}>
            <Metric title="Total sales" widget={state.dashboard.totalSales} integer />
            <Metric title="Total revenue (currency unspecified)" widget={state.dashboard.totalRevenue} />
            <Metric title="Canceled sales" widget={state.dashboard.canceledSales} integer />
          </div>
          <div className={styles.chart}><h3>Monthly stats</h3><WidgetMessage status={state.dashboard.monthlyStats.status === 'error' ? 'error' : 'unavailable'} /><p>The API does not define chart fields, units or reporting period.</p></div>
        </section>
        <div className={styles.columns}>
          <section aria-labelledby="top-heading" className={styles.section}><div className={styles.sectionHeader}><h2 id="top-heading">Top selling products</h2><Link href="/admin/products">Products <ArrowRightIcon /></Link></div>
            {state.dashboard.topSelling.status !== 'ready' ? <WidgetMessage status={state.dashboard.topSelling.status} />
              : state.dashboard.topSelling.value.length === 0 ? <p className={styles.empty}>No products returned for your seller account.</p>
              : <ul className={styles.rows}>{state.dashboard.topSelling.value.map((product) => <li key={product.id}><span>{product.name}</span><small>{product.salesCount === null ? 'Sales count unavailable' : `${product.salesCount} sales`}</small></li>)}</ul>}
          </section>
          <section aria-labelledby="orders-heading" className={styles.section}><div className={styles.sectionHeader}><h2 id="orders-heading">Recent order items</h2></div>
            {state.dashboard.recentOrders.status !== 'ready' ? <WidgetMessage status={state.dashboard.recentOrders.status} />
              : state.dashboard.recentOrders.value.length === 0 ? <p className={styles.empty}>No order items returned for your seller account.</p>
              : <ul className={styles.rows}>{state.dashboard.recentOrders.value.map((item) => <li key={item.id}><span>Order {item.orderId ?? 'ID unavailable'} · Product {item.productId ?? 'ID unavailable'}</span><small>{item.orderStatus ?? 'Status unavailable'}{item.quantity === null ? '' : ` · Qty ${item.quantity}`}{item.orderDate ? ` · ${item.orderDate}` : ''}</small></li>)}</ul>}
          </section>
        </div>
      </>}
    </div>
  </SellerOnboardingFrame>
}
