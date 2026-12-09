-- Sanitized demo data. Password semua akun demo: Password123!
-- Jalankan dengan: supabase db reset

do $$
declare
  v_ayu uuid := '11111111-1111-4111-8111-111111111111';
  v_bima uuid := '22222222-2222-4222-8222-222222222222';
  v_citra uuid := '33333333-3333-4333-8333-333333333333';
  v_admin uuid := '44444444-4444-4444-8444-444444444444';
  v_pass text := crypt('Password123!', gen_salt('bf'));
  v_user record;
begin
  for v_user in
    select * from (values
      (v_ayu, 'ayu@temukembali.test', 'Ayu Lestari'),
      (v_bima, 'bima@temukembali.test', 'Bima Saputra'),
      (v_citra, 'citra@temukembali.test', 'Citra Moderator'),
      (v_admin, 'poslf@temukembali.test', 'Dewi Pos L&F')
    ) as t(id, email, name)
  loop
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    )
    values (
      v_user.id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      v_user.email,
      v_pass,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('display_name', v_user.name),
      now(),
      now(),
      '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into auth.identities (
      id, provider_id, user_id, identity_data, provider,
      last_sign_in_at, created_at, updated_at
    )
    values (
      gen_random_uuid(),
      v_user.id::text,
      v_user.id,
      jsonb_build_object('sub', v_user.id::text, 'email', v_user.email, 'email_verified', true),
      'email',
      now(), now(), now()
    )
    on conflict (provider_id, provider) do nothing;

    insert into public.profiles (id, display_name)
    values (v_user.id, v_user.name)
    on conflict (id) do update set display_name = excluded.display_name;
  end loop;

  update public.profiles set role = 'MODERATOR' where id = v_citra;
  update public.profiles set role = 'ADMIN' where id = v_admin;
  update public.profiles set role = 'MEMBER' where id in (v_ayu, v_bima);

  insert into public.item_posts (
    id, owner_id, post_type, status, title, category, public_description,
    verification_question, event_date, general_area, created_at
  )
  values
    ('aaaaaaaa-0000-4000-8000-000000000001', v_bima, 'FOUND', 'OPEN',
     'Tumbler stainless hitam ditemukan di Gedung A',
     'ACCESSORY',
     'Tumbler stainless hitam tanpa tutup, ditemukan di meja lantai 2 Gedung A. Ada beberapa stiker di badannya.',
     'Sebutkan stiker unik yang ada di bagian bawah tumbler.',
     current_date - 1, 'Gedung A - Lantai 2', now() - interval '2 days'),

    ('aaaaaaaa-0000-4000-8000-000000000002', v_ayu, 'LOST', 'OPEN',
     'Dompet kulit cokelat berisi KTM hilang',
     'WALLET',
     'Dompet kulit cokelat ukuran sedang, berisi KTM dan kartu ATM. Terakhir terlihat di area kantin FEB.',
     null,
     current_date - 2, 'Kantin FEB', now() - interval '3 days'),

    ('aaaaaaaa-0000-4000-8000-000000000003', v_bima, 'FOUND', 'RESERVED',
     'Tas laptop hitam di Perpustakaan Lantai 3',
     'BAG',
     'Tas laptop hitam dengan tali bahu abu-abu, ditemukan di kursi dekat jendela Perpustakaan lantai 3.',
     'Apa isi kantong depan tas selain charger?',
     current_date - 4, 'Perpustakaan - Lantai 3', now() - interval '6 days'),

    ('aaaaaaaa-0000-4000-8000-000000000004', v_ayu, 'LOST', 'RESOLVED',
     'Earphone TWS putih hilang di lab',
     'ELECTRONICS',
     'Earphone TWS putih dengan case bulat. Terakhir dipakai di Lab Komputer 2.',
     null,
     current_date - 12, 'Lab Komputer 2', now() - interval '14 days'),

    ('aaaaaaaa-0000-4000-8000-000000000005', v_citra, 'FOUND', 'OPEN',
     'Kunci motor dengan gantungan kain',
     'KEY',
     'Kunci motor dengan gantungan kain batik, ditemukan di parkiran belakang gedung kuliah bersama.',
     'Warna dan motif gantungan kainnya apa?',
     current_date - 1, 'Parkiran Gedung C', now() - interval '30 hours'),

    ('aaaaaaaa-0000-4000-8000-000000000006', v_ayu, 'LOST', 'CLOSED',
     'Buku catatan biru hilang',
     'BOOK',
     'Buku catatan bersampul biru berisi catatan kuliah. Post ditutup karena sudah ditemukan sendiri.',
     null,
     current_date - 20, 'Ruang Kuliah 3.1', now() - interval '22 days')
  on conflict (id) do nothing;

  update public.item_posts set image_path = '/demo/tumbler.jpg'
   where id = 'aaaaaaaa-0000-4000-8000-000000000001';
  update public.item_posts set image_path = '/demo/wallet.jpg'
   where id = 'aaaaaaaa-0000-4000-8000-000000000002';
  update public.item_posts set image_path = '/demo/bag.jpg'
   where id = 'aaaaaaaa-0000-4000-8000-000000000003';
  update public.item_posts set image_path = '/demo/earbuds.jpg'
   where id = 'aaaaaaaa-0000-4000-8000-000000000004';
  update public.item_posts set image_path = '/demo/key.jpg'
   where id = 'aaaaaaaa-0000-4000-8000-000000000005';
  update public.item_posts set image_path = '/demo/notebook.jpg'
   where id = 'aaaaaaaa-0000-4000-8000-000000000006';

  insert into public.post_custody (post_id, received_by, storage_code, received_at)
  values ('aaaaaaaa-0000-4000-8000-000000000001', v_admin, 'POS-A / RAK-2', now() - interval '1 day')
  on conflict (post_id) do nothing;

  insert into public.case_responses (
    id, post_id, responder_id, response_type, status, evidence_text,
    handover_note, reviewed_at, completed_at, created_at
  )
  values
    ('bbbbbbbb-0000-4000-8000-000000000001',
     'aaaaaaaa-0000-4000-8000-000000000003', v_ayu, 'OWNERSHIP_CLAIM', 'ACCEPTED',
     'Di kantong depan ada kartu akses perpustakaan dan satu pulpen biru. Tali bahu ada jahitan yang lepas sedikit.',
     'Ambil di Pos Keamanan Gedung B antara pukul 15.00-17.00. Sebutkan nama Ayu.',
     now() - interval '5 days', null, now() - interval '5 days'),

    ('bbbbbbbb-0000-4000-8000-000000000002',
     'aaaaaaaa-0000-4000-8000-000000000003', v_citra, 'OWNERSHIP_CLAIM', 'REJECTED',
     'Sepertinya tas saya, warna hitam dan ada laptop di dalamnya.',
     null, now() - interval '5 days', null, now() - interval '5 days'),

    ('bbbbbbbb-0000-4000-8000-000000000003',
     'aaaaaaaa-0000-4000-8000-000000000004', v_bima, 'POSSIBLE_MATCH', 'COMPLETED',
     'Saya menemukan earphone TWS putih di Lab Komputer 2 tanggal itu. Case-nya ada goresan kecil di tutupnya.',
     'Sudah diserahkan di ruang BEM lantai 1.',
     now() - interval '11 days', now() - interval '10 days', now() - interval '12 days')
  on conflict (id) do nothing;

  update public.item_posts
     set resolved_at = now() - interval '10 days'
   where id = 'aaaaaaaa-0000-4000-8000-000000000004';

  insert into public.post_reports (id, post_id, reporter_id, reason, note, status, created_at)
  values (
    'cccccccc-0000-4000-8000-000000000001',
    'aaaaaaaa-0000-4000-8000-000000000005',
    v_bima,
    'SPAM',
    'Post berisi ajakan menghubungi nomor pribadi di luar platform.',
    'OPEN',
    now() - interval '6 hours'
  )
  on conflict (id) do nothing;
end;
$$;