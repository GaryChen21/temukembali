import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
} from '@/components/ui'
import { publicImageUrl } from '@/lib/supabase/client'
import {
  fetchCustodyPosts,
  markCustodyHandedOver,
  recordCustody,
} from '@/lib/api'
import { categoryLabel, cn, errorMessage, formatDate, formatDateTime } from '@/lib/format'
import type { CustodyPostRow } from '@/lib/types'

type Filter = 'ACTION' | 'AT_POST' | 'HANDED' | 'ALL'

const filterLabels: Record<Filter, string> = {
  ACTION: 'Perlu dicatat',
  AT_POST: 'Di pos',
  HANDED: 'Sudah diserahkan',
  ALL: 'Semua',
}

function matchesFilter(row: CustodyPostRow, filter: Filter): boolean {
  if (filter === 'ACTION') return !row.storage_code
  if (filter === 'AT_POST') return Boolean(row.storage_code) && !row.handed_over_at
  if (filter === 'HANDED') return Boolean(row.handed_over_at)
  return true
}

export function AdminCustodyPage() {
  const [filter, setFilter] = useState<Filter>('ACTION')

  const { data, isPending, isError, error } = useQuery({
    queryKey: ['custody-posts'],
    queryFn: fetchCustodyPosts,
  })

  const rows = data ?? []
  const counts: Record<Filter, number> = {
    ACTION: rows.filter((row) => matchesFilter(row, 'ACTION')).length,
    AT_POST: rows.filter((row) => matchesFilter(row, 'AT_POST')).length,
    HANDED: rows.filter((row) => matchesFilter(row, 'HANDED')).length,
    ALL: rows.length,
  }
  const filtered = rows.filter((row) => matchesFilter(row, filter))
  const readyToHandOver = rows.filter(
    (row) =>
      Boolean(row.storage_code) &&
      !row.handed_over_at &&
      (row.status === 'RESERVED' || row.status === 'RESOLVED'),
  ).length

  return (
    <div>
      <PageHeader
        kicker="Meja kerja / petugas pos"
        title="Pos Lost & Found"
        description="Barang temuan yang disetor ke pos kampus dicatat di sini. Isi kode simpan saat barang diterima, lalu tandai serah-terima saat pemilik mengambil."
        action={
          <LinkButton to="/browse" variant="secondary">
            Lihat daftar publik
          </LinkButton>
        }
      />

      <dl className="grid grid-cols-2 divide-x divide-ink/15 border-y-2 border-ink sm:grid-cols-4">
        {[
          { label: 'Barang temuan', value: rows.length },
          { label: 'Perlu dicatat', value: counts.ACTION },
          { label: 'Di pos', value: counts.AT_POST },
          { label: 'Siap diserahkan', value: readyToHandOver },
        ].map((item) => (
          <div key={item.label} className="px-4 py-4">
            <dt className="label-mono">{item.label}</dt>
            <dd className="mt-1 text-3xl font-extrabold leading-none tracking-tight text-ink">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="label-mono mr-1">Tampilkan</span>
        {(Object.keys(filterLabels) as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              'min-h-11 rounded-[3px] border-2 border-ink px-3 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors',
              filter === value
                ? 'bg-ink text-paper'
                : 'bg-paper-light text-ink hover:bg-paper-deep',
            )}
          >
            {filterLabels[value]} ({counts[value]})
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="flex items-center gap-3 py-16">
          <Spinner className="h-5 w-5" />
          <span className="label-mono">Memuat barang temuan</span>
        </div>
      ) : isError ? (
        <div className="mt-6">
          <Alert tone="error">{errorMessage(error)}</Alert>
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            kicker="Pos kosong"
            title="Belum ada barang temuan"
            description="Post FOUND yang dibuat pengguna akan muncul di sini untuk dicatat dan diserahkan."
            action={<LinkButton to="/browse" variant="secondary">Buka daftar publik</LinkButton>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            kicker="Filter kosong"
            title={`Tidak ada barang di "${filterLabels[filter]}"`}
            description="Ganti filter untuk melihat barang lain di pos."
            action={
              <Button variant="secondary" size="sm" onClick={() => setFilter('ALL')}>
                Tampilkan semua
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-ink/15 border-y-2 border-ink">
          {filtered.map((row) => (
            <CustodyRow key={row.post_id} row={row} />
          ))}
        </ul>
      )}
    </div>
  )
}

function CustodyRow({ row }: { row: CustodyPostRow }) {
  const queryClient = useQueryClient()
  const [storageCode, setStorageCode] = useState(row.storage_code ?? '')
  const [actionError, setActionError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const image = publicImageUrl(row.image_path)
  const canHandOver = row.status === 'RESERVED' || row.status === 'RESOLVED'

  const record = useMutation({
    mutationFn: () => recordCustody(row.post_id, storageCode.trim()),
    onSuccess: async () => {
      setSaved(true)
      setActionError(null)
      await queryClient.invalidateQueries({ queryKey: ['custody-posts'] })
    },
    onError: (error) => {
      setSaved(false)
      setActionError(errorMessage(error))
    },
  })

  const handOver = useMutation({
    mutationFn: () => markCustodyHandedOver(row.post_id),
    onSuccess: async () => {
      setSaved(true)
      setActionError(null)
      await queryClient.invalidateQueries({ queryKey: ['custody-posts'] })
    },
    onError: (error) => {
      setSaved(false)
      setActionError(errorMessage(error))
    },
  })

  return (
    <li className="grid gap-4 py-5 sm:grid-cols-[8rem_1fr]">
      <div>
        {image ? (
          <img
            src={image}
            alt={`Foto ${row.title}`}
            width={480}
            height={360}
            loading="lazy"
            className="aspect-[4/3] w-full border border-ink/20 object-cover"
          />
        ) : (
          <div className="flex aspect-[4/3] w-full items-center justify-center border border-dashed border-ink/30 bg-paper-deep">
            <span className="label-mono text-ink/50">Tanpa foto</span>
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {!row.storage_code ? (
            <Badge tone="neutral">Belum di pos</Badge>
          ) : row.handed_over_at ? (
            <Badge className="border-success text-success">Diserahkan</Badge>
          ) : (
            <Badge tone="teal">Di pos</Badge>
          )}
          <StatusBadge status={row.status} />
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
            {categoryLabel[row.category]}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/45">
            Kejadian {formatDate(row.event_date)}
          </span>
        </div>

        <div className="mt-2 flex flex-col gap-1">
          <Link
            to={`/posts/${row.post_id}`}
            className="text-base font-bold text-ink hover:underline hover:decoration-2 hover:underline-offset-4"
          >
            {row.title}
          </Link>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
            {row.general_area} / Pelapor {row.owner_name}
          </p>
        </div>

        {row.responder_name && (row.status === 'RESERVED' || row.status === 'RESOLVED') && (
          <div className="mt-3 border border-dashed border-ink/30 bg-paper-deep/40 px-3 py-2">
            <p className="label-mono">Klaim diterima: {row.responder_name}</p>
            {row.handover_note && (
              <p className="mt-1 text-sm leading-relaxed text-ink/80">
                Catatan serah-terima: {row.handover_note}
              </p>
            )}
          </div>
        )}

        <div className="mt-3">
          {actionError && (
            <div className="mb-3">
              <Alert tone="error">{actionError}</Alert>
            </div>
          )}

          {!row.storage_code ? (
            <form
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                setSaved(false)
                record.mutate()
              }}
            >
              <div className="w-full sm:max-w-xs">
                <Field
                  label="Kode simpan"
                  htmlFor={`storage-code-${row.post_id}`}
                  hint="Contoh: POS-A / RAK-2"
                >
                  <Input
                    id={`storage-code-${row.post_id}`}
                    value={storageCode}
                    maxLength={40}
                    required
                    autoComplete="off"
                    onChange={(event) => setStorageCode(event.target.value)}
                  />
                </Field>
              </div>
              <Button
                type="submit"
                size="sm"
                loading={record.isPending}
                disabled={storageCode.trim().length === 0}
              >
                Catat penerimaan
              </Button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div>
                <p className="label-mono">Kode simpan</p>
                <p className="stamp mt-1 border-ink bg-paper-deep text-ink">{row.storage_code}</p>
              </div>
              <div>
                <p className="label-mono">Diterima</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-ink/70">
                  {formatDateTime(row.received_at)}
                </p>
              </div>
              {row.handed_over_at ? (
                <div>
                  <p className="label-mono">Serah-terima</p>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-success">
                    {formatDateTime(row.handed_over_at)}
                  </p>
                </div>
              ) : canHandOver ? (
                <Button
                  size="sm"
                  loading={handOver.isPending}
                  onClick={() => {
                    setSaved(false)
                    handOver.mutate()
                  }}
                >
                  Tandai serah-terima
                </Button>
              ) : (
                <p className="max-w-sm text-sm leading-relaxed text-ink/70">
                  Menunggu pemilik post menerima klaim. Serah-terima bisa dicatat setelah status
                  direservasi.
                </p>
              )}
            </div>
          )}

          {saved && (
            <p role="status" className="mt-2 font-mono text-[11px] uppercase tracking-[0.06em] text-success">
              Tersimpan
            </p>
          )}
        </div>
      </div>
    </li>
  )
}