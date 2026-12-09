-- Storage bucket untuk satu foto terkompresi per post.
-- Path: {owner_id}/{post_id}/{filename}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-images',
  'item-images',
  true,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists item_images_public_read on storage.objects;
create policy item_images_public_read
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'item-images');

drop policy if exists item_images_owner_insert on storage.objects;
create policy item_images_owner_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists item_images_owner_update on storage.objects;
create policy item_images_owner_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists item_images_owner_or_mod_delete on storage.objects;
create policy item_images_owner_or_mod_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-images'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_moderator()
    )
  );