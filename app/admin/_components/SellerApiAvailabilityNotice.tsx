'use client'

import { usePathname } from 'next/navigation'
import styles from './SellerApiAvailabilityNotice.module.css'

/** These routes currently use local drafts or illustrative state; see docs/missing-api-functions.md. */
function isLocalPreview(pathname: string): boolean {
  if (pathname === '/admin/store-profile' || pathname === '/admin/products/new/basic') return true
  if (/^\/admin\/(inventory|orders|returns|finance|support|settings)(\/|$)/.test(pathname)) return true
  if (/^\/admin\/onboarding\/(business-information|identity-verification|payout-account|jewellery-documents|shipping-returns|store-setup|review-submit|application-status)(\/|$)/.test(pathname)) return true
  if (/^\/admin\/products\/(new\/(jewellery-details|media|compliance-safety|variants-inventory|pricing-discount|review-submit)|[^/]+\/(ip-complaint|compliance-hold))(\/|$)/.test(pathname)) return true
  return false
}

export function SellerApiAvailabilityNotice() {
  const pathname = usePathname()
  if (!isLocalPreview(pathname)) return null
  return <aside role="note" className={styles.notice} aria-label="Backend availability">
    <strong>Local preview</strong>
    <span>This section is not connected to the backend. Changes here are not sent to the server.</span>
  </aside>
}
