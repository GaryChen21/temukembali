# Arsitektur TemuKembali

## Diagram alur

```mermaid
flowchart LR
    G[Guest] --> W[React PWA]
    M[Member] --> W
    MOD[Moderator] --> W
    W --> AUTH[Supabase Auth]
    W --> API[PostgREST + RPC]
    W --> ST[Storage item-images]
    API --> DB[(PostgreSQL + RLS)]
    DB --> RT[Realtime]
    RT --> W
```

Semua akses data memakai anon/publishable key. Otorisasi sebenarnya ada di PostgreSQL (RLS + RPC), bukan di UI.

## ERD

```mermaid
erDiagram
    profiles ||--o{ item_posts : owns
    profiles ||--o{ case_responses : writes
    profiles ||--o{ post_reports : files
    profiles ||--o{ audit_events : acts
    item_posts ||--o{ case_responses : receives
    item_posts ||--o{ post_reports : reported
    item_posts ||--o{ audit_events : references

    profiles {
        uuid id PK
        text display_name
        user_role role
        timestamptz created_at
    }
    item_posts {
        uuid id PK
        uuid owner_id FK
        post_type post_type
        post_status status
        text title
        post_category category
        text public_description
        text verification_question
        date event_date
        text general_area
        text image_path
        tsvector search_vector
    }
    case_responses {
        uuid id PK
        uuid post_id FK
        uuid responder_id FK
        response_type response_type
        response_status status
        text evidence_text
        text handover_note
    }
    post_reports {
        uuid id PK
        uuid post_id FK
        uuid reporter_id FK
        report_reason reason
        report_status status
        text note
    }
    audit_events {
        bigint id PK
        text entity_type
        uuid entity_id
        uuid actor_id FK
        text event_type
        jsonb metadata
    }
```

## Alur inti

1. **Public browse:** `GET /rest/v1/rpc/search_public_posts` hanya membaca view `public_posts` (status OPEN/RESERVED), tanpa evidence/handover/report.
2. **Create post:** `create_item_post` menulis post + audit event dan memaksa `owner_id = auth.uid()`.
3. **Response:** `create_case_response` mengunci post, menolak self-response, menolak post non-OPEN, dan menentukan tipe response dari tipe post.
4. **Accept atomik:** `accept_case_response` mengunci post & response, memastikan caller owner, mengubah satu response menjadi ACCEPTED, menolak PENDING lain, dan post menjadi RESERVED dalam satu transaksi.
5. **Handover + resolve:** handover note hanya untuk response ACCEPTED; `resolve_item_post` mengubah response menjadi COMPLETED dan post menjadi RESOLVED.
6. **Moderasi:** `report_item_post` mencegah report OPEN ganda; `moderate_item_post` hanya untuk MODERATOR dan mewajibkan alasan yang masuk audit.

## Matriks RLS

| Resource | Anon | Member | Owner post | Moderator |
|---|---|---|---|---|
| Post OPEN/RESERVED (field publik) | Baca | Baca | Baca | Baca |
| Post CLOSED/RESOLVED/REMOVED | Tidak | Tidak | Milik sendiri | Baca |
| Buat post | Tidak | Hanya via RPC | Hanya via RPC | Hanya via RPC |
| Ubah field post | Tidak | Tidak | Milik sendiri, OPEN/RESERVED | Via RPC moderasi |
| Evidence response | Tidak | Response sendiri | Response pada post sendiri | Baca |
| Handover note | Tidak | Milik sendiri (jika accepted) | Post sendiri | Baca |
| Buat response | Tidak | Via RPC, bukan post sendiri | Tidak | Sama seperti member |
| Accept/reject | Tidak | Tidak | Via RPC | Tidak |
| Report | Tidak | Buat/lihat sendiri | Buat/lihat sendiri | Semua |
| Audit event | Tidak | Tidak | Tidak | Baca |
| Ubah role | Tidak | Tidak | Tidak | Tidak (hanya operasi admin tepercaya) |

Tambahan teknis:

- `revoke all` lalu grant minimum pada tabel; update kolom terbatas untuk `profiles.display_name` dan field post yang editable.
- Unique index parsial: satu response aktif per user/post, satu accepted per post, satu report OPEN per user/post.
- Trigger melarang perubahan `owner_id`, perubahan tipe post, membuka post final, dan self role escalation.
- Semua fungsi `SECURITY DEFINER` memakai `set search_path = public, pg_temp` dan grant terbatas ke `authenticated` (search publik ke `anon`).

## Storage

- Bucket `item-images` (public read) dengan limit 1 MiB dan MIME `image/jpeg|png|webp`.
- Path `{owner_id}/{post_id}/{uuid}.jpg`; policy insert/update/delete memeriksa folder pertama = `auth.uid()`.
- Foto dikompresi dan di-re-encode di browser sebelum upload, sehingga EXIF/GPS hilang.