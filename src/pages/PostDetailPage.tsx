import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Field,
  LinkButton,
  Select,
  Spinner,
  StatusBadge,
  Textarea,
  TypeBadge,
} from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import {
  closePost,
  createCaseResponse,
  fetchPostResponses,
  fetchPublicPost,
  fetchOwnedPost,
  reportPost,
  resolvePost,
} from '@/lib/api'
import {
  categoryLabel,
  errorMessage,
  formatDate,
  formatDateTime,
  reportReasonOptions,
} from '@/lib/format'
import { publicImageUrl, supabase } from '@/lib/supabase/client'
import { claimSchema, reportSchema, type ClaimValues, type ReportValues } from '@/lib/validation/schemas'
import type { PostStatus } from '@/lib/types'

export function PostDetailPage() {
  const { postId = '' } = useParams()
  const { user, profile, isModerator } = useAuth()
  const queryClient = useQueryClient()

  const publicQuery = useQuery({
    queryKey: ['post', postId],
    queryFn: () => fetchPublicPost(postId),
    enabled: Boolean(postId),
  })

  const ownedQuery = useQuery({
    queryKey: ['owned-post', postId],
    queryFn: () => fetchOwnedPost(postId),
    enabled: Boolean(postId) && publicQuery.isSuccess && publicQuery.data === null,
  })

  const post = publicQuery.data ?? ownedQuery.data ?? null
  const isOwner = Boolean(user && post && post.owner_id === user.id)

  const responsesQuery = useQuery({
    queryKey: ['post-responses', postId],
    queryFn: () => fetchPostResponses(postId),
    enabled: Boolean(postId) && isOwner,
  })

  useEffect(() => {
    if (!postId) return
    const channel = supabase
      .channel(`post-detail-${postId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'item_posts', filter: `id=eq.${postId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['post', postId] })
          void queryClient.invalidateQueries({ queryKey: ['owned-post', postId] })
          void queryClient.invalidateQueries({ queryKey: ['post-responses', postId] })
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [postId, queryClient])

  const [actionError, setActionError] = useState<string | null>(null)

  const closeMutation = useMutation({
    mutationFn: () => closePost(postId),
    onSuccess: async () => {
      setActionError(null)
      await queryClient.invalidateQueries({ queryKey: ['post', postId] })
      await queryClient.invalidateQueries({ queryKey: ['owned-post', postId] })
      await queryClient.invalidateQueries({ queryKey: ['owner-dashboard'] })
      await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
    },
    onError: (error) => setActionError(errorMessage(error)),
  })

  const resolveMutation = useMutation({
    mutationFn: () => resolvePost(postId),
    onSuccess: async () => {
      setActionError(null)
      await queryClient.invalidateQueries({ queryKey: ['post', postId] })
      await queryClient.invalidateQueries({ queryKey: ['owned-post', postId] })
      await queryClient.invalidateQueries({ queryKey: ['post-responses', postId] })
      await queryClient.invalidateQueries({ queryKey: ['owner-dashboard'] })
      await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
    },
    onError: (error) => setActionError(errorMessage(error)),
  })

  if (publicQuery.isError || ownedQuery.isError) {
    return (
      <EmptyState
        kicker="Gagal"
        title="Catatan tidak dapat dimuat"
        description={errorMessage(publicQuery.error ?? ownedQuery.error)}
        action={<LinkButton to="/browse" variant="secondary">Kembali ke daftar</LinkButton>}
      />
    )
  }

  if (publicQuery.isPending || (publicQuery.isSuccess && publicQuery.data === null && ownedQuery.isPending)) {
    return (
      <div className="flex items-center gap-3 py-20">
        <Spinner className="h-5 w-5" />
        <span className="label-mono">Memuat catatan</span>
      </div>
    )
  }

  if (!post) {
    return (
      <EmptyState
        kicker="Tidak ditemukan"
        title="Catatan tidak tersedia"
        description="Catatan mungkin sudah dihapus moderator atau tautannya salah."
        action={<LinkButton to="/browse" variant="secondary">Kembali ke daftar</LinkButton>}
      />
    )
  }

  const displayStatus: PostStatus = post.status
  const ownerName = post.owner_display_name ?? (isOwner ? profile?.display_name : null) ?? 'Pengguna'
  const image = publicImageUrl(post.image_path)
  const pendingCount = (responsesQuery.data ?? []).filter((row) => row.status === 'PENDING').length
  const accepted = (responsesQuery.data ?? []).find(
    (row) => row.status === 'ACCEPTED' || row.status === 'COMPLETED',
  )
  const canRespond = Boolean(user) && !isOwner && displayStatus === 'OPEN'
  const isClosedState =
    displayStatus === 'RESOLVED' || displayStatus === 'CLOSED' || displayStatus === 'REMOVED'

  return (
    <div>
      <Link
        to="/browse"
        className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/60 underline decoration-ink/30 underline-offset-4 hover:text-ink"
      >
        Kembali ke daftar
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <TypeBadge type={post.post_type} />
        <StatusBadge status={displayStatus} />
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/60">
          {categoryLabel[post.category]}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/40">
          ID {post.id.slice(0, 8)}
        </span>
      </div>

      <h1 className="mt-3 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
        {post.title}
      </h1>

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-b-2 border-ink pb-4 font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
        <span>Pelapor: {ownerName}</span>
        <span>Area: {post.general_area}</span>
        <span>Kejadian: {formatDate(post.event_date)}</span>
        <span>Dibuat: {formatDateTime(post.created_at)}</span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {image ? (
            <img
              src={image}
              alt={`Foto ${post.title}`}
              width={1200}
              height={800}
              className="max-h-96 w-full border border-ink/20 object-cover"
            />
          ) : (
            <div className="flex h-44 items-center justify-center border border-dashed border-ink/30 bg-paper-deep/40 font-mono text-[11px] uppercase tracking-[0.08em] text-ink/50">
              Tanpa foto
            </div>
          )}

          <section>
            <h2 className="label-mono">Deskripsi publik</h2>
            <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink">
              {post.public_description}
            </p>
          </section>

          {post.verification_question && (
            <section className="border-2 border-ink bg-paper-light">
              <div className="border-b-2 border-ink bg-accent px-4 py-2">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                  Pertanyaan verifikasi
                </h2>
              </div>
              <p className="px-4 py-3 text-[15px] leading-relaxed text-ink">
                {post.verification_question}
              </p>
              <p className="border-t border-dashed border-ink/25 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink/60">
                Jawaban hanya dikirim ke pemilik catatan
              </p>
            </section>
          )}

          {displayStatus === 'REMOVED' && (
            <Alert tone="error">Catatan ini dihapus moderator dan tidak tampil di daftar publik.</Alert>
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <div className="border-b border-ink/15 bg-paper-deep px-3 py-2">
              <h2 className="label-mono">Lembar data</h2>
            </div>
            <dl className="divide-y divide-dashed divide-ink/20">
              <div className="flex items-baseline justify-between gap-3 px-3 py-2.5">
                <dt className="label-mono">Status</dt>
                <dd><StatusBadge status={displayStatus} /></dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-3 py-2.5">
                <dt className="label-mono">Pelapor</dt>
                <dd className="text-right text-sm font-medium text-ink">{ownerName}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-3 py-2.5">
                <dt className="label-mono">Area</dt>
                <dd className="text-right text-sm text-ink">{post.general_area}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-3 py-2.5">
                <dt className="label-mono">Kejadian</dt>
                <dd className="font-mono text-[12px] text-ink">{formatDate(post.event_date)}</dd>
              </div>
              {post.resolved_at && (
                <div className="flex items-baseline justify-between gap-3 px-3 py-2.5">
                  <dt className="label-mono">Selesai</dt>
                  <dd className="font-mono text-[12px] text-ink">{formatDateTime(post.resolved_at)}</dd>
                </div>
              )}
            </dl>
          </Card>

          {actionError && <Alert tone="error">{actionError}</Alert>}

          {isOwner ? (
            <section className="border-2 border-ink bg-paper-light">
              <div className="border-b-2 border-ink bg-ink px-3 py-2">
                <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper">
                  Aksi pemilik
                </h2>
              </div>
              <div className="space-y-2 p-3">
                {(displayStatus === 'OPEN' || displayStatus === 'RESERVED') && (
                  <LinkButton to={`/posts/${post.id}/edit`} variant="secondary" size="sm" className="w-full">
                    Edit catatan
                  </LinkButton>
                )}
                <LinkButton
                  to={`/dashboard/posts/${post.id}/responses`}
                  variant="secondary"
                  size="sm"
                  className="w-full"
                >
                  Kelola response{pendingCount > 0 ? ` / ${pendingCount} menunggu` : ''}
                </LinkButton>
                {displayStatus === 'RESERVED' && accepted && (
                  <Button
                    size="sm"
                    loading={resolveMutation.isPending}
                    onClick={() => resolveMutation.mutate()}
                    className="w-full"
                  >
                    Tandai selesai
                  </Button>
                )}
                {displayStatus === 'OPEN' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={closeMutation.isPending}
                    onClick={() => closeMutation.mutate()}
                    className="w-full"
                  >
                    Tutup tanpa resolusi
                  </Button>
                )}
                {isClosedState && (
                  <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.06em] text-ink/60">
                    Status {displayStatus.toLowerCase()}, tidak menerima response baru
                  </p>
                )}
              </div>
            </section>
          ) : canRespond ? (
            <ClaimPanel postId={post.id} isFound={post.post_type === 'FOUND'} />
          ) : !user ? (
            <section className="border border-ink/25 bg-paper-light p-4">
              <h2 className="label-mono">Ingin merespons?</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                Masuk agar bukti Anda hanya terbaca pemilik catatan.
              </p>
              <LinkButton to="/login" state={{ from: `/posts/${post.id}` }} size="sm" variant="secondary" className="mt-3 w-full">
                Masuk untuk merespons
              </LinkButton>
            </section>
          ) : (
            <section className="border border-ink/25 bg-paper-light p-4">
              <p className="text-sm leading-relaxed text-ink/70">Catatan ini tidak menerima response baru.</p>
            </section>
          )}

          {user && !isOwner && displayStatus !== 'REMOVED' && <ReportPanel postId={post.id} />}

          {isModerator && (
            <section className="border border-ink/25 bg-paper-light p-4">
              <h2 className="label-mono">Moderator</h2>
              <Link
                to="/moderation"
                className="mt-2 inline-block font-mono text-[11px] uppercase tracking-[0.08em] text-ink underline decoration-2 underline-offset-4"
              >
                Buka antrean report
              </Link>
            </section>
          )}

          {accepted && isOwner && (
            <section className="border-l-4 border-success bg-paper-deep p-4">
              <h2 className="font-mono text-[10px] uppercase tracking-[0.12em] text-success">
                Catatan serah-terima
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/80">
                {accepted.handover_note ?? 'Belum diisi. Buka kelola response untuk menulis catatan.'}
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}

function ClaimPanel({ postId, isFound }: { postId: string; isFound: boolean }) {
  const queryClient = useQueryClient()
  const [success, setSuccess] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClaimValues>({ resolver: zodResolver(claimSchema) })

  const mutation = useMutation({
    mutationFn: (values: ClaimValues) => createCaseResponse(postId, values.evidence),
    onSuccess: async () => {
      reset()
      setSuccess(true)
      await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
      await queryClient.invalidateQueries({ queryKey: ['my-responses'] })
    },
  })

  return (
    <section className="border-2 border-ink bg-paper-light">
      <div className="border-b-2 border-ink bg-ink px-3 py-2">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper">
          {isFound ? 'Formulir klaim kepemilikan' : 'Formulir kecocokan'}
        </h2>
      </div>
      <div className="space-y-3 p-3">
        <p className="text-xs leading-relaxed text-ink/70">
          {isFound
            ? 'Jawab pertanyaan verifikasi dengan ciri yang tidak tampil publik.'
            : 'Jelaskan kecocokan barang dan di mana Anda menemukannya.'}
        </p>

        {success ? (
          <Alert tone="success">
            Response terkirim. Pantau status di{' '}
            <Link to="/dashboard/responses" className="font-semibold underline">
              Response Saya
            </Link>
            .
          </Alert>
        ) : (
          <form
            className="space-y-3"
            noValidate
            onSubmit={handleSubmit((values) => mutation.mutate(values))}
          >
            {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
            <Field label="Bukti atau jawaban" htmlFor="evidence" error={errors.evidence?.message}>
              <Textarea
                id="evidence"
                rows={4}
                maxLength={2000}
                placeholder="Stiker kucing oranye di bagian bawah, ada nama panggilan."
                {...register('evidence')}
              />
            </Field>
            <Button type="submit" size="sm" loading={mutation.isPending} className="w-full">
              Kirim response
            </Button>
          </form>
        )}
      </div>
    </section>
  )
}

function ReportPanel({ postId }: { postId: string }) {
  const [success, setSuccess] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReportValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: 'SPAM', note: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ReportValues) => reportPost(postId, values.reason, values.note),
    onSuccess: () => setSuccess(true),
  })

  return (
    <details className="border border-ink/25 bg-paper-light">
      <summary className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink">
        Laporkan catatan ini
      </summary>
      <div className="border-t border-dashed border-ink/25 p-3">
        {success ? (
          <Alert tone="success">Report terkirim ke moderator.</Alert>
        ) : (
          <form
            className="space-y-3"
            noValidate
            onSubmit={handleSubmit((values) => mutation.mutate(values))}
          >
            {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
            <Field label="Alasan" htmlFor="report-reason" error={errors.reason?.message}>
              <Select id="report-reason" {...register('reason')}>
                {reportReasonOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Catatan / opsional" htmlFor="report-note" error={errors.note?.message}>
              <Textarea id="report-note" rows={2} maxLength={500} {...register('note')} />
            </Field>
            <Button type="submit" size="sm" variant="danger" loading={mutation.isPending}>
              Kirim report
            </Button>
          </form>
        )}
      </div>
    </details>
  )
}