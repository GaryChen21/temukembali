import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  LinkButton,
  PageHeader,
  Spinner,
  StatusBadge,
  TypeBadge,
} from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { updateDisplayName } from '@/features/auth/auth-actions'
import { fetchOwnerDashboard } from '@/lib/api'
import { errorMessage, formatDate } from '@/lib/format'

export function DashboardPage() {
  const { profile } = useAuth()

  const {
    data: rows,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ['owner-dashboard'],
    queryFn: fetchOwnerDashboard,
  })

  const stats = {
    total: rows?.length ?? 0,
    open: rows?.filter((row) => row.status === 'OPEN').length ?? 0,
    pending: rows?.reduce((sum, row) => sum + Number(row.pending_responses), 0) ?? 0,
    resolved: rows?.filter((row) => row.status === 'RESOLVED').length ?? 0,
  }

  return (
    <div>
      <PageHeader
        kicker="Meja kerja / pemilik catatan"
        title="Dashboard"
        description="Catatan yang Anda buat, response yang menunggu, dan identitas tampilan Anda."
        action={<LinkButton to="/posts/new">Buat post baru</LinkButton>}
      />

      <dl className="grid grid-cols-2 divide-x divide-ink/15 border-y-2 border-ink sm:grid-cols-4">
        {[
          { label: 'Total catatan', value: stats.total },
          { label: 'Terbuka', value: stats.open },
          { label: 'Response menunggu', value: stats.pending },
          { label: 'Selesai', value: stats.resolved },
        ].map((item) => (
          <div key={item.label} className="px-4 py-4">
            <dt className="label-mono">{item.label}</dt>
            <dd className="mt-1 text-3xl font-extrabold leading-none tracking-tight text-ink">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_18rem]">
        <section aria-labelledby="post-saya">
          <div className="flex items-baseline justify-between">
            <h2 id="post-saya" className="text-xl font-extrabold tracking-tight text-ink">
              Post saya
            </h2>
            <span className="label-mono">Diurutkan dari yang terbaru</span>
          </div>

          {isPending ? (
            <div className="flex items-center gap-3 py-12">
              <Spinner className="h-5 w-5" />
              <span className="label-mono">Memuat catatan</span>
            </div>
          ) : isError ? (
            <div className="mt-4">
              <Alert tone="error">{errorMessage(error)}</Alert>
            </div>
          ) : rows && rows.length > 0 ? (
            <ul className="mt-2 border-t border-ink/20">
              {rows.map((row) => (
                <li key={row.post_id} className="border-b border-ink/15 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeBadge type={row.post_type} />
                    <StatusBadge status={row.status} />
                    {Number(row.pending_responses) > 0 && (
                      <Badge tone="amber">{row.pending_responses} response menunggu</Badge>
                    )}
                    {Number(row.accepted_responses) > 0 && <Badge tone="teal">Ada yang diterima</Badge>}
                    <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
                      Kejadian {formatDate(row.event_date)}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Link
                      to={`/posts/${row.post_id}`}
                      className="text-base font-bold text-ink hover:underline hover:decoration-2 hover:underline-offset-4"
                    >
                      {row.title}
                    </Link>
                    <div className="flex shrink-0 gap-2">
                      <LinkButton
                        to={`/dashboard/posts/${row.post_id}/responses`}
                        variant="secondary"
                        size="sm"
                      >
                        Kelola response
                      </LinkButton>
                      {(row.status === 'OPEN' || row.status === 'RESERVED') && (
                        <LinkButton to={`/posts/${row.post_id}/edit`} variant="ghost" size="sm">
                          Edit
                        </LinkButton>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="Belum ada catatan"
                description="Mulai dengan melaporkan barang yang hilang atau yang Anda temukan."
                action={<LinkButton to="/posts/new">Buat catatan pertama</LinkButton>}
              />
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <section className="border-2 border-ink bg-paper-light">
            <div className="border-b-2 border-ink bg-ink px-3 py-2">
              <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper">
                Kartu anggota
              </h2>
            </div>
            <div className="p-3">
              <ProfileForm
                key={profile?.display_name ?? 'belum-dimuat'}
                initialName={profile?.display_name ?? ''}
                role={profile?.role ?? 'MEMBER'}
              />
            </div>
          </section>

          <section className="border border-ink/25 bg-paper-deep p-4">
            <h2 className="label-mono">Response saya</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              Status klaim, bukti yang Anda kirim, dan catatan pengambilan jika klaim diterima.
            </p>
            <LinkButton to="/dashboard/responses" variant="secondary" size="sm" className="mt-3 w-full">
              Buka response saya
            </LinkButton>
          </section>
        </aside>
      </div>
    </div>
  )
}

function ProfileForm({ initialName, role }: { initialName: string; role: string }) {
  const { refreshProfile } = useAuth()
  const [displayName, setDisplayName] = useState(initialName)
  const [notice, setNotice] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (name: string) => updateDisplayName(name),
    onSuccess: async () => {
      await refreshProfile()
      setNotice('Nama tampilan diperbarui.')
    },
  })

  return (
    <>
      {notice && <Alert tone="success">{notice}</Alert>}
      {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (displayName.trim().length < 2) return
          setNotice(null)
          mutation.mutate(displayName.trim())
        }}
      >
        <Field label="Nama tampilan" htmlFor="displayName">
          <Input
            id="displayName"
            value={displayName}
            maxLength={60}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </Field>
        <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.06em] text-ink/60">
          Role: {role}. Tidak dapat diubah sendiri.
        </p>
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          loading={mutation.isPending}
          disabled={displayName.trim().length < 2}
          className="w-full"
        >
          Simpan nama
        </Button>
      </form>
    </>
  )
}