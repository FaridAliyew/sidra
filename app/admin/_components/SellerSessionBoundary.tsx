'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { isPublicSellerPath } from '@/lib/auth/seller-path'

type SellerPublicProfile = { id: number | null; fullName: string | null; brandName: string | null }
const SellerProfileContext = createContext<SellerPublicProfile | null>(null)
export function useSellerProfile() { return useContext(SellerProfileContext) }

export function SellerSessionBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  // Remount on every route transition so a previously verified seller cannot flash on return.
  return <SellerSessionGate key={pathname} pathname={pathname}>{children}</SellerSessionGate>
}

function SellerSessionGate({ pathname, children }: { pathname: string; children: ReactNode }) {
  const router = useRouter()
  const [state, setState] = useState<{ path: string; status: 'ready' | 'error' | 'forbidden'; profile?: SellerPublicProfile } | null>(null)

  useEffect(() => {
    if (isPublicSellerPath(pathname)) return
    const controller = new AbortController()
    fetch('/api/seller/auth/session', { cache: 'no-store', signal: controller.signal }).then((response) => {
      if (response.status === 401) {
        router.replace(`/admin?returnTo=${encodeURIComponent(pathname)}`)
      } else if (response.ok) {
        response.json().then((data: { profile: SellerPublicProfile }) => {
          if (!controller.signal.aborted) setState({ path: pathname, status: 'ready', profile: data.profile })
        }).catch(() => { if (!controller.signal.aborted) setState({ path: pathname, status: 'error' }) })
      } else if (response.status === 403) {
        setState({ path: pathname, status: 'forbidden' })
      } else {
        setState({ path: pathname, status: 'error' })
      }
    }).catch(() => { if (!controller.signal.aborted) setState({ path: pathname, status: 'error' }) })
    return () => controller.abort()
  }, [pathname, router])

  if (isPublicSellerPath(pathname)) return children
  if (state?.path === pathname && state.status === 'ready') return <SellerProfileContext.Provider value={state.profile ?? null}>{children}</SellerProfileContext.Provider>
  if (state?.path === pathname && state.status === 'forbidden') return <p role="alert">This seller account cannot access the requested page.</p>
  if (state?.path === pathname && state.status === 'error') return <p role="alert">Seller session could not be checked. Please reload this page.</p>
  return <p role="status">Checking seller session...</p>
}
