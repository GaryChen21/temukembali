-- Sanitized public view + search RPC.
-- View hanya mengekspos post OPEN/RESERVED dan tidak pernah memuat evidence,
-- handover note, report, atau data auth.

create or replace view public.public_posts
with (security_invoker = true)
as
select
  p.id,
  p.owner_id,
  pr.display_name as owner_display_name,
  p.post_type,
  p.status,
  p.title,
  p.category,
  p.public_description,
  p.verification_question,
  p.event_date,
  p.general_area,
  p.image_path,
  p.created_at,
  p.resolved_at,
  p.search_vector
from public.item_posts p
join public.profiles pr on pr.id = p.owner_id
where p.status in ('OPEN', 'RESERVED');

comment on view public.public_posts is
  'Hanya field publik untuk post OPEN/RESERVED. Tidak memuat evidence, handover, atau report.';

create or replace function public.search_public_posts(
  p_query text default null,
  p_type public.post_type default null,
  p_category public.post_category default null,
  p_area text default null,
  p_date_from date default null,
  p_date_to date default null,
  p_status public.post_status default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns setof public.public_posts
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  with params as (
    select
      nullif(btrim(coalesce(p_query, '')), '') as q,
      greatest(1, least(coalesce(p_limit, 20), 50)) as lim,
      greatest(0, coalesce(p_offset, 0)) as off
  )
  select v.*
  from public.public_posts v, params
  where
    (params.q is null
      or v.search_vector @@ websearch_to_tsquery('simple', params.q)
      or v.title ilike '%' || params.q || '%'
      or v.public_description ilike '%' || params.q || '%')
    and (p_type is null or v.post_type = p_type)
    and (p_category is null or v.category = p_category)
    and (p_area is null or btrim(p_area) = '' or v.general_area ilike '%' || btrim(p_area) || '%')
    and (p_date_from is null or v.event_date >= p_date_from)
    and (p_date_to is null or v.event_date <= p_date_to)
    and (p_status is null or v.status = p_status)
  order by
    case
      when params.q is null then 0
      else ts_rank(v.search_vector, websearch_to_tsquery('simple', params.q))
    end desc,
    v.created_at desc
  limit (select lim from params)
  offset (select off from params);
$$;

grant select on public.public_posts to anon, authenticated;
grant execute on function public.search_public_posts(
  text, public.post_type, public.post_category, text, date, date, public.post_status, integer, integer
) to anon, authenticated;

-- Dashboard ringkas milik owner (RLS tetap berlaku karena security invoker).
create or replace function public.get_owner_dashboard()
returns table (
  post_id uuid,
  title text,
  post_type public.post_type,
  status public.post_status,
  event_date date,
  created_at timestamptz,
  pending_responses bigint,
  accepted_responses bigint
)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select
    p.id,
    p.title,
    p.post_type,
    p.status,
    p.event_date,
    p.created_at,
    count(r.id) filter (where r.status = 'PENDING') as pending_responses,
    count(r.id) filter (where r.status = 'ACCEPTED') as accepted_responses
  from public.item_posts p
  left join public.case_responses r on r.post_id = p.id
  where p.owner_id = auth.uid()
  group by p.id
  order by p.created_at desc;
$$;

grant execute on function public.get_owner_dashboard() to authenticated;