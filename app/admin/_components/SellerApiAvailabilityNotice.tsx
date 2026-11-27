'use client'

import { usePathname } from 'next/navigation'
import styles from './SellerApiAvailabilityNotice.module.css'

/** These routes currently use local drafts or illustrative state; see docs/missing-api-functions.md. */
function isLocalPreview(pathname: string): boolean {
  if (pathname === '/admin/store-profile' || pathname === '/admin/products/new/basic') return true
  if (/^\/admin\/(orders|returns|finance|support|settings)(\/|$)/.test(pathname)) return true
  if (/^\/admin\/onboarding\/(business-information|identity-verification|payout-account|jewellery-documents|shipping-returns|store-setup|review-submit|application-status)(\/|$)/.test(pathname)) return true
  if (/^\/admin\/products\/(new\/(jewellery-details|media|compliance-safety|variants-inventory|pricing-discount|review-submit)|[^/]+\/(ip-complaint|compliance-hold))(\/|$)/.test(pathname)) return true
  return false
}

export function SellerApiAvailabilityNotice() {
  const pathname = usePathname()
  if (!isLocalPreview(pathname)) return null
  const statusOnly = pathname === '/admin/onboarding/application-status'
  const connected = statusOnly || ['/admin/onboarding/business-information', '/admin/onboarding/payout-account', '/admin/onboarding/store-setup', '/admin/onboarding/review-submit', '/admin/store-profile', '/admin/settings', '/admin/settings/agreement', '/admin/orders', '/admin/returns', '/admin/finance', '/admin/support'].includes(pathname)
    || /^\/admin\/(orders|returns)\/[^/]+(?:\/prepare-ship)?$/.test(pathname)
    || /^\/admin\/products\/new\/(basic|jewellery-details|media|compliance-safety|variants-inventory|pricing-discount|review-submit)$/.test(pathname)
    || /^\/admin\/products\/[^/]+\/(ip-complaint|compliance-hold)$/.test(pathname)
  const title = statusOnly ? 'API data' : connected ? 'API + drafts' : 'Local preview'
  const description = statusOnly ? 'Application status comes from the seller service. Missing records and service errors are shown without sample data.'
    : connected ? 'Supported data and saves use the seller service. Other fields and actions remain local drafts unless the service confirms them.'
      : 'This section is not connected to the backend. Changes here are not sent to the server.'
  return <aside role="note" className={styles.notice} aria-label="Backend availability">
    <strong>{title}</strong>
    <span>{description}</span>
  </aside>
}
