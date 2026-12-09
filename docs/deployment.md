# Deployment TemuKembali

## 1. Staging

1. Buat project Supabase `temukembali-staging`.
2. Simpan database password dan project ref di password manager tim.
3. Hubungkan CLI dan dorong migrasi:

   ```bash
   npx supabase login
   npx supabase link --project-ref <staging-ref>
   npx supabase db push
   ```

4. Jalankan seed sanitized hanya jika perlu demo: `npx supabase db execute --file supabase/seed.sql`.
5. Buat Vercel project, hubungkan repo GitHub.
6. Set environment variables (Preview + Development):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (publishable/anon, bukan secret)
   - `VITE_APP_ENV=staging`
   - `VITE_MAX_IMAGE_MB=1`
7. Pastikan `main` protected, required checks: lint, typecheck, test, build.
8. Uji alur inti di preview URL dengan dua akun berbeda browser.

## 2. Production

1. Buat project Supabase `temukembali-production` (slot Free Tier kedua).
2. `npx supabase link --project-ref <production-ref>` lalu `npx supabase db push`.
3. Verifikasi RLS/RPC/Storage dengan negative test manual (lihat daftar di README).
4. Set env production di Vercel dengan key production (jangan memakai key staging).
5. Deploy dari `main`. Aktifkan domain default Vercel; custom domain tidak diperlukan untuk tugas.
6. Aktifkan konfirmasi email dan atur redirect URL ke domain production.
7. Catat versi release (`git tag`).

## 3. Rollback

- **Frontend:** Vercel → Deployments → pilih deployment stabil terakhir → Promote to Production.
- **Database:** migrasi yang sudah diterapkan tidak diedit. Buat migrasi baru untuk memperbaiki (forward-only). Untuk insiden besar, restore dari backup harian Supabase.
- **Storage:** object yang terhapus tidak dapat dipulihkan; simpan backup demo images di repo privat bila diperlukan.

## 4. Checklist sebelum demo

- [ ] `npm run lint`, `typecheck`, `test`, `build` lulus.
- [ ] Migrasi reproducible: `npx supabase db reset` pada clone bersih.
- [ ] Anon tidak bisa membaca `case_responses` atau `audit_events`.
- [ ] Member tidak bisa mendorong role sendiri.
- [ ] Dua response tidak bisa sama-sama ACCEPTED (uji dua tab).
- [ ] Post RESOLVED/REMOVED tidak tampil di `public_posts`.
- [ ] Service role key tidak ada di build/repo: `git grep -i service_role`.
- [ ] Kuota Supabase/Vercel masih di Free Tier.
- [ ] Rekaman demo cadangan tersedia.

## 5. Catatan Free Tier

- Supabase Free: dua active projects; project idle dapat dipause. Lakukan smoke test lebih awal pada hari demo.
- Vercel Hobby: hanya untuk personal/nonkomersial, ada fair-use limit.
- Batasi satu foto terkompresi per post dan pagination 12 item untuk menghemat storage/bandwidth.