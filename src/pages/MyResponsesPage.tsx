import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Alert,
  Button,
  EmptyState,
  LinkButton,
  PageHeader,
  ResponseStatusBadge,
  Spinner,
  TypeBadge,
} from '@/components/ui'
import { fetchMyResponses, withdrawResponse } from '@/lib/api'
import { errorMessage, formatDateTime, responseTypeLabel } from '@/lib/format'

export function MyResponsesPage() {
  const queryClient = useQueryClient()
  const { data, isPending, isError, error } = useQuery({
    queryKey: ['my-responses'],
    queryFn: fetchMyResponses,
  })

  const withdrawMutation = useMutation({
    mutationFn: (responseId: string) => withdrawResponse(responseId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['my-responses'] })
    },
  })

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Berkas responder"
        title="Response saya"
        description="Klaim dan kecocokan yang Anda kirim. Catatan pengambilan hanya muncul setelah diterima."
        action={<LinkButton to="/browse" variant="secondary">Cari post</LinkButton>}
      />

      {withdrawMutation.isError && <Alert tone="error">{errorMessage(withdrawMutation.error)}</Alert>}

      {isPending ? (
        <div className="flex items-center gap-3 py-16">
          <Spinner className="h-5 w-5" />
          <span className="label-mono">Memuat response</span>
        </div>
      ) : isError ? (
        <Alert tone="error">{errorMessage(error)}</Alert>
      ) : data && data.length > 0 ? (
        <ul className="border-t-2 border-ink">
          {data.map((row) => (
            <li key={row.response_id} className="border-b border-ink/15 py-5">
              <div className="flex flex-wrap items-center gap-2">
                <ResponseStatusBadge status={row.status} />
                <TypeBadge type={row.post_type} />
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
                  {responseTypeLabel[row.response_type]}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/45">
                  {formatDateTime(row.created_at)}
                </span>
              </div>

              <Link
                to={`/posts/${row.post_id}`}
                className="mt-2 block text-lg font-bold leading-snug text-ink hover:underline hover:decoration-2 hover:underline-offset-4"
              >
                {row.post_title}
              </Link>

              {row.handover_note ? (
                <div className="mt-3 border-l-4 border-success bg-paper-deep px-3 py-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-success">
                    Catatan pengambilan
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">
                    {row.handover_note}
                  </p>
                </div>
              ) : row.status === 'ACCEPTED' ? (
                <p className="mt-3 text-sm leading-relaxed text-ink/70">
                  Klaim diterima. Tunggu catatan pengambilan dari pemilik catatan.
                </p>
              ) : null}

              {row.status === 'PENDING' && (
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={
                      withdrawMutation.isPending && withdrawMutation.variables === row.response_id
                    }
                    onClick={() => withdrawMutation.mutate(row.response_id)}
                  >
                    Batalkan response
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Belum ada response"
          description="Temukan catatan yang cocok, lalu kirim klaim dengan bukti."
          action={<LinkButton to="/browse">Buka daftar barang</LinkButton>}
        />
      )}
    </div>
  )
}