import { LinkButton } from '@/components/ui'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl border-2 border-ink bg-paper-light">
      <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-5 py-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/70">
          Status halaman
        </span>
        <span className="stamp border-accent bg-accent text-ink">Tidak ditemukan</span>
      </div>
      <div className="p-6">
        <p className="font-mono text-6xl font-medium leading-none tracking-tighter text-ink/20">404</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Alamat ini tidak ada</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">
          Tautan mungkin salah, atau catatan sudah dihapus moderator dan keluar dari daftar publik.
        </p>
        <div className="mt-5">
          <LinkButton to="/browse">Buka daftar barang</LinkButton>
        </div>
      </div>
    </div>
  )
}