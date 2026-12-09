import { useEffect, useRef, useState } from 'react'
import { Button, Field, Input, Select } from '@/components/ui'
import { categoryOptions } from '@/lib/format'
import type { SearchFilters } from '@/lib/types'

const emptyFilters: SearchFilters = {
  query: '',
  type: '',
  category: '',
  area: '',
  dateFrom: '',
  dateTo: '',
  status: '',
}

export function SearchFiltersForm({
  initial,
  onSearch,
}: {
  initial: SearchFilters
  onSearch: (filters: SearchFilters) => void
}) {
  const [draft, setDraft] = useState<SearchFilters>(initial)
  const [query, setQuery] = useState(initial.query)
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const timer = window.setTimeout(() => {
      setDraft((current) => ({ ...current, query }))
    }, 400)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (firstRender.current) return
    onSearch(draft)
    // onSearch sengaja tidak masuk dependency: hanya bereaksi ke draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft])

  function update<K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  return (
    <form
      className="border-y-2 border-ink"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(draft)
      }}
    >
      <div className="grid gap-x-5 gap-y-4 bg-paper-deep/50 px-1 py-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-2">
          <Field label="Kata kunci" htmlFor="q">
            <Input
              id="q"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="tumbler, dompet, KTM"
            />
          </Field>
        </div>
        <Field label="Tipe" htmlFor="type">
          <Select
            id="type"
            value={draft.type}
            onChange={(event) => update('type', event.target.value as SearchFilters['type'])}
          >
            <option value="">Semua</option>
            <option value="LOST">Hilang</option>
            <option value="FOUND">Ditemukan</option>
          </Select>
        </Field>
        <Field label="Kategori" htmlFor="category">
          <Select
            id="category"
            value={draft.category}
            onChange={(event) => update('category', event.target.value as SearchFilters['category'])}
          >
            <option value="">Semua</option>
            {categoryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Area" htmlFor="area">
          <Input
            id="area"
            value={draft.area}
            onChange={(event) => update('area', event.target.value)}
            placeholder="Gedung A"
          />
        </Field>
        <Field label="Status" htmlFor="status">
          <Select
            id="status"
            value={draft.status}
            onChange={(event) => update('status', event.target.value as SearchFilters['status'])}
          >
            <option value="">Terbuka &amp; reservasi</option>
            <option value="OPEN">Terbuka</option>
            <option value="RESERVED">Direservasi</option>
          </Select>
        </Field>
        <Field label="Dari tanggal" htmlFor="dateFrom">
          <Input
            id="dateFrom"
            type="date"
            value={draft.dateFrom}
            onChange={(event) => update('dateFrom', event.target.value)}
          />
        </Field>
        <Field label="Sampai tanggal" htmlFor="dateTo">
          <Input
            id="dateTo"
            type="date"
            value={draft.dateTo}
            onChange={(event) => update('dateTo', event.target.value)}
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink/25 px-1 py-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
          Filter tersimpan di URL
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery('')
              setDraft(emptyFilters)
              onSearch(emptyFilters)
            }}
          >
            Reset
          </Button>
          <Button type="submit" variant="secondary" size="sm">
            Terapkan
          </Button>
        </div>
      </div>
    </form>
  )
}