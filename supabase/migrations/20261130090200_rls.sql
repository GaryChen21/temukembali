-- Row Level Security matrix.
-- Prinsip: frontend anon key hanya boleh melakukan operasi yang diizinkan policy;
-- semua perubahan status lewat RPC SECURITY DEFINER, bukan update langsung.

alter table public.profiles enable row level security;
alter table public.item_posts enable row level security;
alter table public.case_responses enable row level security;
alter table public.post_reports enable row level security;
alter table public.audit_events enable row level security;

-- profiles -------------------------------------------------------------------
create policy profiles_read_all
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- item_posts -----------------------------------------------------------------
create policy item_posts_public_read
  on public.item_posts for select
  to anon, authenticated
  using (status in ('OPEN', 'RESERVED'));

create policy item_posts_owner_read
  on public.item_posts for select
  to authenticated
  using (owner_id = auth.uid());

create policy item_posts_moderator_read
  on public.item_posts for select
  to authenticated
  using (public.is_moderator());

create policy item_posts_owner_update
  on public.item_posts for update
  to authenticated
  using (owner_id = auth.uid() and status in ('OPEN', 'RESERVED'))
  with check (owner_id = auth.uid() and status in ('OPEN', 'RESERVED'));

-- case_responses -------------------------------------------------------------
-- Hanya responder sendiri, owner post, dan moderator.
create policy case_responses_read_authorized
  on public.case_responses for select
  to authenticated
  using (
    responder_id = auth.uid()
    or exists (
      select 1 from public.item_posts p
      where p.id = case_responses.post_id and p.owner_id = auth.uid()
    )
    or public.is_moderator()
  );

-- post_reports ---------------------------------------------------------------
create policy post_reports_read_own_or_moderator
  on public.post_reports for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_moderator());

-- audit_events ---------------------------------------------------------------
create policy audit_events_moderator_read
  on public.audit_events for select
  to authenticated
  using (public.is_moderator());

-- Grants: cabut default Supabase, kembalikan hanya yang dibutuhkan. -----------
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

revoke all on public.item_posts from anon, authenticated;
grant select on public.item_posts to anon, authenticated;
grant update (title, category, public_description, verification_question, event_date, general_area, image_path)
  on public.item_posts to authenticated;

revoke all on public.case_responses from anon, authenticated;
grant select on public.case_responses to authenticated;

revoke all on public.post_reports from anon, authenticated;
grant select on public.post_reports to authenticated;

revoke all on public.audit_events from anon, authenticated;
grant select on public.audit_events to authenticated;