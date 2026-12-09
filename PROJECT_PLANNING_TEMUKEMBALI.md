# PROJECT PLANNING — APPDEV IN CLOUD

## TemuKembali: Cloud-Based Lost-and-Found Platform

> **Target:** public web app untuk kampus atau komunitas  
> **Durasi:** 6 minggu, dapat diperpanjang menjadi 8 minggu  
> **Biaya target:** Rp0 selama berada dalam batas Free Tier  
> **Model aplikasi:** responsive web app / Progressive Web App  
> **Status:** technical planning; belum ada kode program

---

# 1. Project Overview

## 1.1 Masalah

Informasi barang hilang dan ditemukan biasanya tersebar di banyak grup chat, story media sosial, dan papan pengumuman. Post cepat tenggelam, sulit dicari kembali, dan proses memastikan pemilik barang tidak terstruktur.

## 1.2 Solusi

**TemuKembali** adalah web app publik tempat pengguna dapat:

- membuat post barang **LOST** atau **FOUND**;
- mencari berdasarkan kata kunci, kategori, area, tanggal, dan status;
- merespons post dengan bukti yang hanya dapat dilihat pemilik post;
- menerima atau menolak response;
- mengatur proses serah-terima tanpa membuka chat publik;
- menandai kasus sebagai selesai;
- melaporkan post bermasalah kepada moderator.

## 1.3 Value proposition

> **Satu tempat yang searchable, aman, dan terstruktur untuk mempertemukan laporan barang hilang dengan barang yang ditemukan.**

## 1.4 Mengapa cocok untuk AppDev in Cloud

Proyek ini mendemonstrasikan teknologi cloud yang nyata:

- managed authentication;
- managed PostgreSQL database;
- cloud object storage untuk foto;
- Row Level Security untuk membatasi akses;
- full-text search dan filtering;
- transaction/RPC untuk menerima response secara aman;
- real-time status update;
- staging dan production environments;
- automated CI/CD dan public deployment.

Konsepnya tetap sederhana: **post → search → respond → verify → resolve**.

## 1.5 Target pengguna

- Mahasiswa dan staf kampus.
- Panitia acara.
- Pengelola coworking space.
- Komunitas perumahan atau organisasi lokal.
- Moderator/pengelola komunitas.

## 1.6 Success scenario

1. Pengguna A menemukan tumbler dan membuat post FOUND.
2. Pengguna B mencari “tumbler”, menemukan post, lalu mengirim ownership claim dengan ciri khusus yang tidak ditampilkan publik.
3. Pengguna A menerima claim setelah bukti cocok.
4. Sistem mengubah post menjadi RESERVED dan menutup claim lain.
5. Pengguna A memberi handover note, misalnya “Ambil di Pos Keamanan Gedung A pukul 15.00”.
6. Setelah serah-terima, pengguna A menandai kasus RESOLVED.
7. Dashboard menunjukkan kasus berhasil diselesaikan tanpa mengekspos bukti kepemilikan ke publik.

---

# 2. Scope Produk

## 2.1 MUST HAVE — syarat proyek selesai

- Registration, login, logout, dan password reset.
- Public browse tanpa perlu login manual.
- Create LOST atau FOUND post untuk member.
- Maksimum satu foto terkompresi per post.
- Category, date, dan general area.
- Keyword search dan filters.
- Post detail.
- Ownership claim untuk FOUND post.
- Possible-match response untuk LOST post.
- Pemilik post menerima atau menolak response.
- Handover note hanya untuk accepted responder.
- Post status OPEN, RESERVED, RESOLVED, CLOSED, atau REMOVED.
- User dashboard untuk post dan response miliknya.
- Report post.
- Basic moderator dashboard.
- Row Level Security.
- Public cloud deployment.
- Responsive mobile dan desktop UI.

## 2.2 SHOULD HAVE — setelah core flow stabil

- Supabase Realtime untuk perubahan status post/response.
- PWA installation.
- Saved search/filter pada perangkat.
- Basic metrics: open cases, resolved cases, resolution rate, median resolution time.
- Automatic stale-post reminder di dalam aplikasi.
- CSV export untuk moderator.

## 2.3 WON'T HAVE pada versi tugas

- Live chat.
- SMS, WhatsApp, atau paid email notification.
- Payment atau reward system.
- Exact GPS location dan map.
- Facial recognition atau AI image matching.
- Automated ownership verification.
- Multi-image gallery.
- Social-media login jika email/password sudah cukup.
- Native Android/iOS app.
- Kubernetes, Kafka, atau microservices.
- Custom domain berbayar.

**Aturan scope:** fitur SHOULD HAVE tidak boleh dimulai sebelum seluruh MUST HAVE dapat didemokan end-to-end.

---

# 3. Status dan Business Rules

## 3.1 Post type

| Type | Arti | Response yang diperbolehkan |
|---|---|---|
| `LOST` | Pemilik kehilangan barang | `POSSIBLE_MATCH`: pengguna lain mungkin menemukan barang tersebut |
| `FOUND` | Pengguna menemukan barang | `OWNERSHIP_CLAIM`: pengguna lain mengklaim sebagai pemilik |

## 3.2 Post status

| Status | Arti | Public visibility |
|---|---|---|
| `OPEN` | Masih mencari kecocokan/pemilik | Tampil di search |
| `RESERVED` | Satu response sudah diterima; menunggu serah-terima | Tampil dengan label reserved |
| `RESOLVED` | Barang sudah kembali | Tampil di history, tidak menerima response |
| `CLOSED` | Ditutup pemilik tanpa resolution | Tidak menerima response |
| `REMOVED` | Dihapus moderator | Tidak tampil publik |

