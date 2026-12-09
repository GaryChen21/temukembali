# TemuKembali

Platform lost-and-found kampus: satu tempat untuk melaporkan barang hilang/ditemukan, mencari, mengirim klaim dengan bukti privat, dan menyelesaikan serah-terima tanpa chat publik.

- **Status:** live di cloud (Supabase Cloud + Vercel), MVP berjalan end-to-end.
- **Stack:** React 19 + TypeScript + Vite, Tailwind CSS 4, React Router 7, TanStack Query, React Hook Form + Zod, Supabase (Auth, PostgreSQL, Storage, Realtime), Vercel.
- **Biaya target:** Rp0 selama berada dalam batas Free Tier.
- **Perencanaan lengkap:** lihat `PROJECT_PLANNING_TEMUKEMBALI.md`.

## Live di cloud

| Komponen | Detail |
|---|---|
| Frontend publik | https://temukembali-six.vercel.app |
| Hosting | Vercel project `temukembali` (production, HTTPS) |
| Database/Auth/Storage | Supabase Cloud `temukembali-staging`, ref `czpjmdvcbyjziynqikxo`, region `ap-southeast-1` |
| Bukti E2E | Playwright 11/11 lulus terhadap URL publik (guest, member, moderator, admin, guard, mobile, keyboard) |
| Migrasi | 8 migrasi + seed demo sudah diterapkan dan tercatat di `supabase_migrations.schema_migrations` |

## Quick start lokal

Prasyarat: Node.js 20+ (diuji pada Node 26), npm, Docker yang berjalan, dan akses internet untuk image Supabase pertama kali.

```bash
npm install
npm run db:start          # menjalankan Supabase lokal (Docker)
npm run db:reset          # menerapkan migrasi + seed demo

cp .env.example .env      # Windows: copy .env.example .env
```

Isi `.env` dari output `npm run db:status` (Project URL + publishable/anon key):

```env
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
VITE_APP_ENV=local
VITE_MAX_IMAGE_MB=1
```

```bash
npm run dev               # http://localhost:5173
```

Studio lokal: http://127.0.0.1:54323. Mailpit (email reset): http://127.0.0.1:54324.

### Akun demo (seed)

| Email | Password | Role |
|---|---|---|
| `ayu@temukembali.test` | `Password123!` | Member (pemilik beberapa post) |
| `bima@temukembali.test` | `Password123!` | Member (responder & pemilik post) |
| `citra@temukembali.test` | `Password123!` | Moderator |
| `poslf@temukembali.test` | `Password123!` | Admin — petugas Pos Lost & Found |

Seed berisi post OPEN, RESERVED (dengan klaim diterima + handover note), RESOLVED, CLOSED, dan satu report OPEN untuk demo moderasi. Foto demo untuk keenam post ada di `public/demo/` (aset statis, bukan upload Storage).

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server Vite |
| `npm run build` | Typecheck + production build + PWA service worker |
| `npm run preview` | Preview hasil build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (unit) |
| `npm run test:e2e` | Playwright E2E; set `E2E_BASE_URL` untuk menargetkan cloud |
| `npm run db:start` / `db:stop` | Start/stop Supabase lokal |
| `npm run db:reset` | Reset database + apply migrasi + seed |
| `npm run db:types` | Generate tipe database dari lokal (opsional) |
| `npm run db:status` | URL dan key lokal |

## Peta fitur

| Route | Akses | Fitur |
|---|---|---|
| `/` | Publik | Landing, alur, post terbaru |
| `/browse` | Publik | Search full-text, filter type/kategori/area/tanggal/status, URL state, pagination |
| `/posts/:id` | Publik | Detail sanitized; klaim/report untuk member |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Publik | Auth email/password + reset |
| `/posts/new`, `/posts/:id/edit` | Member | Create/edit LOST & FOUND, kompres foto + strip EXIF, hapus foto |
| `/dashboard` | Member | Statistik, post saya, edit nama tampilan |
| `/dashboard/responses` | Member | Status klaim saya, handover note privat, withdraw |
| `/dashboard/posts/:id/responses` | Owner | Bukti privat, accept/reject atomik, handover note, resolve |
| `/moderation` | Moderator | Antrean report, dismiss atau remove post dengan alasan |
| `/admin` | Admin (petugas pos) | Daftar barang FOUND, catat kode simpan, tandai serah-terima |
| `/privasi`, `/aturan` | Publik | Kebijakan privasi dan aturan komunitas |

## Arsitektur singkat

