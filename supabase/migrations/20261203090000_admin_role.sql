-- Role ADMIN untuk petugas Pos Lost & Found kampus.
-- Nilai enum ditambahkan di migrasi terpisah agar bisa dipakai migrasi berikutnya.

alter type public.user_role add value if not exists 'ADMIN';