# DESIGN.md: TemuKembali

Arah visual untuk platform lost-and-found kampus. Dokumen ini mengikat keputusan visual; `antislop` dipakai sebagai filter di atasnya.

## Design Read

Reading this as: utilitas publik kampus untuk mahasiswa dan staf, dengan bahasa visual "label barang dan pos keamanan" (tag, stempel, papan manifest), dial **ENERGY 2 / RHYTHM 3 / MOTION 1**.

- **ENERGY 2**: tegas dan terbaca, bukan tenang, bukan panggung.
- **RHYTHM 3**: setiap bagian punya komposisi berbeda. Tidak ada pengulangan "judul tengah + grid kartu".
- **MOTION 1**: hanya hover, focus, dan transisi status. Tidak ada scroll-reveal, parallax, atau animasi dekoratif.

## Identitas

Produk ini tentang barang fisik yang diberi label, dicatat, dan diserahkan. Metaforanya: **tag bagasi, stempel dinas, dan lembar manifest**. UI harus terasa seperti alat kerja pos kampus, bukan landing page SaaS.

Motif yang diulang:
- Sudut terpotong pada elemen "tag" (kartu post, panel contoh).
- Stempel huruf monospace untuk status dan kode.
- Garis putus-putus sebagai pembatas formulir dan catatan.
- Hard shadow 2px hanya untuk tombol utama, meniru stiker yang ditempel.

## Palet (2 inti + 1 aksen)

| Token | Nilai | Alasan |
|---|---|---|
| `ink` | `#101a24` | Biru-dongker hampir hitam. Teks utama dan permukaan navigasi; kontras 14:1 di atas kertas. |
| `paper` | `#f3efe6` | Kertas gading hangat, bukan putih steril. Nyaman untuk membaca daftar panjang. |
| `accent` | `#f2c313` | Kuning rambu keamanan. Hanya untuk aksi utama dan status aktif; kontras 10:1 dengan ink. |
| `paper-deep` | `#e9e3d5` | Permukaan sekunder dan header tabel. |
| `line` | `#cdc6b6` | Garis struktur, bukan dekorasi. |
| `danger` | `#9e2f28` | Semantik: post dihapus dan aksi destruktif. |
| `success` | `#2f6b4f` | Semantik: status selesai. |

Tidak ada gradien, glow, glassmorphism, atau bayangan lembut. Warna status selalu disertai teks, tidak pernah warna saja.

## Tipografi

| Peran | Font | Alasan |
|---|---|---|
| UI dan judul | **Archivo** (variable) | Grotesque rambu dengan proporsi sedikit sempit; terasa seperti papan penunjuk arah kampus dan tetap sangat terbaca di ukuran kecil. |
| Metadata dan stempel | **IBM Plex Mono** (400/500) | Hanya untuk kode, tanggal, label stempel, dan angka manifest. Bukan untuk judul besar bergaya terminal. |

Aturan:
- Judul memakai Archivo 700/800 dengan tracking negatif ringan.
- Label form dan stempel memakai mono 11px, uppercase, tracking 0.08em. Tidak dipakai untuk seluruh halaman.
- Body minimum 16px; teks sekunder tidak lebih pudar dari `ink/70`.

## Komposisi

- **Halaman publik** memakai daftar ledger (baris), bukan grid kartu seragam. Baris cocok untuk memindai banyak barang.
- **Landing** memakai split asimetris 7/5 dengan satu panel "tag" fisik; prosedur ditulis sebagai manifest bernomor, bukan kartu ikon.
- **Detail post** berbentuk lembar catatan: konten di kiri, rel metadata di kanan dengan garis putus-putus.
- **Dashboard, moderasi, dan Pos Lost & Found** berbentuk meja kerja: strip statistik dengan pembatas, baris tabel, panel aksi.
- Tidak ada badge kapsul di atas H1, tidak ada ikon bulat bernomor, tidak ada testimoni atau angka karangan.

## Interaksi

- Fokus keyboard: outline aksen 2px dengan offset 2px, terlihat di permukaan terang dan gelap.
- Target sentuh minimum 44px.
- Semua kontrol punya label atau nama aksesibel; ikon dekoratif `aria-hidden`.
- Gerak hanya transisi warna dan posisi 120-160ms; dihentikan saat `prefers-reduced-motion: reduce`.

## Keputusan yang ditolak

- Gradien biru-ungu, glassmorphism, glow, soft shadow besar.
- Kapsul untuk semua elemen dan ikon Lucide default.
- Tiga kartu fitur identik, "How it works" dengan ikon bulat, logo "trusted by".
- Statistik pengguna atau testimoni fiktif.