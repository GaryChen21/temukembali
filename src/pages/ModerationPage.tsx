import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Spinner,
  StatusBadge,
} from '@/components/ui'
import { fetchModerationQueue, moderatePost } from '@/lib/api'
import { errorMessage, formatDateTime, reportReasonLabel } from '@/lib/format'
import type { ModerationReport } from '@/lib/types'

interface Group {
  postId: string
  postTitle: string
  postStatus: ModerationReport['post_status']
  reports: ModerationReport[]
}

function groupReports(rows: ModerationReport[]): Group[] {
  const map = new Map<string, Group>()
  for (const row of rows) {
    const existing = map.get(row.post_id)
    if (existing) existing.reports.push(row)
    else
      map.set(row.post_id, {
        postId: row.post_id,
        postTitle: row.post_title,
        postStatus: row.post_status,
        reports: [row],
      })
  }
  return Array.from(map.values())
}

export function ModerationPage() {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ['moderation-queue'],
    queryFn: fetchModerationQueue,
  })

  const groups = groupReports(data ?? [])

  return (
    <div>
      <PageHeader
        kicker="Meja moderator / antrean report"
        title="Moderasi"
        description="Setiap tindakan wajib punya alasan dan masuk audit event. Moderator tidak dapat menerima klaim."
      />

      {isPending ? (
        <div className="flex items-center gap-3 py-16">
          <Spinner className="h-5 w-5" />
          <span className="label-mono">Memuat antrean</span>
        </div>
      ) : isError ? (
        <Alert tone="error">{errorMessage(error)}</Alert>
      ) : groups.length === 0 ? (
        <EmptyState
          kicker="Antrean bersih"
          title="Tidak ada report terbuka"
          description="Report baru akan muncul di sini setelah pengguna melaporkan catatan."
        />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <ModerationGroupCard key={group.postId} group={group} />
          ))}
        </div>
      )}
    </div>
  )
}

function ModerationGroupCard({ group }: { group: Group }) {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (action: 'DISMISS_REPORTS' | 'REMOVE_POST') =>
      moderatePost(group.postId, action, reason),
    onSuccess: async () => {
      setActionError(null)
      setReason('')
      await queryClient.invalidateQueries({ queryKey: ['moderation-queue'] })
      await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
      await queryClient.invalidateQueries({ queryKey: ['post', group.postId] })
      await queryClient.invalidateQueries({ queryKey: ['owned-post', group.postId] })
    },
    onError: (error) => setActionError(errorMessage(error)),
  })

  const reasonOk = reason.trim().length >= 3

  return (
    <article className="border-2 border-ink bg-paper-light">
      <header className="flex flex-wrap items-center gap-2 border-b-2 border-ink bg-ink px-4 py-2.5">
        <span className="stamp border-paper/40 bg-transparent text-paper">
          {group.reports.length} report
        </span>
        <StatusBadge status={group.postStatus} />
        <Link
          to={`/posts/${group.postId}`}
          className="text-sm font-bold text-paper hover:underline hover:decoration-2 hover:underline-offset-4"
        >
          {group.postTitle}
        </Link>
      </header>

      <ul className="divide-y divide-ink/15">
        {group.reports.map((report) => (
          <li key={report.id} className="px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="stamp border-danger text-danger">{reportReasonLabel[report.reason]}</span>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
                {report.reporter_name}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/45">
                {formatDateTime(report.created_at)}
              </span>
            </div>
            {report.note && <p className="mt-1.5 text-sm leading-relaxed text-ink/80">{report.note}</p>}
          </li>
        ))}
      </ul>

      <div className="space-y-3 border-t border-dashed border-ink/25 bg-paper-deep/40 px-4 py-3">
        {actionError && <Alert tone="error">{actionError}</Alert>}
        <Field label="Alasan tindakan / wajib" htmlFor={`reason-${group.postId}`}>
          <Input
            id={`reason-${group.postId}`}
            value={reason}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Memuat nomor pribadi dan terbukti spam"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={!reasonOk}
            loading={mutation.isPending && mutation.variables === 'DISMISS_REPORTS'}
            onClick={() => mutation.mutate('DISMISS_REPORTS')}
          >
            Abaikan report
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={!reasonOk}
            loading={mutation.isPending && mutation.variables === 'REMOVE_POST'}
            onClick={() => mutation.mutate('REMOVE_POST')}
          >
            Hapus post
          </Button>
        </div>
      </div>
    </article>
  )
}