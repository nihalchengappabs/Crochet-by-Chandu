-- Store public catalogue photos separately from private customer inspiration images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Shop owner can upload product photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com'
);

create policy "Shop owner can update product photos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'product-images'
  and lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com'
)
with check (
  bucket_id = 'product-images'
  and lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com'
);

create policy "Shop owner can remove product photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'product-images'
  and lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com'
);

create policy "Shop owner can list product photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'product-images'
  and lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com'
);
