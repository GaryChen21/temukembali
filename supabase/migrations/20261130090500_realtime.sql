-- Realtime hanya untuk status post/response. RLS tetap menyaring baris:
-- anon hanya menerima post OPEN/RESERVED; evidence tidak pernah dikirim ke publik.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.item_posts;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.case_responses;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;