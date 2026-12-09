-- RPC: semua transisi state yang sensitif dijalankan atomik di database.

-- ---------------------------------------------------------------------------
-- Create / update / close post
-- ---------------------------------------------------------------------------
create or replace function public.create_item_post(
  p_post_type public.post_type,
  p_title text,
  p_category public.post_category,
  p_public_description text,
  p_event_date date,
  p_general_area text,
  p_verification_question text default null,
  p_image_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Harus login untuk membuat post' using errcode = '42501';
  end if;
  if p_event_date > current_date then
    raise exception 'Tanggal kejadian tidak boleh di masa depan' using errcode = '22007';
  end if;
  if p_post_type = 'FOUND' and nullif(btrim(coalesce(p_verification_question, '')), '') is null then
    raise exception 'Post FOUND wajib memiliki pertanyaan verifikasi' using errcode = '23514';
  end if;

  insert into public.item_posts (
    owner_id, post_type, title, category, public_description,
    verification_question, event_date, general_area, image_path
  )
  values (
    v_uid,
    p_post_type,
    btrim(p_title),
    p_category,
    btrim(p_public_description),
    nullif(btrim(coalesce(p_verification_question, '')), ''),
    p_event_date,
    btrim(p_general_area),
    nullif(btrim(coalesce(p_image_path, '')), '')
  )
  returning id into v_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('item_post', v_id, v_uid, 'POST_CREATED',
          jsonb_build_object('post_type', p_post_type, 'status', 'OPEN'));

  return v_id;
end;
$$;

create or replace function public.update_item_post(
  p_post_id uuid,
  p_title text,
  p_category public.post_category,
  p_public_description text,
  p_event_date date,
  p_general_area text,
  p_verification_question text default null,
  p_image_path text default null,
  p_remove_image boolean default false
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.item_posts%rowtype;
begin
  select * into v_post from public.item_posts where id = p_post_id for update;
  if not found then
    raise exception 'Post tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_post.owner_id <> v_uid then
    raise exception 'Hanya owner yang dapat mengubah post' using errcode = '42501';
  end if;
  if v_post.status not in ('OPEN', 'RESERVED') then
    raise exception 'Post dengan status % tidak dapat diubah', v_post.status using errcode = '22000';
  end if;
  if p_event_date > current_date then
    raise exception 'Tanggal kejadian tidak boleh di masa depan' using errcode = '22007';
  end if;
  if v_post.post_type = 'FOUND' and nullif(btrim(coalesce(p_verification_question, '')), '') is null then
    raise exception 'Post FOUND wajib memiliki pertanyaan verifikasi' using errcode = '23514';
  end if;

  update public.item_posts set
    title = btrim(p_title),
    category = p_category,
    public_description = btrim(p_public_description),
    verification_question = nullif(btrim(coalesce(p_verification_question, '')), ''),
    event_date = p_event_date,
    general_area = btrim(p_general_area),
    image_path = case
      when p_remove_image then null
      else coalesce(nullif(btrim(coalesce(p_image_path, '')), ''), image_path)
    end
  where id = p_post_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('item_post', p_post_id, v_uid, 'POST_UPDATED', '{}'::jsonb);
end;
$$;

create or replace function public.close_item_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.item_posts%rowtype;
begin
  select * into v_post from public.item_posts where id = p_post_id for update;
  if not found then
    raise exception 'Post tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_post.owner_id <> v_uid then
    raise exception 'Hanya owner yang dapat menutup post' using errcode = '42501';
  end if;
  if v_post.status <> 'OPEN' then
    raise exception 'Hanya post OPEN yang dapat ditutup' using errcode = '22000';
  end if;

  update public.item_posts set status = 'CLOSED', closed_at = now() where id = p_post_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('item_post', p_post_id, v_uid, 'POST_CLOSED', '{}'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Responses
-- ---------------------------------------------------------------------------
create or replace function public.create_case_response(
  p_post_id uuid,
  p_evidence_text text,
  p_related_post_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.item_posts%rowtype;
  v_type public.response_type;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Harus login untuk merespons' using errcode = '42501';
  end if;

  select * into v_post from public.item_posts where id = p_post_id for update;
  if not found then
    raise exception 'Post tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_post.owner_id = v_uid then
    raise exception 'Tidak dapat merespons post milik sendiri' using errcode = '42501';
  end if;
  if v_post.status <> 'OPEN' then
    raise exception 'Post tidak menerima response baru' using errcode = '22000';
  end if;

  v_type := case when v_post.post_type = 'FOUND'
    then 'OWNERSHIP_CLAIM'::public.response_type
    else 'POSSIBLE_MATCH'::public.response_type
  end;

  begin
    insert into public.case_responses (post_id, responder_id, response_type, evidence_text, related_post_id)
    values (p_post_id, v_uid, v_type, btrim(p_evidence_text), p_related_post_id)
    returning id into v_id;
  exception
    when unique_violation then
      raise exception 'Satu pengguna hanya boleh memiliki satu response aktif per post'
        using errcode = '23505';
  end;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('case_response', v_id, v_uid, 'RESPONSE_CREATED',
          jsonb_build_object('post_id', p_post_id, 'response_type', v_type));

  return v_id;
end;
$$;

create or replace function public.withdraw_case_response(p_response_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_resp public.case_responses%rowtype;
begin
  select * into v_resp from public.case_responses where id = p_response_id for update;
  if not found then
    raise exception 'Response tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_resp.responder_id <> v_uid then
    raise exception 'Hanya responder yang dapat membatalkan response' using errcode = '42501';
  end if;
  if v_resp.status <> 'PENDING' then
    raise exception 'Hanya response PENDING yang dapat dibatalkan' using errcode = '22000';
  end if;

  update public.case_responses set status = 'WITHDRAWN' where id = p_response_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('case_response', p_response_id, v_uid, 'RESPONSE_WITHDRAWN', '{}'::jsonb);
end;
$$;

create or replace function public.accept_case_response(p_response_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_response_status public.response_status;
  v_post_id uuid;
  v_post_status public.post_status;
  v_owner_id uuid;
begin
  select r.status, r.post_id, p.status, p.owner_id
    into v_response_status, v_post_id, v_post_status, v_owner_id
  from public.case_responses r
  join public.item_posts p on p.id = r.post_id
  where r.id = p_response_id
  for update of r, p;

  if not found then
    raise exception 'Response tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_owner_id is distinct from v_uid then
    raise exception 'Hanya owner post yang dapat menerima response' using errcode = '42501';
  end if;
  if v_post_status <> 'OPEN' then
    raise exception 'Post sudah tidak OPEN' using errcode = '22000';
  end if;
  if v_response_status <> 'PENDING' then
    raise exception 'Response sudah tidak PENDING' using errcode = '22000';
  end if;

  update public.case_responses
     set status = 'ACCEPTED', reviewed_at = now()
   where id = p_response_id;

  update public.case_responses
     set status = 'REJECTED', reviewed_at = now()
   where post_id = v_post_id
     and status = 'PENDING'
     and id <> p_response_id;

  update public.item_posts set status = 'RESERVED' where id = v_post_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('case_response', p_response_id, v_uid, 'RESPONSE_ACCEPTED',
          jsonb_build_object('post_id', v_post_id));

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('item_post', v_post_id, v_uid, 'POST_RESERVED', '{}'::jsonb);
end;
$$;

create or replace function public.reject_case_response(p_response_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_response_status public.response_status;
  v_post_status public.post_status;
  v_owner_id uuid;
begin
  select r.status, p.status, p.owner_id
    into v_response_status, v_post_status, v_owner_id
  from public.case_responses r
  join public.item_posts p on p.id = r.post_id
  where r.id = p_response_id
  for update of r, p;

  if not found then
    raise exception 'Response tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_owner_id is distinct from v_uid then
    raise exception 'Hanya owner post yang dapat menolak response' using errcode = '42501';
  end if;
  if v_post_status <> 'OPEN' then
    raise exception 'Post sudah tidak OPEN' using errcode = '22000';
  end if;
  if v_response_status <> 'PENDING' then
    raise exception 'Response sudah tidak PENDING' using errcode = '22000';
  end if;

  update public.case_responses
     set status = 'REJECTED', reviewed_at = now()
   where id = p_response_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('case_response', p_response_id, v_uid, 'RESPONSE_REJECTED', '{}'::jsonb);
end;
$$;

create or replace function public.set_handover_note(p_response_id uuid, p_handover_note text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_response_status public.response_status;
  v_owner_id uuid;
  v_post_id uuid;
begin
  select r.status, r.post_id, p.owner_id
    into v_response_status, v_post_id, v_owner_id
  from public.case_responses r
  join public.item_posts p on p.id = r.post_id
  where r.id = p_response_id
  for update of r;

  if not found then
    raise exception 'Response tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_owner_id is distinct from v_uid then
    raise exception 'Hanya owner post yang dapat mengisi handover note' using errcode = '42501';
  end if;
  if v_response_status <> 'ACCEPTED' then
    raise exception 'Handover note hanya untuk response yang diterima' using errcode = '22000';
  end if;
  if char_length(btrim(coalesce(p_handover_note, ''))) < 3 then
    raise exception 'Handover note terlalu pendek' using errcode = '23514';
  end if;

  update public.case_responses set handover_note = btrim(p_handover_note) where id = p_response_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('case_response', p_response_id, v_uid, 'HANDOVER_NOTE_SET',
          jsonb_build_object('post_id', v_post_id));
end;
$$;

create or replace function public.resolve_item_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.item_posts%rowtype;
  v_response_id uuid;
begin
  select * into v_post from public.item_posts where id = p_post_id for update;
  if not found then
    raise exception 'Post tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_post.owner_id <> v_uid then
    raise exception 'Hanya owner yang dapat menyelesaikan post' using errcode = '42501';
  end if;
  if v_post.status <> 'RESERVED' then
    raise exception 'Hanya post RESERVED yang dapat diselesaikan' using errcode = '22000';
  end if;

  select id into v_response_id
  from public.case_responses
  where post_id = p_post_id and status = 'ACCEPTED'
  for update;

  if v_response_id is null then
    raise exception 'Tidak ada accepted response untuk diselesaikan' using errcode = '22000';
  end if;

  update public.case_responses
     set status = 'COMPLETED', completed_at = now()
   where id = v_response_id;

  update public.item_posts
     set status = 'RESOLVED', resolved_at = now()
   where id = p_post_id;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('item_post', p_post_id, v_uid, 'POST_RESOLVED',
          jsonb_build_object('response_id', v_response_id));
end;
$$;

-- ---------------------------------------------------------------------------
-- Reports & moderation
-- ---------------------------------------------------------------------------
create or replace function public.report_item_post(
  p_post_id uuid,
  p_reason public.report_reason,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.item_posts%rowtype;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Harus login untuk melaporkan post' using errcode = '42501';
  end if;

  select * into v_post from public.item_posts where id = p_post_id;
  if not found then
    raise exception 'Post tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_post.status = 'REMOVED' then
    raise exception 'Post sudah dihapus moderator' using errcode = '22000';
  end if;

  begin
    insert into public.post_reports (post_id, reporter_id, reason, note)
    values (p_post_id, v_uid, p_reason, nullif(btrim(coalesce(p_note, '')), ''))
    returning id into v_id;
  exception
    when unique_violation then
      raise exception 'Anda sudah memiliki report OPEN untuk post ini' using errcode = '23505';
  end;

  insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
  values ('post_report', v_id, v_uid, 'REPORT_CREATED',
          jsonb_build_object('post_id', p_post_id, 'reason', p_reason));

  return v_id;
end;
$$;

create or replace function public.moderate_item_post(
  p_post_id uuid,
  p_action text,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public.is_moderator() then
    raise exception 'Hanya moderator yang dapat melakukan aksi ini' using errcode = '42501';
  end if;
  if v_reason is null then
    raise exception 'Reason wajib diisi' using errcode = '23514';
  end if;
  if not exists (select 1 from public.item_posts where id = p_post_id) then
    raise exception 'Post tidak ditemukan' using errcode = 'P0002';
  end if;

  if p_action = 'DISMISS_REPORTS' then
    update public.post_reports
       set status = 'DISMISSED', reviewed_by = v_uid, reviewed_at = now()
     where post_id = p_post_id and status = 'OPEN';

    insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
    values ('item_post', p_post_id, v_uid, 'REPORTS_DISMISSED',
            jsonb_build_object('reason', v_reason));

  elsif p_action = 'REMOVE_POST' then
    update public.item_posts
       set status = 'REMOVED', removed_at = now(), removal_reason = v_reason
     where id = p_post_id;

    update public.post_reports
       set status = 'ACTIONED', reviewed_by = v_uid, reviewed_at = now()
     where post_id = p_post_id and status = 'OPEN';

    insert into public.audit_events (entity_type, entity_id, actor_id, event_type, metadata)
    values ('item_post', p_post_id, v_uid, 'POST_REMOVED',
            jsonb_build_object('reason', v_reason));

  else
    raise exception 'Aksi moderasi tidak dikenal: %', p_action using errcode = '22023';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Responder dashboard (tanpa membuka evidence orang lain)
-- ---------------------------------------------------------------------------
create or replace function public.get_my_responses()
returns table (
  response_id uuid,
  post_id uuid,
  post_title text,
  post_type public.post_type,
  post_status public.post_status,
  response_type public.response_type,
  status public.response_status,
  handover_note text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    r.id,
    p.id,
    p.title,
    p.post_type,
    p.status,
    r.response_type,
    r.status,
    case when r.status in ('ACCEPTED', 'COMPLETED') then r.handover_note else null end,
    r.created_at,
    r.updated_at
  from public.case_responses r
  join public.item_posts p on p.id = r.post_id
  where r.responder_id = auth.uid()
  order by r.created_at desc;
$$;

grant execute on function public.get_my_responses() to authenticated;

-- ---------------------------------------------------------------------------
-- Function grants
-- ---------------------------------------------------------------------------
revoke execute on function public.create_item_post(
  public.post_type, text, public.post_category, text, date, text, text, text
) from public, anon;
grant execute on function public.create_item_post(
  public.post_type, text, public.post_category, text, date, text, text, text
) to authenticated;

revoke execute on function public.update_item_post(
  uuid, text, public.post_category, text, date, text, text, text, boolean
) from public, anon;
grant execute on function public.update_item_post(
  uuid, text, public.post_category, text, date, text, text, text, boolean
) to authenticated;

revoke execute on function public.close_item_post(uuid) from public, anon;
grant execute on function public.close_item_post(uuid) to authenticated;

revoke execute on function public.create_case_response(uuid, text, uuid) from public, anon;
grant execute on function public.create_case_response(uuid, text, uuid) to authenticated;

revoke execute on function public.withdraw_case_response(uuid) from public, anon;
grant execute on function public.withdraw_case_response(uuid) to authenticated;

revoke execute on function public.accept_case_response(uuid) from public, anon;
grant execute on function public.accept_case_response(uuid) to authenticated;

revoke execute on function public.reject_case_response(uuid) from public, anon;
grant execute on function public.reject_case_response(uuid) to authenticated;

revoke execute on function public.set_handover_note(uuid, text) from public, anon;
grant execute on function public.set_handover_note(uuid, text) to authenticated;

revoke execute on function public.resolve_item_post(uuid) from public, anon;
grant execute on function public.resolve_item_post(uuid) to authenticated;

revoke execute on function public.report_item_post(uuid, public.report_reason, text) from public, anon;
grant execute on function public.report_item_post(uuid, public.report_reason, text) to authenticated;

revoke execute on function public.moderate_item_post(uuid, text, text) from public, anon;
grant execute on function public.moderate_item_post(uuid, text, text) to authenticated;

revoke execute on function public.get_owner_dashboard() from public, anon;
grant execute on function public.get_owner_dashboard() to authenticated;