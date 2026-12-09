import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button, EmptyState, PageHeader, Spinner } from '@/components/ui'
import { PostCard } from '@/features/item-post/PostCard'
import { SearchFiltersForm } from '@/features/public-search/SearchFiltersForm'
import { PAGE_SIZE, searchPublicPosts } from '@/lib/api'
import type { PostCategory, PostType, SearchFilters } from '@/lib/types'

function parseFilters(params: URLSearchParams): SearchFilters {
  return {
    query: params.get('q') ?? '',
    type: (params.get('type') ?? '') as PostType | '',
    category: (params.get('category') ?? '') as PostCategory | '',
    area: params.get('area') ?? '',
    dateFrom: params.get('from') ?? '',
    dateTo: params.get('to') ?? '',
    status: (params.get('status') ?? '') as 'OPEN' | 'RESERVED' | '',
  }
}

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const { data, isPending, isError, error, isFetching } = useQuery({
    queryKey: ['public-posts', filters, page],
    queryFn: () => searchPublicPosts(filters, page),
  })

  function handleSearch(next: SearchFilters) {
    const params = new URLSearchParams()
    if (next.query.trim()) params.set('q', next.query.trim())
    if (next.type) params.set('type', next.type)
    if (next.category) params.set('category', next.category)
    if (next.area.trim()) params.set('area', next.area.trim())
    if (next.dateFrom) params.set('from', next.dateFrom)
    if (next.dateTo) params.set('to', next.dateTo)
    if (next.status) params.set('status', next.status)
    setSearchParams(params)
  }

  function goToPage(nextPage: number) {
    const params = new URLSearchParams(searchParams)
    if (nextPage <= 1) params.delete('page')
    else params.set('page', String(nextPage))
    setSearchParams(params)
  }

  const hasNext = (data?.length ?? 0) === PAGE_SIZE

  return (
    <div>
      <PageHeader
        kicker="Indeks publik / hanya field aman"
        title="Jelajahi barang hilang & ditemukan"
        description="Daftar diurutkan dari yang terbaru. Catatan selesai dan dihapus tidak tampil di sini."
      />

      <SearchFiltersForm initial={filters} onSearch={handleSearch} />

      {isPending ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7" />
        </div>
      ) : isError ? (
        <div className="py-8">
          <EmptyState
            kicker="Gagal"
            title="Daftar tidak dapat dimuat"
            description={error instanceof Error ? error.message : 'Periksa koneksi lalu muat ulang halaman.'}
            action={
              <Button variant="secondary" onClick={() => setSearchParams(new URLSearchParams(searchParams))}>
                Muat ulang
              </Button>
            }
          />
        </div>
      ) : data && data.length > 0 ? (
        <>
          <div className="flex items-center justify-between border-b border-ink/20 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink/60">
            <p>
              {data.length} catatan{isFetching ? ' / memuat' : ''}
            </p>
            <p>Halaman {page}</p>
          </div>

          <ul>
            {data.map((post) => (
              <li key={post.id}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>

          <div className="mt-6 flex items-center justify-between">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
              Sebelumnya
            </Button>
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/60">
              {PAGE_SIZE} per halaman
            </span>
            <Button variant="secondary" size="sm" disabled={!hasNext} onClick={() => goToPage(page + 1)}>
              Berikutnya
            </Button>
          </div>
        </>
      ) : (
        <div className="py-8">
          <EmptyState
            title="Tidak ada catatan yang cocok"
            description="Coba kata kunci lain, longgarkan rentang tanggal, atau reset filter."
            action={
              <Button variant="secondary" onClick={() => setSearchParams(new URLSearchParams())}>
                Reset filter
              </Button>
            }
          />
        </div>
      )}
    </div>
  )
}