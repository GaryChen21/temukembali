import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'
import { Card, EmptyState, LinkButton, Spinner } from '@/components/ui'

export function FullPageSpinner() {
  return (
    <div className="flex items-center justify-center gap-3 py-24">
      <Spinner className="h-6 w-6" />
      <span className="label-mono">Memuat sesi</span>
    </div>
  )
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageSpinner />
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }
  return <>{children}</>
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, profile, loading, isAdmin } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageSpinner />
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }
  if (!profile) return <FullPageSpinner />
  if (!isAdmin) {
    return (
      <Card className="mx-auto max-w-lg p-6">
        <EmptyState
          title="Akses ditolak"
          description="Halaman ini hanya untuk petugas Pos Lost & Found. Role tidak dapat dinaikkan sendiri dari aplikasi."
          action={<LinkButton to="/browse">Kembali ke Jelajahi</LinkButton>}
        />
      </Card>
    )
  }
  return <>{children}</>
}

export function RequireModerator({ children }: { children: ReactNode }) {
  const { session, profile, loading, isModerator } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageSpinner />
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }
  if (!profile) return <FullPageSpinner />
  if (!isModerator) {
    return (
      <Card className="mx-auto max-w-lg p-6">
        <EmptyState
          title="Akses ditolak"
          description="Halaman ini hanya untuk moderator. Role tidak dapat dinaikkan sendiri dari aplikasi."
          action={<LinkButton to="/browse">Kembali ke Jelajahi</LinkButton>}
        />
      </Card>
    )
  }
  return <>{children}</>
}