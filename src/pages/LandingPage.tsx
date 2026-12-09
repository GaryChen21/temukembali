import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { LinkButton, Spinner } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { searchPublicPosts } from '@/lib/api'
import { categoryLabel, formatDate } from '@/lib/format'
import { publicImageUrl } from '@/lib/supabase/client'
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

const procedure = [
  {
    code: '01',
    title: 'Catat barang',
    body: 'Buat laporan hilang atau temuan. Satu barang, satu catatan, satu foto terkompresi.',
  },
  {
    code: '02',
    title: 'Cari di manifest',
    body: 'Telusuri daftar terbuka dengan kata kunci, kategori, area, dan rentang tanggal.',
  },
  {
    code: '03',
    title: 'Ajukan bukti',
    body: 'Jawab pertanyaan verifikasi. Bukti hanya dibaca pemilik catatan dan moderator.',
  },
  {
    code: '04',
    title: 'Serah-terima',
    body: 'Pemilik menerima satu klaim, menulis catatan pengambilan, lalu menutup kasus.',
  },
]

export function LandingPage() {
  const { user } = useAuth()
  const { data, isPending } = useQuery({
    queryKey: ['public-posts', 'latest'],
    queryFn: () => searchPublicPosts(emptyFilters, 1),
  })

  return (
    <div className="space-y-16">
      <section className="grid gap-10 lg:grid-cols-[7fr_5fr] lg:items-start">
        <div>
          <p className="label-mono">Manifest barang kampus / diperbarui otomatis</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Barang hilang berhenti
            <br />
            tenggelam di grup chat.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/75">
            Satu daftar terbuka untuk barang hilang dan temuan di kampus. Klaim kepemilikan diverifikasi
            lewat pertanyaan, bukan tebakan di kolom komentar.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <LinkButton to="/browse">Buka daftar barang</LinkButton>
            <LinkButton to={user ? '/posts/new' : '/register'} variant="secondary">
              {user ? 'Catat barang baru' : 'Daftar sebagai pelapor'}
            </LinkButton>
          </div>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-px border border-ink/20 bg-ink/20">
            <div className="bg-paper-light px-3 py-3">
              <dt className="label-mono">Akses</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">Guest bisa mencari</dd>
            </div>
            <div className="bg-paper-light px-3 py-3">
              <dt className="label-mono">Bukti</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">Tidak publik</dd>
            </div>
            <div className="bg-paper-light px-3 py-3">
              <dt className="label-mono">Biaya</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">Free tier</dd>
            </div>
          </dl>
        </div>

        <div className="relative">
          <div className="tag-cut border-2 border-ink bg-paper-light">
            <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-4 py-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/70">
                Tag contoh / Found
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                Gedung A
              </span>
            </div>
            <img
              src="/demo/tumbler.jpg"
              alt="Foto contoh tumbler temuan"
              width={640}
              height={360}
              className="h-40 w-full border-b-2 border-ink object-cover"
            />
            <div className="space-y-4 p-4">
              <div>
                <p className="label-mono">Barang</p>
                <p className="text-lg font-bold leading-snug text-ink">
                  Tumbler stainless hitam, tutup terlepas
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 border-y border-dashed border-ink/25 py-3">
                <div>
                  <p className="label-mono">Ditemukan</p>
                  <p className="mt-0.5 font-mono text-[13px] text-ink">12 Nov 2026</p>
                </div>
                <div>
                  <p className="label-mono">Lokasi</p>
                  <p className="mt-0.5 font-mono text-[13px] text-ink">Meja lantai 2</p>
                </div>
              </div>
              <div>
                <p className="label-mono">Pertanyaan verifikasi</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/80">
                  Sebutkan stiker yang menempel di bagian bawah.
                </p>
              </div>
              <div className="border-l-4 border-success bg-paper px-3 py-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-success">
                  Jawaban pemilik / privat
                </p>
                <p className="mt-1 text-sm text-ink/80">
                  Stiker kucing oranye, ada nama panggilan di tepinya.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t-2 border-ink px-4 py-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/60">
                Status: menunggu ambil
              </span>
              <span className="stamp border-ink bg-accent text-ink">Reserved</span>
            </div>
          </div>
          <p className="mt-3 font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-ink/55">
            Contoh tampilan. Data pada daftar berasal dari laporan pengguna.
          </p>
        </div>
      </section>

      <section aria-labelledby="prosedur" className="border-t-2 border-ink pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="prosedur" className="text-2xl font-extrabold tracking-tight text-ink">
            Prosedur penanganan
          </h2>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/60">
            Empat langkah, tanpa chat publik
          </p>
        </div>
        <ol className="mt-5 divide-y divide-ink/15 border-y border-ink/20">
          {procedure.map((step) => (
            <li key={step.code} className="grid gap-2 py-5 sm:grid-cols-[4rem_16rem_1fr] sm:gap-6">
              <span className="font-mono text-xl font-medium text-ink/35">{step.code}</span>
              <h3 className="text-base font-bold text-ink">{step.title}</h3>
              <p className="max-w-xl text-sm leading-relaxed text-ink/70">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="terbaru" className="grid gap-8 lg:grid-cols-[3fr_9fr]">
        <div>
          <h2 id="terbaru" className="text-2xl font-extrabold tracking-tight text-ink">
            Catatan terbaru
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            Hanya catatan berstatus terbuka dan direservasi yang tampil di sini.
          </p>
          <Link
            to="/browse"
            className="mt-4 inline-block font-mono text-[11px] uppercase tracking-[0.08em] text-ink underline decoration-2 underline-offset-4 hover:text-ink/70"
          >
            Lihat seluruh manifest
          </Link>
        </div>

        <div className="border-t-2 border-ink">
          {isPending ? (
            <div className="flex justify-center py-10">
              <Spinner className="h-6 w-6" />
            </div>
          ) : data && data.length > 0 ? (
            <ul>
              {data.slice(0, 4).map((post) => {
                const image = publicImageUrl(post.image_path)
                return (
                  <li key={post.id}>
                    <Link
                      to={`/posts/${post.id}`}
                      className="group flex items-start gap-3 border-b border-ink/15 py-4 transition-colors hover:bg-paper-deep/60"
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[2px] border border-ink/20 bg-paper">
                        {image ? (
                          <img
                            src={image}
                            alt={`Foto ${post.title}`}
                            width={96}
                            height={96}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center px-1 text-center font-mono text-[9px] uppercase leading-tight tracking-[0.06em] text-ink/40">
                            Tanpa foto
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="stamp border-ink bg-ink text-paper">
                            {post.post_type === 'FOUND' ? 'Temuan' : 'Hilang'}
                          </span>
                          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
                            {categoryLabel[post.category]} / {post.general_area}
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-ink group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                          {post.title}
                        </p>
                        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60">
                          {formatDate(post.event_date)}
                        </p>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="py-8 text-sm leading-relaxed text-ink/70">
              Belum ada catatan publik. Laporan pertama akan muncul di sini.
            </p>
          )}
        </div>
      </section>

      <section className="border-2 border-ink bg-ink px-6 py-8 text-paper sm:flex sm:items-center sm:justify-between sm:gap-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Menemukan barang?</p>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-paper sm:text-2xl">
            Catat sebagai temuan, bukan broadcast.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-paper/70">
            Pemilik asli menjawab pertanyaan verifikasi. Anda yang memutuskan klaim mana yang cocok.
          </p>
        </div>
        <LinkButton
          to={user ? '/posts/new?type=FOUND' : '/register'}
          className="mt-5 shrink-0 sm:mt-0"
        >
          Catat temuan
        </LinkButton>
      </section>
    </div>
  )
}