## 3.3 Response status

| Status | Arti |
|---|---|
| `PENDING` | Menunggu keputusan pemilik post |
| `ACCEPTED` | Dipilih untuk proses serah-terima |
| `REJECTED` | Ditolak pemilik post |
| `WITHDRAWN` | Dibatalkan responder |
| `COMPLETED` | Serah-terima selesai |

## 3.4 State transition rules

- Post baru selalu `OPEN`.
- Hanya owner post yang dapat menerima response.
- Menerima response mengubah post `OPEN → RESERVED`.
- Hanya satu response boleh berstatus `ACCEPTED` untuk satu post.
- Saat satu response diterima, pending responses lain otomatis menjadi `REJECTED`.
- Owner dapat mengubah `RESERVED → RESOLVED` setelah serah-terima.
- Owner dapat mengubah `OPEN → CLOSED`.
- Moderator dapat mengubah status menjadi `REMOVED` dengan reason.
- Responder hanya dapat withdraw response miliknya yang masih `PENDING`.
- Post `RESOLVED`, `CLOSED`, atau `REMOVED` tidak menerima response baru.

---

# 4. Tech Stack

## 4.1 Open-source application stack dan cloud Free Tier

| Layer | Teknologi | Fungsi | Model biaya |
|---|---|---|---|
| Frontend | **React + TypeScript + Vite** | Web interface | Open source |
| Styling | **Tailwind CSS** | Responsive UI dan design tokens | Open source |
| Routing | **React Router** | Public/member/moderator routes | Open source |
| Form | **React Hook Form + Zod** | Form state dan validation | Open source |
| Server state | **TanStack Query** | Fetch, cache, retry, invalidation | Open source |
| Cloud SDK | **`@supabase/supabase-js`** | Auth, DB, Storage, Realtime | Open source |
| Image compression | **`browser-image-compression`** | Resize/compress sebelum upload | Open source |
| PWA | **`vite-plugin-pwa`** | Installable app shell | Open source |
| Backend platform | **Supabase Cloud Free** | Auth, API, Storage, Realtime | Free Tier |
| Database | **PostgreSQL** | Relational data dan search | Open source |
| Server logic | **PostgreSQL functions/RPC** | Atomic acceptance dan state transition | Open source |
| Image storage | **Supabase Storage** | Satu item image per post | Free Tier |
| Hosting | **Vercel Hobby** | Public HTTPS frontend dan preview | Free untuk personal/nonkomersial |
| Repository | **GitHub** | Git, Issues, Pull Requests | Free tier |
| CI | **GitHub Actions** | Lint, test, build | Free for public repo standard runners |
| Tests | **Vitest + React Testing Library + Playwright** | Unit, component, E2E | Open source |
| Design | **Penpot** atau Figma Starter | Wireframe dan prototype | Penpot open source / Figma free tier |

## 4.2 Penjelasan biaya dan open source

Source code aplikasi dan library utamanya open source. Supabase Cloud dan Vercel adalah managed cloud services. Supabase core dapat di-self-host, sedangkan Vercel Hobby adalah platform proprietary.

Istilah yang tepat:

> **Open-source application stack yang berjalan pada managed cloud Free Tier dengan target biaya Rp0.**

Target Rp0 berlaku selama quota tidak dilampaui dan provider tidak mengubah kebijakan. Vercel Hobby hanya sesuai untuk penggunaan personal/nonkomersial. Jika aplikasi menjadi komersial, tim harus meninjau ulang hosting plan.

## 4.3 Akun yang harus dibuat

- [ ] GitHub repository/team.
- [ ] Supabase organization.
- [ ] Supabase project `temukembali-staging`.
- [ ] Supabase project `temukembali-production` setelah staging stabil.
- [ ] Vercel Hobby account/project.
- [ ] Penpot workspace atau Figma project.
- [ ] Shared project email untuk recovery dan support.

