import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  LinkButton,
  PageHeader,
  ResponseStatusBadge,
  Spinner,
  StatusBadge,
  Textarea,
  TypeBadge,
} from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import {
  acceptResponse,
  fetchOwnedPost,
  fetchPostResponses,
  rejectResponse,
  resolvePost,
  saveHandoverNote,
} from '@/lib/api'
import { errorMessage, formatDateTime, responseTypeLabel } from '@/lib/format'
import type { CaseResponse } from '@/lib/types'
import { handoverSchema } from '@/lib/validation/schemas'

export function OwnerResponsesPage() {
  const { postId = '' } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [actionError, setActionError] = useState<string | null>(null)

  const postQuery = useQuery({
    queryKey: ['owned-post', postId],
    queryFn: () => fetchOwnedPost(postId),
    enabled: Boolean(postId),
  })

  const responsesQuery = useQuery({
    queryKey: ['post-responses', postId],
    queryFn: () => fetchPostResponses(postId),
    enabled: Boolean(postId) && postQuery.data?.owner_id === user?.id,
  })

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['post-responses', postId] })
    await queryClient.invalidateQueries({ queryKey: ['owned-post', postId] })
    await queryClient.invalidateQueries({ queryKey: ['post', postId] })
    await queryClient.invalidateQueries({ queryKey: ['owner-dashboard'] })
    await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
  }

  const acceptMutation = useMutation({
    mutationFn: (responseId: string) => acceptResponse(responseId),
    onSuccess: async () => {
      setActionError(null)
      await invalidateAll()
    },
    onError: (error) => setActionError(errorMessage(error)),
  })

  const rejectMutation = useMutation({
    mutationFn: (responseId: string) => rejectResponse(responseId),
    onSuccess: async () => {
      setActionError(null)
      await invalidateAll()
    },
    onError: (error) => setActionError(errorMessage(error)),
  })

  const resolveMutation = useMutation({
    mutationFn: () => resolvePost(postId),
    onSuccess: async () => {
      setActionError(null)
      await invalidateAll()
    },
    onError: (error) => setActionError(errorMessage(error)),
  })

  if (postQuery.isPending) {
    return (
      <div className="flex items-center gap-3 py-20">
        <Spinner className="h-5 w-5" />
        <span className="label-mono">Memuat catatan</span>
      </div>
    )
  }

  const post = postQuery.data
  if (!post) {
    return (
      <EmptyState
        title="Post tidak ditemukan"
        description="Post mungkin sudah dihapus moderator."
        action={<LinkButton to="/dashboard">Ke dashboard</LinkButton>}
      />
    )
  }

  if (post.owner_id !== user?.id) {
    return (
      <EmptyState
        kicker="Akses ditolak"
        title="Bukti bukan untuk Anda"
        description="Response hanya dapat dibaca oleh pemilik catatan dan moderator."
        action={<LinkButton to="/dashboard">Ke dashboard</LinkButton>}
      />
    )
  }

  const responses = responsesQuery.data ?? []
  const accepted = responses.find((row) => row.status === 'ACCEPTED' || row.status === 'COMPLETED')

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Berkas pemilik / bukti privat"
        title="Kelola response"
        description="Bandingkan bukti, terima satu response, lalu tulis catatan pengambilan."
        action={<LinkButton to={`/posts/${post.id}`} variant="secondary">Lihat catatan</LinkButton>}
      />

      <div className="flex flex-wrap items-center gap-2 border-y-2 border-ink py-3">
        <TypeBadge type={post.post_type} />
        <StatusBadge status={post.status} />
        <Link
          to={`/posts/${post.id}`}
          className="text-sm font-bold text-ink hover:underline hover:decoration-2 hover:underline-offset-4"
        >
          {post.title}
        </Link>
      </div>

      {actionError && (
        <div className="mt-4">
          <Alert tone="error">{actionError}</Alert>
        </div>
      )}

      {post.status === 'RESERVED' && accepted && (
        <section className="mt-4 border-l-4 border-accent bg-paper-deep px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
                Direservasi untuk {accepted.responder_display_name ?? 'responder'}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink/70">
                Tandai selesai setelah barang benar-benar diserahkan.
              </p>
            </div>
            <Button size="sm" loading={resolveMutation.isPending} onClick={() => resolveMutation.mutate()}>
              Tandai selesai
            </Button>
          </div>
        </section>
      )}

      {responsesQuery.isPending ? (
        <div className="flex items-center gap-3 py-12">
          <Spinner className="h-5 w-5" />
          <span className="label-mono">Memuat response</span>
        </div>
      ) : responsesQuery.isError ? (
        <div className="mt-4">
          <Alert tone="error">{errorMessage(responsesQuery.error)}</Alert>
        </div>
      ) : responses.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Belum ada response"
            description="Bukti dari pengguna lain muncul di sini dan tidak pernah tampil di halaman publik."
          />
        </div>
      ) : (
        <ul className="mt-4 border-t-2 border-ink">
          {responses.map((response) => (
            <li key={response.id} className="border-b border-ink/15 py-5">
              <ResponseSheet
                response={response}
                postStatus={post.status}
                accepting={acceptMutation.isPending && acceptMutation.variables === response.id}
                rejecting={rejectMutation.isPending && rejectMutation.variables === response.id}
                onAccept={() => acceptMutation.mutate(response.id)}
                onReject={() => rejectMutation.mutate(response.id)}
                onSaved={invalidateAll}
                onError={setActionError}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ResponseSheet({
  response,
  postStatus,
  accepting,
  rejecting,
  onAccept,
  onReject,
  onSaved,
  onError,
}: {
  response: CaseResponse
  postStatus: string
  accepting: boolean
  rejecting: boolean
  onAccept: () => void
  onReject: () => void
  onSaved: () => Promise<void>
  onError: (message: string) => void
}) {
  const [note, setNote] = useState(response.handover_note ?? '')
  const [localError, setLocalError] = useState<string | null>(null)

  const handoverMutation = useMutation({
    mutationFn: (value: string) => saveHandoverNote(response.id, value),
    onSuccess: async () => {
      setLocalError(null)
      await onSaved()
    },
    onError: (error) => onError(errorMessage(error)),
  })

  const canReview = response.status === 'PENDING' && postStatus === 'OPEN'

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="slate">{response.responder_display_name ?? 'Responder'}</Badge>
        <ResponseStatusBadge status={response.status} />
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
          {responseTypeLabel[response.response_type]} / {formatDateTime(response.created_at)}
        </span>
      </div>

      <div className="mt-3 border border-dashed border-ink/30 bg-paper-deep/50 px-3 py-2.5">
        <p className="label-mono">Bukti privat</p>
        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">{response.evidence_text}</p>
      </div>

      {canReview && (
        <div className="mt-3 flex gap-2">
          <Button size="sm" loading={accepting} onClick={onAccept}>
            Terima response
          </Button>
          <Button size="sm" variant="secondary" loading={rejecting} onClick={onReject}>
            Tolak
          </Button>
        </div>
      )}

      {(response.status === 'ACCEPTED' || response.status === 'COMPLETED') && (
        <div className="mt-3 border-l-4 border-success bg-paper-deep px-3 py-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-success">Catatan pengambilan</p>
          {response.status === 'ACCEPTED' ? (
            <>
              {localError && (
                <div className="mt-2">
                  <Alert tone="error">{localError}</Alert>
                </div>
              )}
              <Textarea
                rows={3}
                maxLength={1000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Ambil di Pos Keamanan Gedung B, pukul 15.00-17.00."
                className="mt-2"
                aria-label="Catatan pengambilan"
              />
              <Button
                size="sm"
                variant="secondary"
                loading={handoverMutation.isPending}
                className="mt-2"
                onClick={() => {
                  const parsed = handoverSchema.safeParse({ handoverNote: note })
                  if (!parsed.success) {
                    setLocalError(parsed.error.issues[0]?.message ?? 'Catatan pengambilan tidak valid')
                    return
                  }
                  setLocalError(null)
                  handoverMutation.mutate(parsed.data.handoverNote)
                }}
              >
                {response.handover_note ? 'Perbarui catatan' : 'Simpan catatan'}
              </Button>
            </>
          ) : (
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">
              {response.handover_note ?? 'Serah-terima selesai tanpa catatan.'}
            </p>
          )}
        </div>
      )}
    </div>
  )
}