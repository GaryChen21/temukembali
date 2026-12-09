import { PageHeader } from '@/components/ui'

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Dokumen / kebijakan"
        title="Kebijakan Privasi"
        description="Versi ringkas untuk demo kampus. Perbarui sebelum dipakai publik."
      />

      <div className="divide-y divide-ink/15 border-y-2 border-ink">
        <section className="grid gap-3 py-5 sm:grid-cols-[2rem_1fr]">
          <span className="font-mono text-sm text-ink/40">01</span>
          <div>
            <h2 className="text-base font-bold text-ink">Data yang disimpan</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/75">
              Email akun, nama tampilan, catatan barang, satu foto terkompresi, response, report, dan
              audit event moderasi. Bukti klaim dan catatan pengambilan hanya dapat dibaca pemilik
              catatan, responder terkait, dan moderator.
            </p>
          </div>
        </section>

        <section className="grid gap-3 py-5 sm:grid-cols-[2rem_1fr]">
          <span className="font-mono text-sm text-ink/40">02</span>
          <div>
            <h2 className="text-base font-bold text-ink">Data yang tidak boleh diunggah</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/75">
              KTM lengkap, alamat rumah, nomor telepon, wajah orang lain, atau serial number penuh.
              Foto diproses di browser sehingga metadata EXIF dan GPS dihapus sebelum upload.
            </p>
          </div>
        </section>

        <section className="grid gap-3 py-5 sm:grid-cols-[2rem_1fr]">
          <span className="font-mono text-sm text-ink/40">03</span>
          <div>
            <h2 className="text-base font-bold text-ink">Akses dan penghapusan</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/75">
              Moderator dapat menghapus catatan yang melanggar aturan. Catatan yang dihapus tidak tampil
              di daftar publik. Hubungi pengelola komunitas untuk permintaan penghapusan data akun.
            </p>
          </div>
        </section>

        <section className="grid gap-3 py-5 sm:grid-cols-[2rem_1fr]">
          <span className="font-mono text-sm text-ink/40">04</span>
          <div>
            <h2 className="text-base font-bold text-ink">Layanan pihak ketiga</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/75">
              Autentikasi, database, storage, dan realtime memakai Supabase. Hosting frontend memakai
              Vercel. Tidak ada SMS, WhatsApp API, maps, atau layanan AI berbayar.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

export function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Dokumen / komunitas"
        title="Aturan Komunitas"
        description="Berlaku untuk semua catatan dan response."
      />

      <ol className="divide-y divide-ink/15 border-y-2 border-ink">
        {[
          'Tulis deskripsi umum. Ciri rahasia dipakai sebagai pertanyaan verifikasi, bukan dipublikasikan.',
          'Jangan mencantumkan nomor telepon, alamat lengkap, atau data pribadi orang lain.',
          'Satu catatan untuk satu barang. Jangan membuat catatan duplikat untuk barang yang sama.',
          'Klaim hanya jika Anda benar-benar pemilik. Klaim palsu dapat dilaporkan dan dihapus.',
          'Serah-terima di area publik kampus pada jam yang wajar.',
          'Gunakan tombol Laporkan untuk spam, penipuan, data pribadi, atau konten tidak pantas.',
          'Moderator dapat menutup atau menghapus catatan disertai alasan yang tercatat di audit.',
        ].map((rule, index) => (
          <li key={rule} className="grid gap-3 py-4 sm:grid-cols-[2rem_1fr]">
            <span className="font-mono text-sm text-ink/40">{String(index + 1).padStart(2, '0')}</span>
            <p className="text-sm leading-relaxed text-ink/80">{rule}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}