Supabase Free saat ini menyediakan maksimal dua active projects dan project yang tidak aktif dapat dipause. Gunakan dua slot untuk staging dan production. Verifikasi kembali melalui [Supabase Pricing](https://supabase.com/pricing) dan [billing documentation](https://supabase.com/docs/guides/platform/org-based-billing).

---

# 5. System Architecture

```mermaid
flowchart LR
    GUEST[Guest Browser]
    MEMBER[Member Browser]
    MOD[Moderator Browser]
    WEB[React + TypeScript PWA]
    VERCEL[Vercel Hobby CDN/HTTPS]

    subgraph SUPABASE[Supabase Cloud Free]
        AUTH[Supabase Auth]
        API[PostgREST + RPC]
        DB[(PostgreSQL + RLS)]
        STORAGE[Supabase Storage]
        RT[Supabase Realtime]
    end

    GITHUB[GitHub]
    CI[GitHub Actions]

    GUEST --> VERCEL
    MEMBER --> VERCEL
    MOD --> VERCEL
    VERCEL --> WEB
    WEB --> AUTH
    WEB --> API
    WEB --> STORAGE
    API --> DB
    DB --> RT
    RT --> WEB
    GITHUB --> CI
    CI -->|Required checks| GITHUB
    GITHUB -->|Merge to main| VERCEL
```

## 5.1 Cloud responsibilities

- **Vercel:** menyajikan frontend melalui HTTPS dan membuat preview per Pull Request.
- **Supabase Auth:** email/password member, session, password reset, dan anonymous session untuk public browsing bila diperlukan.
- **PostgreSQL:** source of truth untuk post, response, report, dan audit event.
- **Supabase Storage:** menyimpan satu compressed image per post.
- **PostgREST/RPC:** CRUD aman dan transactional operations.
- **Supabase Realtime:** mengirim perubahan status ke dashboard/user page.
- **GitHub Actions:** memastikan lint, test, dan build lulus sebelum merge.

---

# 6. User Flow dan Data Flow

## 6.1 Flow A — Public browse dan search

1. Guest membuka production URL.
2. Frontend memuat daftar post `OPEN` dan `RESERVED` melalui sanitized public query/view.
3. Guest mencari berdasarkan keyword.
4. PostgreSQL full-text search mencari title dan public description.
5. Guest dapat filter type, category, general area, date range, dan status.
6. Hasil hanya memuat public fields.
7. Guest membuka detail post.
8. Jika ingin merespons, guest diminta login/register.

## 6.2 Flow B — Member membuat LOST post

1. Member login.
2. Member memilih **Saya Kehilangan Barang**.
3. Member mengisi title, category, public description, lost date, dan general area.
4. Member optional mengunggah satu foto.
5. Frontend menghapus metadata EXIF, resize, dan compress foto sebelum upload.
6. Zod memvalidasi form di browser.
7. Storage policy memastikan file masuk ke folder milik user.
8. Database RLS memastikan `owner_id = auth.uid()`.
9. Post dibuat dengan `type=LOST` dan `status=OPEN`.
10. Audit event `POST_CREATED` disimpan.
11. Post muncul pada public search.

## 6.3 Flow C — Member membuat FOUND post

1. Member memilih **Saya Menemukan Barang**.
2. Member menulis deskripsi umum tanpa membocorkan seluruh ciri khusus.
3. Member menulis verification question, misalnya “Sebutkan stiker unik pada bagian bawah”.
4. Verification question dapat terlihat pada claim form; jawaban claimant tidak terlihat publik.
5. Member mengisi found date dan general area, bukan exact home address.
6. Optional foto dikompres dan metadata lokasi dihapus.
7. Post dibuat sebagai `FOUND/OPEN`.

## 6.4 Flow D — Ownership claim untuk FOUND post

1. User login dan membuka FOUND post.
2. User menekan **Ini Barang Saya**.
3. User mengisi evidence response terhadap verification question.
4. Frontend memanggil `create_case_response` RPC.
5. Database menolak jika responder adalah owner post.
6. Database menolak jika post tidak `OPEN`.
7. Database memastikan satu pending response per user/post.
8. Response disimpan sebagai `OWNERSHIP_CLAIM/PENDING`.
9. Hanya responder, post owner, dan moderator yang dapat membacanya.
10. Post owner melihat response pada dashboard.

## 6.5 Flow E — Possible match untuk LOST post

1. User login dan membuka LOST post.
2. User menekan **Saya Mungkin Menemukannya**.
3. User memberikan deskripsi kecocokan dan optional reference ke post FOUND miliknya.
4. Response disimpan sebagai `POSSIBLE_MATCH/PENDING`.
5. Bukti hanya terlihat oleh responder, owner post, dan moderator.

## 6.6 Flow F — Owner menerima response

1. Owner membuka daftar pending responses.
2. Owner membandingkan evidence dengan ciri barang.
3. Owner menekan **Terima Response**.
4. Frontend memanggil atomic `accept_case_response(response_id)` RPC.
5. PostgreSQL mengunci post row.
6. Function memastikan caller adalah owner dan post masih `OPEN`.
7. Response dipindah ke `ACCEPTED`.
8. Pending responses lain menjadi `REJECTED`.
9. Post berubah menjadi `RESERVED`.
10. Audit events disimpan dalam transaction yang sama.
11. Realtime mengirim status baru kepada accepted responder.

## 6.7 Flow G — Serah-terima dan resolution

1. Owner mengisi handover note seperti lokasi publik dan time window.
2. Handover note hanya dapat dibaca owner serta accepted responder.
3. Tidak ada public phone number atau home address.
4. Setelah barang diserahkan, owner menekan **Tandai Selesai**.
5. Function memastikan ada accepted response.
6. Response berubah menjadi `COMPLETED`.
7. Post berubah menjadi `RESOLVED`.
8. Resolved timestamp dan audit event disimpan.
9. Post berhenti menerima response baru.

## 6.8 Flow H — Report dan moderation

1. User login dan menekan **Laporkan**.
2. User memilih reason dan optional note.
3. Satu user hanya boleh memiliki satu open report per post.
4. Moderator melihat report queue.
5. Moderator dapat dismiss report atau remove post.
6. Setiap moderation action memiliki reason dan audit timestamp.
7. Moderator tidak boleh mengubah evidence menjadi miliknya atau menerima claim.

---

# 7. Database Design

## 7.1 Table `profiles`

| Column | Fungsi |
|---|---|
| `id` | Sama dengan Supabase Auth user ID |
| `display_name` | Nama tampilan |
| `role` | MEMBER atau MODERATOR |
| `created_at`, `updated_at` | Audit timestamp |

Rules:

- User hanya dapat mengubah display name miliknya.
- User tidak dapat mengubah role sendiri.
- MODERATOR hanya di-set melalui trusted admin operation.

## 7.2 Table `item_posts`

| Column | Fungsi |
|---|---|
| `id` | UUID primary key |
| `owner_id` | Pembuat post |
| `post_type` | LOST atau FOUND |
| `status` | OPEN/RESERVED/RESOLVED/CLOSED/REMOVED |
| `title` | Judul singkat |
| `category` | ELECTRONICS, DOCUMENT, ACCESSORY, CLOTHING, dll. |
| `public_description` | Informasi yang aman ditampilkan |
| `verification_question` | Nullable; disarankan untuk FOUND |
| `event_date` | Tanggal hilang/ditemukan |
| `general_area` | Area umum, bukan exact coordinates |
| `image_path` | Nullable Storage object path |
| `resolved_at`, `closed_at`, `removed_at` | Status timestamps |
| `created_at`, `updated_at` | Audit timestamps |

Indexes:

- status + created_at;
- post_type + category;
- event_date;
- full-text index untuk title/public description;
- owner_id.

## 7.3 Table `case_responses`

| Column | Fungsi |
|---|---|
| `id` | UUID primary key |
| `post_id` | Related post |
| `responder_id` | Pengirim response |
| `response_type` | OWNERSHIP_CLAIM atau POSSIBLE_MATCH |
| `status` | PENDING/ACCEPTED/REJECTED/WITHDRAWN/COMPLETED |
| `evidence_text` | Bukti privat untuk owner |
| `related_post_id` | Optional FOUND/LOST matching post |
| `handover_note` | Nullable dan privat |
| `reviewed_at`, `completed_at` | Workflow timestamps |
| `created_at`, `updated_at` | Audit timestamps |

Constraints:

- Owner post tidak dapat merespons post sendiri.
- Satu active response per user per post.
- Hanya satu accepted response per post.
- Response type harus sesuai post type.

## 7.4 Table `post_reports`

| Column | Fungsi |
|---|---|
| `id` | UUID primary key |
| `post_id` | Reported post |
| `reporter_id` | Pelapor |
| `reason` | SPAM, FRAUD, PERSONAL_DATA, INAPPROPRIATE, OTHER |
| `note` | Optional private note |
| `status` | OPEN/DISMISSED/ACTIONED |
| `reviewed_by`, `reviewed_at` | Moderator audit |
| `created_at` | Report time |

## 7.5 Table `audit_events`

| Column | Fungsi |
|---|---|
| `id` | Bigint/UUID primary key |
| `entity_type`, `entity_id` | Post/response/report reference |
| `actor_id` | User/moderator yang melakukan aksi |
| `event_type` | POST_CREATED, RESPONSE_ACCEPTED, POST_RESOLVED, dll. |
| `metadata` | JSONB tanpa raw secret/evidence |
| `created_at` | Event timestamp |

## 7.6 Optional reference table `categories`

Gunakan reference table jika category ingin dikelola tanpa redeploy. Untuk MVP, fixed enum/check constraint juga cukup.

---

# 8. Supabase Storage Design

## 8.1 Bucket

- Bucket: `item-images`.
- Maksimum satu image per post.
- Accepted formats: JPEG, PNG, atau WebP.
- Frontend mengubah image menjadi compressed WebP/JPEG jika memungkinkan.
- Target ukuran setelah compression: maksimal sekitar 1 MB.
- Object path: `{owner_id}/{post_id}/{generated_filename}`.

## 8.2 Privacy rules

- Gambar item dianggap public jika ditampilkan pada listing.
- UI harus memperingatkan user agar tidak mengunggah kartu identitas, alamat, wajah, nomor telepon, atau serial number lengkap.
- Hapus EXIF/location metadata sebelum upload.
- Owner dapat upload/delete image miliknya selama post belum REMOVED.
- Moderator dapat menghapus image untuk policy enforcement.
- Orphan file harus dapat dideteksi dan dibersihkan.
- Image path disimpan di database; jangan menyimpan binary di PostgreSQL.

Jika tim tidak dapat membuat policy Storage dengan aman, luncurkan MVP tanpa foto terlebih dahulu. Keamanan lebih penting daripada visual tambahan.

---

# 9. Backend Operations / RPC

| Operation | Actor | Fungsi |
|---|---|---|
| `create_item_post` | Member | Membuat LOST/FOUND post dengan ownership benar |
| `update_item_post` | Owner | Mengubah editable fields selama status memungkinkan |
| `close_item_post` | Owner | OPEN → CLOSED |
| `create_case_response` | Member | Membuat type response sesuai post type |
| `withdraw_case_response` | Responder | PENDING → WITHDRAWN |
| `accept_case_response` | Post owner | Atomic accept + reject others + reserve post |
| `reject_case_response` | Post owner | PENDING → REJECTED |
| `set_handover_note` | Post owner | Menyimpan note privat untuk accepted user |
| `resolve_item_post` | Post owner | ACCEPTED → COMPLETED dan post → RESOLVED |
| `report_item_post` | Member | Membuat report tanpa duplikasi open report |
| `moderate_item_post` | Moderator | Dismiss report atau remove post dengan reason |
| `search_public_posts` | Public | Search hanya public fields/status |
| `get_owner_dashboard` | Owner | Post/response summary milik sendiri |

### Mengapa acceptance memakai RPC transaction

Dua claim dapat dibuka bersamaan. Jika acceptance dilakukan melalui beberapa browser updates terpisah, dua response dapat sama-sama diterima. `accept_case_response` harus mengunci post, memvalidasi owner/status, menerima satu response, menolak response lain, dan mengubah post menjadi RESERVED dalam satu database transaction.

---

# 10. Row Level Security Matrix

| Resource | Guest/anonymous | Member | Post owner | Moderator |
|---|---|---|---|---|
| Public OPEN/RESERVED post fields | Read | Read | Read | Read |
| CLOSED/REMOVED private detail | No | No | Own only | Read |
| Create post | No | Yes | Yes | Yes |
| Update/delete post | No | No | Own only | Moderate only |
| Public image | Read | Read | Read/write own | Remove |
| Response evidence | No | Own response only | Responses to own post | Read for moderation |
| Create response | No | Yes if eligible | Cannot respond to own post | Same as member |
| Accept/reject response | No | No | Own post only | No unless policy explicitly allows |
| Handover note | No | Accepted responder only | Own post only | Read only if moderation requires |
| Report | No | Create/read own | Create/read own | Review all |
| Role change | No | No | No | Trusted admin only |

Security principles:

- Aktifkan RLS pada seluruh user-facing tables.
- Frontend boleh memakai Supabase anon key karena RLS membatasi data.
- **Service role key dilarang berada di browser, Vite variable, repository, atau screenshot.**
- Function dengan `SECURITY DEFINER` harus memiliki fixed `search_path`, validated input, dan minimum grants.
- Jangan hanya mengandalkan tombol yang disembunyikan di UI; database tetap harus menolak unauthorized request.
- Bukti kepemilikan dan handover note tidak masuk public views atau Realtime publication.

Supabase mendasarkan authorization granular pada PostgreSQL RLS; lihat [Supabase RLS documentation](https://supabase.com/docs/guides/auth/row-level-security).

---

# 11. Search Strategy

MVP tidak memerlukan Elasticsearch/Algolia.

Gunakan PostgreSQL untuk:

- case-insensitive keyword search;
- full-text search pada title dan public description;
- filter type;
- filter category;
- filter general area;
- filter date range;
- filter OPEN/RESERVED status;
- sorting terbaru atau paling relevan.

Search result tidak boleh menampilkan:

- evidence text;
- handover note;
- reporter identity;
- private email;
- removed content;
- complete serial number/private verification detail.

---

# 12. Environment dan Deployment Strategy

| Environment | Supabase | Vercel | Tujuan |
|---|---|---|---|
| Local | Supabase CLI + Docker atau mock data | Vite localhost | Development |
| Staging | `temukembali-staging` | Vercel Preview/Staging | Integration dan QA |
| Production | `temukembali-production` | Vercel Production | Public release |

Frontend environment variables:

- `VITE_SUPABASE_URL`;
- `VITE_SUPABASE_ANON_KEY`;
- `VITE_APP_ENV`;
- `VITE_MAX_IMAGE_MB`.

Rules:

- `.env` tidak masuk Git.
- Sediakan `.env.example` tanpa secret.
- Staging key tidak digunakan pada production.
- Service role key tidak pernah memiliki prefix `VITE_`.
- Database schema selalu dibuat melalui versioned migration.
- Migration yang sudah diterapkan tidak diedit; buat migration baru.

---

# 13. Pembagian Peran Tim

Baseline untuk lima orang dan dapat disesuaikan.

| Role | Tanggung jawab utama | Deliverable |
|---|---|---|
| Product Manager / UI-UX | Requirement, flow, Figma/Penpot, usability, moderation policy | Scope dan validated design |
| Frontend A — Public & Search | Landing, browse, filters, post detail, responsive UI | Public discovery flow |
| Frontend B — Member Workflow | Auth, create/edit post, responses, owner dashboard | Member lifecycle flow |
| Backend / Data Engineer | PostgreSQL, migrations, RLS, RPC, search, Storage policy | Secure cloud backend |
| Cloud / DevOps / QA | GitHub, CI, Vercel, environments, test plan, release | Repeatable quality deployment |

Adaptasi:

- **3 anggota:** Product+Frontend Public; Frontend Member+QA; Backend+Cloud.
- **4 anggota:** Product/UX; Frontend; Backend; Cloud/QA.
- **6+ anggota:** pisahkan QA, moderator dashboard, dan UI Designer.

Ownership rules:

- Backend owner wajib review migration, RLS, RPC, dan Storage policy.
- Cloud owner wajib review environment/deployment change.
- UI/UX owner menyetujui shared component behavior.
- Feature owner bertanggung jawab terhadap tests dan documentation feature-nya.

---

# 14. Timeline Enam Minggu

| Minggu | Fokus | Exit gate |
|---:|---|---|
| 1 | Requirement, policy, user flow, Figma, ERD, cloud accounts | Scope dan schema contract disetujui |
| 2 | Repository, CI, Auth, database/RLS, public browse | Login dan seeded posts tampil di staging |
| 3 | Create LOST/FOUND, image upload, search/filter | User dapat publish dan menemukan post |
| 4 | Response, atomic acceptance, owner dashboard, Realtime | Claim/match sampai RESERVED bekerja |
| 5 | Resolution, moderation, E2E, security, accessibility | P0/P1 nol; core workflow lulus |
| 6 | Production deployment, usability fixes, documentation, demo | Public URL dan final demo siap |

Jika tersedia delapan minggu:

- Minggu 7: beta testing dan feedback.
- Minggu 8: performance, UX polish, dan presentation.

Jangan menambahkan chat, maps, atau AI pada minggu tambahan.

---

# 15. Actionable Workflow — Trello/Notion Ready

## Phase 0 — Initiation

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| INI-01 | Product | Tulis problem statement dan target komunitas | Tim menyetujui user dan masalah |
| INI-02 | Product | Tentukan pilot scope, misalnya satu kampus | Scope tidak ambigu |
| INI-03 | Product | Wawancarai 3–5 calon pengguna | Pain points terdokumentasi |
| INI-04 | Semua | Kunci MUST/SHOULD/WON'T | Tidak ada scope conflict |
| INI-05 | Product | Tulis content dan moderation policy | Prohibited content jelas |
| INI-06 | Product | Definisikan LOST/FOUND terminology | Seluruh UI memakai istilah sama |
| INI-07 | Cloud | Buat GitHub repository/board | Semua anggota memiliki access |
| INI-08 | Cloud | Buat Supabase staging | Project siap |
| INI-09 | Cloud | Buat Vercel project | Empty preview berhasil |
| INI-10 | Backend | Draft ERD, RLS matrix, dan RPC list | Frontend memahami contract |

## Phase 1 — UX Design

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| UX-01 | Product/UX | Buat public browse/search flow | Guest dapat menemukan post |
| UX-02 | Product/UX | Buat create LOST flow | Required fields jelas |
| UX-03 | Product/UX | Buat create FOUND flow | Verification question jelas |
| UX-04 | Product/UX | Buat claim/match response flow | Private evidence dipahami user |
| UX-05 | Product/UX | Buat owner review/handover flow | Accept/reject/resolve jelas |
| UX-06 | Product/UX | Buat moderator flow | Report queue dapat ditangani |
| UX-07 | Product/UX | Desain loading/empty/error/offline states | Tidak hanya happy path |
| UX-08 | Product/UX | Buat mobile-first prototype | Flow dapat diklik |
| UX-09 | Product/UX | Uji prototype pada 3–5 user | Temuan tercatat |
| UX-10 | Product/UX | Freeze design MVP v1 | Perubahan baru menjadi backlog |

## Phase 2 — Project, Git, dan CI Setup

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| SET-01 | Frontend | Scaffold React + TypeScript + Vite | Local build berjalan |
| SET-02 | Frontend | Tambahkan Tailwind, Router, Query, Form, Zod | Providers terpasang |
| SET-03 | Frontend | Buat feature-based folder structure | Ownership jelas |
| SET-04 | Cloud | Tambahkan `.env.example` | Tidak mengandung secret |
| SET-05 | Cloud | Protect `main` | Direct push ditolak |
| SET-06 | Cloud | Buat PR dan issue templates | Acceptance/test checklist tersedia |
| SET-07 | Cloud | Setup GitHub Actions | Lint, test, build lulus |
| SET-08 | Backend | Setup Supabase migrations folder | Schema reproducible |
| SET-09 | Semua | Tulis local setup README | Clean clone dapat dijalankan |
| SET-10 | Cloud | Hubungkan Vercel preview ke GitHub | PR menghasilkan URL preview |

Suggested repository structure:

```text
src/
  app/
  components/
  features/
    auth/
    public-search/
    item-post/
    case-response/
    owner-dashboard/
    moderation/
  lib/
    supabase/
    validation/
    image/
  pages/
  styles/
supabase/
  migrations/
  seed.sql
tests/
  e2e/
docs/
```

## Phase 3 — Backend Foundation

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| BE-01 | Backend | Buat `profiles` migration/RLS | Role self-escalation ditolak |
| BE-02 | Backend | Buat `item_posts` migration | Constraints/indexes aktif |
| BE-03 | Backend | Buat `case_responses` migration | Unique accepted rule aktif |
| BE-04 | Backend | Buat `post_reports` migration | Duplicate open report ditolak |
| BE-05 | Backend | Buat `audit_events` migration | Workflow event tercatat |
| BE-06 | Backend | Buat full-text search index/function | Keyword search bekerja |
| BE-07 | Backend | Buat public sanitized query/view | Private fields tidak muncul |
| BE-08 | Backend | Tulis owner/member RLS policies | Cross-user mutation ditolak |
| BE-09 | Backend | Buat Storage bucket/policies | User hanya menulis folder sendiri |
| BE-10 | Backend | Buat `create_case_response` RPC | Type/status checks aktif |
| BE-11 | Backend | Buat atomic `accept_case_response` RPC | Hanya satu accepted response |
| BE-12 | Backend | Buat reject/withdraw RPC | State transition valid |
| BE-13 | Backend | Buat handover/resolve RPC | Private note dan resolution aman |
| BE-14 | Backend | Buat report/moderate RPC | Moderator action auditable |
| BE-15 | Backend | Enable Realtime pada safe resources | Private evidence tidak disiarkan |
| BE-16 | Backend | Buat sanitized seed data | Staging siap demo |

## Phase 4 — Public Frontend

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| FE-P-01 | Frontend A | Buat landing page | Value dan CTA jelas |
| FE-P-02 | Frontend A | Buat public post list | OPEN/RESERVED posts tampil |
| FE-P-03 | Frontend A | Buat keyword search | Query tervalidasi/debounced |
| FE-P-04 | Frontend A | Buat type/category/area/date filters | URL state dapat dibagikan |
| FE-P-05 | Frontend A | Buat post card | Type/status/date/area jelas |
| FE-P-06 | Frontend A | Buat post detail | Tidak menampilkan private fields |
| FE-P-07 | Frontend A | Buat pagination/load-more | Tidak fetch seluruh database |
| FE-P-08 | Frontend A | Buat empty/error/loading states | Semua state jelas |
| FE-P-09 | Frontend A | Responsive and accessibility pass | Keyboard/mobile usable |
| FE-P-10 | QA | Public browse E2E | Search/filter/detail lulus |

## Phase 5 — Authentication dan Post Management

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| FE-M-01 | Frontend B | Implement register/login/logout/reset | Session bekerja |
| FE-M-02 | Frontend B | Buat protected member routes | Guest diarahkan dengan benar |
| FE-M-03 | Frontend B | Buat LOST post form | Validation dan save lulus |
| FE-M-04 | Frontend B | Buat FOUND post form | Verification question tersedia |
| FE-M-05 | Frontend B | Implement image select/preview | Format/size dicek |
| FE-M-06 | Frontend B | Strip EXIF/compress/upload image | File sesuai path dan limit |
| FE-M-07 | Frontend B | Buat My Posts dashboard | Own posts tampil |
| FE-M-08 | Frontend B | Implement edit/close post | Owner-only action lulus |
| FE-M-09 | Frontend B | Implement delete image/cleanup | Tidak meninggalkan obvious orphan |
| FE-M-10 | QA | Create/manage post E2E | LOST dan FOUND flow lulus |

## Phase 6 — Response, Handover, dan Resolution

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| RESP-01 | Frontend B | Buat ownership claim form | FOUND response valid |
| RESP-02 | Frontend B | Buat possible-match form | LOST response valid |
| RESP-03 | Frontend B | Buat My Responses page | Responder melihat status sendiri |
| RESP-04 | Frontend B | Buat owner pending-responses page | Owner melihat private evidence |
| RESP-05 | Frontend B | Implement accept/reject controls | Atomic RPC dipakai |
| RESP-06 | Frontend B | Implement withdraw | Hanya pending own response |
| RESP-07 | Frontend B | Implement handover note | Hanya accepted pair melihat |
| RESP-08 | Frontend B | Implement resolve action | Post/response selesai bersama |
| RESP-09 | Frontend A | Add Realtime status update | Status berubah tanpa refresh |
| RESP-10 | QA | Multi-user response E2E | Owner/responder flow lulus |

## Phase 7 — Moderation

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| MOD-01 | Frontend | Tambahkan Report button/form | Member dapat report |
| MOD-02 | Backend | Pastikan report data privat | Public query tidak mengekspos report |
| MOD-03 | Frontend | Buat moderator route guard | Member biasa ditolak |
| MOD-04 | Frontend | Buat report queue | OPEN reports tampil |
| MOD-05 | Frontend | Implement dismiss/remove | Reason wajib |
| MOD-06 | Backend | Audit moderation actions | Actor/time/reason tercatat |
| MOD-07 | QA | Role escalation negative test | User tidak dapat jadi moderator |
| MOD-08 | QA | Removed-content tests | Post/image tidak tampil publik |

## Phase 8 — Testing dan Quality

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| QA-01 | QA | Buat browser/device matrix | Mobile dan desktop tercakup |
| QA-02 | Semua | Unit tests untuk validation/state | Critical branches lulus |
| QA-03 | QA | Component tests untuk forms | Errors dan submits lulus |
| QA-04 | QA | Public search E2E | Browse/filter/detail lulus |
| QA-05 | QA | Member lifecycle E2E | Create/respond/accept/resolve lulus |
| QA-06 | Backend | RLS negative test suite | Unauthorized reads/writes gagal |
| QA-07 | Backend | Concurrent acceptance test | Tidak ada dua accepted claims |
| QA-08 | Backend | Storage policy tests | Cross-user delete/upload gagal |
| QA-09 | Cloud | Secret scan | Tidak ada credentials di Git/build |
| QA-10 | Frontend | Accessibility checks | Focus/labels/contrast/keyboard baik |
| QA-11 | Frontend | Image edge cases | Large/wrong/corrupt file tertangani |
| QA-12 | QA | Realtime reconnect test | Fallback/refetch bekerja |
| QA-13 | Semua | Bug bash | P0/P1 nol |
| QA-14 | Product | Usability test dengan 5 user | Findings ditriase |
| QA-15 | Cloud | Quota review | Tetap dalam Free Tier |

Severity:

- **P0:** security/data loss atau aplikasi tidak dapat digunakan.
- **P1:** core flow gagal tanpa workaround.
- **P2:** non-core bug dengan workaround.
- **P3:** cosmetic/polish.

Production release dilarang jika masih ada P0 atau P1.

## Phase 9 — Deployment

| ID | Owner | Task | Selesai jika |
|---|---|---|---|
| DEP-01 | Backend | Apply versioned migrations ke staging | Schema clean |
| DEP-02 | Cloud | Set staging env vars | Preview memakai staging |
| DEP-03 | Cloud | Deploy staging | HTTPS URL tersedia |
| DEP-04 | QA | Staging smoke/security test | Core flows lulus |
| DEP-05 | Product | Jalankan beta feedback | Feedback terdokumentasi |
| DEP-06 | Cloud | Buat production Supabase project | Access aman |
| DEP-07 | Backend | Apply exact production migrations | Schema sama dengan staging |
| DEP-08 | Backend | Verifikasi production RLS/Storage/RPC | Negative tests lulus |
| DEP-09 | Cloud | Set production Vercel env vars | Tidak memakai staging key |
| DEP-10 | Cloud | Deploy from protected `main` | Public URL tersedia |
| DEP-11 | QA | Production smoke test | Core workflows lulus |
| DEP-12 | Cloud | Dokumentasikan rollback | Tim dapat restore deployment |
| DEP-13 | Product | Publish privacy/content policy | Public pages tersedia |
| DEP-14 | Semua | Freeze/tag release | Version final dapat ditelusuri |

---

# 16. Git dan Collaboration Workflow

## 16.1 Branch strategy

- `main`: protected dan selalu deployable.
- `feature/TK-123-public-search`.
- `fix/TK-234-claim-permission`.
- `chore/TK-345-upgrade-vite`.

Rules:

1. Tidak ada direct push ke `main`.
2. Satu task card = satu short-lived branch.
3. Pull request idealnya selesai dalam 1–3 hari.
4. Minimal satu reviewer.
5. Backend owner wajib review migration/RLS/RPC/Storage policy.
6. Cloud owner wajib review CI/environment/deployment.
7. Required checks: lint, unit test, dan build.
8. Squash merge.
9. Hapus branch setelah merge.
10. Jangan commit `.env`, database password, service role key, atau build output.
11. Migration yang sudah diterapkan tidak boleh diedit.
12. Hindari formatting seluruh codebase dalam feature PR.

## 16.2 CI/CD flow

1. Developer membuka Pull Request.
2. GitHub Actions menjalankan lint, test, dan production build.
3. Vercel menghasilkan preview URL.
4. Reviewer menguji acceptance criteria di preview.
5. PR di-merge setelah checks dan review lulus.
6. Vercel deploy `main` ke production.
7. QA menjalankan smoke test.
8. Jika gagal, rollback Vercel deployment dan buat fix PR.

GitHub Actions gratis untuk standard hosted runners pada public repositories. Private repository memiliki included quota menurut plan; lihat [GitHub Actions Billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions).

---

# 17. Zero-Cost Guardrails

1. Gunakan Vercel Hobby hanya untuk proyek mahasiswa nonkomersial.
2. Gunakan maksimal dua Supabase Free projects.
3. Satu post maksimal satu compressed image.
4. Hindari raw image lebih dari target size.
5. Tidak memakai SMS, WhatsApp API, paid email provider, maps, atau AI API.
6. Tidak membeli custom domain untuk tugas.
7. Batasi pagination dan jangan fetch semua rows.
8. Batasi Realtime hanya pada tables/events yang diperlukan.
9. Arsipkan atau hapus stale demo data dan orphan images.
10. Periksa database, storage, bandwidth, auth, dan Realtime usage setiap minggu.
11. Jangan mengaktifkan paid upgrade/spend tanpa persetujuan tim.
12. Siapkan schema export dan sanitized seed data sebagai recovery.

Vercel Hobby memiliki usage/fair-use limits dan diperuntukkan bagi personal noncommercial use. Lihat [Vercel Hobby Plan](https://vercel.com/docs/plans/hobby) serta [Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines).

---

# 18. Definition of Done

## Functional

- [ ] Guest dapat browse, search, filter, dan membuka detail.
- [ ] Member dapat membuat LOST dan FOUND post.
- [ ] Image upload mengikuti format/path/size rules.
- [ ] FOUND post menerima ownership claim.
- [ ] LOST post menerima possible-match response.
- [ ] Evidence hanya terlihat pihak berwenang.
- [ ] Acceptance hanya menghasilkan satu accepted response.
- [ ] Handover note hanya terlihat owner dan accepted responder.
- [ ] Post dapat selesai sebagai RESOLVED.
- [ ] Member dapat report dan moderator dapat menindak.
- [ ] Removed content tidak tampil publik.

## Cloud dan security

- [ ] Auth, PostgreSQL, Storage, RLS, RPC, dan Realtime berjalan di Supabase.
- [ ] Staging dan production terpisah.
- [ ] Migrations reproducible dari clean environment.
- [ ] Cross-user RLS tests gagal sebagaimana mestinya.
- [ ] Service role key tidak ada di frontend/Git.
- [ ] GitHub Actions lulus sebelum merge.
- [ ] Vercel production deployment berasal dari protected `main`.
- [ ] Rollback terdokumentasi.
- [ ] Usage berada dalam Free Tier.

## UX dan project readiness

- [ ] Mobile dan desktop responsive.
- [ ] Loading, empty, error, offline, unauthorized, dan removed states tersedia.
- [ ] Keyboard navigation, focus, label, dan contrast diuji.
- [ ] Privacy policy dan community/content rules tersedia.
- [ ] README, ERD, architecture diagram, RLS matrix, dan deployment guide lengkap.
- [ ] Tidak ada P0/P1 issue.
- [ ] Public demo URL aktif.

---

# 19. Demo Akhir 5–7 Menit

1. Jelaskan masalah informasi lost-and-found yang tersebar.
2. Tunjukkan public search dan filters.
3. User A login dan membuat FOUND post.
4. Tunjukkan image compression dan public-safe fields.
5. User B dari browser lain mengirim ownership claim.
6. Tunjukkan bahwa evidence tidak terlihat publik.
7. User A menerima claim.
8. Tunjukkan post menjadi RESERVED dan claim lain tertolak.
9. User A menambahkan handover note dan menandai RESOLVED.
10. Tunjukkan report/moderator flow singkat.
11. Tunjukkan Supabase Auth, PostgreSQL, Storage, RLS, dan Realtime.
12. Tunjukkan GitHub Actions dan Vercel production deployment.
13. Tutup dengan architecture diagram dan kontribusi tiap anggota.

---

# 20. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| False ownership claim | Private evidence, verification question, owner approval, no automatic verification |
| Data pribadi muncul di post | UX warning, moderation, public/private field separation |
| Image memuat GPS/EXIF | Strip metadata client-side dan size/type validation |
| User membaca evidence orang lain | RLS dan negative tests |
| Dua response diterima bersamaan | Atomic acceptance RPC dan unique accepted constraint |
| Moderator role diambil user | Role tidak self-editable; trusted assignment only |
| Storage quota habis | Satu compressed image, orphan cleanup, weekly quota check |
| Realtime terputus | Reconnect dan periodic refetch fallback |
| Supabase project pause | Restore sebelum demo dan lakukan smoke test lebih awal |
| Scope membesar ke chat/maps/AI | WON'T list dan feature freeze akhir minggu 4 |
| Production deployment gagal | Preview test, rollback plan, dan backup demo recording |
| Free Tier berubah | Review provider terms sebelum deployment |

---

# 21. Referensi Resmi

- [Supabase Pricing](https://supabase.com/pricing)
- [Supabase Billing and Free Projects](https://supabase.com/docs/guides/platform/org-based-billing)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase Realtime Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)
- [Supabase Spend Cap](https://supabase.com/docs/guides/platform/spend-cap)
- [Vercel Hobby Plan](https://vercel.com/docs/plans/hobby)
- [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- [GitHub Actions Billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

> **Compliance note:** informasi provider telah diparafrasekan. Verifikasi quota, inactivity policy, fair-use terms, dan pricing pada hari deployment karena Free Tier dapat berubah.
