-- Custody fisik barang temuan di Pos Lost & Found.
-- Admin adalah petugas pos, terpisah dari moderator yang menangani report konten.
-- Bukti klaim tetap privat: admin hanya melihat data logistik dan handover note.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'ADMIN'
  );
$$;

create table if not exists public.post_custody (
  post_id uuid primary key references public.item_posts (id) on delete cascade,
  received_by uuid not null references public.profiles (id),
  storage_code text not null,
  received_at timestamptz not null default now(),
  handed_over_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint post_custody_code_check check (char_length(btrim(storage_code)) between 1 and 40)
);

drop trigger if exists post_custody_set_updated_at on public.post_custody;
create trigger post_custody_set_updated_at
before update on public.post_custody
for each row execute function public.set_updated_at();

alter table public.post_custody enable row level security;

drop policy if exists post_custody_read_owner_or_admin on public.post_custody;
create policy post_custody_read_owner_or_admin
  on public.post_custody for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.item_posts p
      where p.id = post_custody.post_id and p.owner_id = auth.uid()
    )
  );

revoke all on public.post_custody from anon, authenticated;
grant select on public.post_custody to authenticated;

-- Catat atau pindahkan barang ke kode simpan tertentu. Idempoten per post.
create or replace function public.record_post_custody(p_post_id uuid, p_storage_code text)
returns public.post_custody
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_post public.item_posts;
  v_code text := btrim(coalesce(p_storage_code, ''));
  v_row public.post_custody;
begin
  if not public.is_admin() then
    raise exception 'Hanya petugas Pos Lost & Found yang dapat mencatat penerimaan'
      using errcode = '42501';
  end if;

  select * into v_post from public.item_posts where id = p_post_id;
  if not found then
    raise exception 'Post tidak ditemukan' using errcode = '22000';
  end if;
  if v_post.post_type <> 'FOUND' then
    raise exception 'Pencatatan pos hanya untuk post FOUND' using errcode = '22000';
  end if;
  if v_post.status not in ('OPEN', 'RESERVED') then
    raise exception 'Post sudah final dan tidak dapat dicatat di pos' using errcode = '22000';
  end if;
  if char_length(v_code) < 1 or char_length(v_code) > 40 then
    raise exception 'Kode simpan harus 1 sampai 40 karakter' using errcode = '22000';
  end if;

  insert into public.post_custody (post_id, received_by, storage_code)
  values (p_post_id, auth.uid(), v_code)
  on conflict (post_id) do update
    set storage_code = excluded.storage_code,
        received_by = excluded.received_by
  returning * into v_row;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('post', p_post_id, auth.uid(), 'CUSTODY_RECEIVED', jsonb_build_object('storage_code', v_code));

  return v_row;
end;
$$;

-- Verifikasi serah-terima di pos. Hanya untuk post yang sudah RESERVED atau RESOLVED.
create or replace function public.mark_custody_handed_over(p_post_id uuid)
returns public.post_custody
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status public.post_status;
  v_row public.post_custody;
begin
  if not public.is_admin() then
    raise exception 'Hanya petugas Pos Lost & Found yang dapat mencatat serah-terima'
      using errcode = '42501';
  end if;

  select status into v_status from public.item_posts where id = p_post_id;
  if not found then
    raise exception 'Post tidak ditemukan' using errcode = '22000';
  end if;

  select * into v_row from public.post_custody where post_id = p_post_id for update;
  if not found then
    raise exception 'Barang belum dicatat di pos' using errcode = '22000';
  end if;
  if v_row.handed_over_at is not null then
    raise exception 'Serah-terima sudah tercatat' using errcode = '22000';
  end if;
  if v_status not in ('RESERVED', 'RESOLVED') then
    raise exception 'Serah-terima hanya untuk post yang sudah RESERVED atau RESOLVED'
      using errcode = '22000';
  end if;

  update public.post_custody
     set handed_over_at = now()
   where post_id = p_post_id
  returning * into v_row;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('post', p_post_id, auth.uid(), 'CUSTODY_HANDED_OVER', '{}'::jsonb);

  return v_row;
end;
$$;

-- Daftar kerja admin: hanya post FOUND, tanpa isi bukti klaim.
create or replace function public.list_custody_posts()
returns table (
  post_id uuid,
  title text,
  category public.post_category,
  status public.post_status,
  general_area text,
  event_date date,
  image_path text,
  owner_name text,
  responder_name text,
  handover_note text,
  storage_code text,
  received_at timestamptz,
  handed_over_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya petugas Pos Lost & Found yang dapat membuka daftar pos'
      using errcode = '42501';
  end if;

  return query
  select p.id,
         p.title,
         p.category,
         p.status,
         p.general_area,
         p.event_date,
         p.image_path,
         owner.display_name,
         responder.display_name,
         accepted.handover_note,
         custody.storage_code,
         custody.received_at,
         custody.handed_over_at
    from public.item_posts p
    join public.profiles owner on owner.id = p.owner_id
    left join lateral (
      select cr.handover_note, cr.responder_id
        from public.case_responses cr
       where cr.post_id = p.id
         and cr.status in ('ACCEPTED', 'COMPLETED')
       order by cr.reviewed_at desc nulls last, cr.created_at desc
       limit 1
    ) accepted on true
    left join public.profiles responder on responder.id = accepted.responder_id
    left join public.post_custody custody on custody.post_id = p.id
   where p.post_type = 'FOUND'
     and p.status <> 'REMOVED'
   order by (custody.post_id is not null) asc,
            custody.received_at desc nulls last,
            p.created_at desc;
end;
$$;

revoke all on function public.record_post_custody(uuid, text) from public, anon;
revoke all on function public.mark_custody_handed_over(uuid) from public, anon;
revoke all on function public.list_custody_posts() from public, anon;
grant execute on function public.record_post_custody(uuid, text) to authenticated;
grant execute on function public.mark_custody_handed_over(uuid) to authenticated;
grant execute on function public.list_custody_posts() to authenticated;