-- 002_storage_bucket.sql
-- Creates the public-read, admin-write Supabase Storage bucket for Janta Accessories shop images

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'shop-media',
  'shop-media',
  true,
  5242880, -- 5 MB limit
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for published shop images
drop policy if exists "Public can view shop media" on storage.objects;
create policy "Public can view shop media"
  on storage.objects
  for select
  to public
  using (bucket_id = 'shop-media');

-- Admin-only upload
drop policy if exists "Admin can upload shop media" on storage.objects;
create policy "Admin can upload shop media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'shop-media'
    and public.is_admin()
  );

-- Admin-only update/replace
drop policy if exists "Admin can update shop media" on storage.objects;
create policy "Admin can update shop media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'shop-media'
    and public.is_admin()
  )
  with check (
    bucket_id = 'shop-media'
    and public.is_admin()
  );

-- Admin-only delete
drop policy if exists "Admin can delete shop media" on storage.objects;
create policy "Admin can delete shop media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'shop-media'
    and public.is_admin()
  );
