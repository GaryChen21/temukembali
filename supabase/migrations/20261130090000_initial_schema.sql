-- TemuKembali — initial schema
-- Semua tabel user-facing memakai RLS. Migrasi ini idempoten untuk fresh database.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('MEMBER', 'MODERATOR');
create type public.post_type as enum ('LOST', 'FOUND');
create type public.post_status as enum ('OPEN', 'RESERVED', 'RESOLVED', 'CLOSED', 'REMOVED');
create type public.post_category as enum (
  'ELECTRONICS', 'DOCUMENT', 'ACCESSORY', 'CLOTHING', 'BAG', 'KEY', 'WALLET', 'BOOK', 'OTHER'
);
create type public.response_type as enum ('OWNERSHIP_CLAIM', 'POSSIBLE_MATCH');
create type public.response_status as enum ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'COMPLETED');
create type public.report_reason as enum ('SPAM', 'FRAUD', 'PERSONAL_DATA', 'INAPPROPRIATE', 'OTHER');
create type public.report_status as enum ('OPEN', 'DISMISSED', 'ACTIONED');

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role public.user_role not null default 'MEMBER',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_check check (char_length(display_name) between 2 and 60)
);

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'MODERATOR'
  );
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Role tidak boleh dinaikkan sendiri. Server-side (auth.uid() null) tetap boleh.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if new.role is distinct from old.role then
    raise exception 'Role tidak dapat diubah sendiri' using errcode = '42501';
  end if;
  if new.id <> old.id then
    raise exception 'Profil tidak dapat dipindahkan' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
before update on public.profiles
for each row execute function public.guard_profile_role();

-- Provisioning profil dari Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
begin
  v_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  if v_name is null or char_length(v_name) < 2 then
    v_name := split_part(coalesce(new.email, 'pengguna'), '@', 1);
  end if;
  insert into public.profiles (id, display_name)
  values (new.id, left(v_name, 60))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- item_posts
-- ---------------------------------------------------------------------------
create table public.item_posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  post_type public.post_type not null,
  status public.post_status not null default 'OPEN',
  title text not null,
  category public.post_category not null,
  public_description text not null,
  verification_question text,
  event_date date not null,
  general_area text not null,
  image_path text,
  removal_reason text,
  resolved_at timestamptz,
  closed_at timestamptz,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(public_description, '')), 'B')
  ) stored,
  constraint item_posts_title_check check (char_length(title) between 4 and 120),
  constraint item_posts_description_check check (char_length(public_description) between 10 and 2000),
  constraint item_posts_area_check check (char_length(general_area) between 2 and 100),
  constraint item_posts_verification_check check (
    verification_question is null or char_length(verification_question) between 5 and 300
  ),
  constraint item_posts_event_date_check check (event_date >= date '2000-01-01')
);

create trigger item_posts_set_updated_at
before update on public.item_posts
for each row execute function public.set_updated_at();

create or replace function public.guard_item_post_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.owner_id <> old.owner_id then
    raise exception 'Owner post tidak dapat diubah' using errcode = '42501';
  end if;
  if new.status = 'REMOVED' and old.status <> 'REMOVED' and not public.is_moderator() then
    raise exception 'Hanya moderator yang dapat menghapus post' using errcode = '42501';
  end if;
  if old.status in ('RESOLVED', 'CLOSED', 'REMOVED')
     and new.status is distinct from old.status
     and not public.is_moderator() then
    raise exception 'Post sudah final dan tidak dapat dibuka kembali' using errcode = '42501';
  end if;
  if new.post_type is distinct from old.post_type then
    raise exception 'Tipe post tidak dapat diubah' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger item_posts_guard_update
before update on public.item_posts
for each row execute function public.guard_item_post_update();

-- ---------------------------------------------------------------------------
-- case_responses
-- ---------------------------------------------------------------------------
create table public.case_responses (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.item_posts (id) on delete cascade,
  responder_id uuid not null references public.profiles (id) on delete cascade,
  response_type public.response_type not null,
  status public.response_status not null default 'PENDING',
  evidence_text text not null,
  related_post_id uuid references public.item_posts (id) on delete set null,
  handover_note text,
  reviewed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint case_responses_evidence_check check (char_length(evidence_text) between 10 and 2000),
  constraint case_responses_handover_check check (
    handover_note is null or char_length(handover_note) between 3 and 1000
  )
);

create trigger case_responses_set_updated_at
before update on public.case_responses
for each row execute function public.set_updated_at();

-- Satu response aktif per user per post.
create unique index case_responses_one_active_per_user
  on public.case_responses (post_id, responder_id)
  where status in ('PENDING', 'ACCEPTED', 'COMPLETED');

-- Hanya satu accepted response per post.
create unique index case_responses_one_accepted_per_post
  on public.case_responses (post_id)
  where status in ('ACCEPTED', 'COMPLETED');

-- ---------------------------------------------------------------------------
-- post_reports
-- ---------------------------------------------------------------------------
create table public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.item_posts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason public.report_reason not null,
  note text,
  status public.report_status not null default 'OPEN',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint post_reports_note_check check (note is null or char_length(note) <= 500)
);

create unique index post_reports_one_open_per_user
  on public.post_reports (post_id, reporter_id)
  where status = 'OPEN';

-- ---------------------------------------------------------------------------
-- audit_events
-- ---------------------------------------------------------------------------
create table public.audit_events (
  id bigint generated always as identity primary key,
  entity_type text not null,
  entity_id uuid not null,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index item_posts_status_created_idx on public.item_posts (status, created_at desc);
create index item_posts_type_category_idx on public.item_posts (post_type, category);
create index item_posts_event_date_idx on public.item_posts (event_date desc);
create index item_posts_owner_idx on public.item_posts (owner_id);
create index item_posts_search_idx on public.item_posts using gin (search_vector);
create index item_posts_title_trgm_idx on public.item_posts using gin (title gin_trgm_ops);
create index case_responses_post_idx on public.case_responses (post_id, status);
create index case_responses_responder_idx on public.case_responses (responder_id);
create index post_reports_status_idx on public.post_reports (status, created_at);
create index audit_events_entity_idx on public.audit_events (entity_type, entity_id);