```text
Browser (React PWA)
   ├─ Supabase Auth ............ session, reset password
   ├─ PostgREST + RPC .......... CRUD, search, transisi status atomik
   ├─ PostgreSQL + RLS ......... source of truth, policy per user/role
   ├─ Storage (item-images) .... satu foto terkompresi per post
   └─ Realtime ................. update status post/response
```

Detail: `docs/architecture.md`.

### Aturan keamanan utama

- RLS aktif pada `profiles`, `item_posts`, `case_responses`, `post_reports`, `audit_events`.
- Frontend hanya memakai anon/publishable key. **Service role key tidak boleh berada di browser, `.env` Vite, atau repository.**
- `case_responses` tidak punya grant insert/update langsung; semua lewat RPC `SECURITY DEFINER` dengan `search_path` tetap.
- Accept klaim mengunci post + response dalam satu transaksi, menolak klaim lain, dan mengubah post menjadi `RESERVED`. Unique index menjaga hanya satu accepted response.
- Bukti klaim dan handover note tidak pernah masuk view publik (`public_posts`) maupun hasil search.
- Moderator tidak dapat diterima sebagai pemilik; role tidak bisa dinaikkan sendiri (trigger guard).

## State machine

- Post: `OPEN → RESERVED → RESOLVED`, `OPEN → CLOSED`, dan `REMOVED` hanya oleh moderator.
- Response: `PENDING → ACCEPTED → COMPLETED`, `PENDING → REJECTED`, `PENDING → WITHDRAWN`.
- Custody (barang FOUND): `belum di pos → dicatat (kode simpan) → diserahkan`, hanya oleh role `ADMIN`.

Aturan lengkap ada di `PROJECT_PLANNING_TEMUKEMBALI.md` bagian 3.

## Validasi yang sudah dijalankan

- `npm run lint`, `npm run typecheck`, `npm test` (17 unit test), `npm run build` — lulus.
- Migrasi + seed diterapkan tanpa error pada Supabase lokal dan Supabase Cloud.
- Uji API end-to-end dengan empat akun seed:
  - search publik mengembalikan hasil, klaim/evidence tidak terlihat anonim (401);
  - create post → respond → accept atomik → `RESERVED` → handover note → resolve → `RESOLVED`;
  - responder tidak bisa menerima klaim; member tidak bisa moderasi; role self-escalation ditolak; update lintas user ditolak; insert/delete langsung ditolak (hanya RPC);
  - login admin + `list_custody_posts` berhasil, sedangkan member ditolak (403);
  - post `RESOLVED` hilang dari `public_posts`.
- Playwright terhadap **https://temukembali-six.vercel.app**:
  - guest browse + buka detail + tidak melihat evidence;
  - login member dan dashboard menampilkan post miliknya;
  - login moderator dan antrean report tampil;
  - `/dashboard` tanpa login dialihkan ke `/login`.
- Bundle production memakai `https://czpjmdvcbyjziynqikxo.supabase.co` dan **tidak** memuat `127.0.0.1`.

## Deployment

1. Cloud sudah aktif: Supabase `czpjmdvcbyjziynqikxo` + Vercel `temukembali`.
2. Env Vercel (production & preview) sudah tersimpan: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_ENV=production`, `VITE_MAX_IMAGE_MB=1`.
3. Redeploy: `npx vercel deploy --prod --yes --project temukembali` (env terbaca dari project).
4. Migrasi berikutnya: `npx supabase link --project-ref czpjmdvcbyjziynqikxo` lalu `npx supabase db push` (butuh database password), atau kirim migrasi lewat Management API seperti saat bootstrap.
5. Auth cloud: site URL sudah diarahkan ke domain production, `mailer_autoconfirm=true` untuk demo kelas. Aktifkan konfirmasi email bila dipakai publik.
6. Repo GitHub/CI belum terhubung; deployment saat ini dijalankan dari CLI. Untuk dosen, bukti cloud = URL publik + project Supabase + deployment Vercel.

Catatan keamanan: token akses Supabase/Vercel yang dipakai untuk deploy **tidak** disimpan di repo maupun `.env`; hanya ada di sesi terminal.

Runbook dan rollback: `docs/deployment.md`.

## Yang belum dikerjakan (backlog MVP)

- E2E Playwright multi-browser (skenario klaim dua user) dan test RLS otomatis berbasis pgTAP.
- Pembersihan file orphan di Storage (cron/edge function) dan kuota review mingguan.
- Rate limiting di edge/RLS untuk spam report/klaim.
- Realtime pada halaman dashboard (saat ini realtime di detail post).
- Pengaturan email production (SMTP) dan halaman verifikasi.
- Code splitting bundle (peringatan ukuran chunk dari Vite).