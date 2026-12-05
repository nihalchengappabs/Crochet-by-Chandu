-- Require a phone number for new enquiries; allow customers to leave email blank.
alter table public.enquiries
  alter column customer_email drop not null;

alter table public.enquiries
  drop constraint enquiries_email_looks_valid,
  add constraint enquiries_email_looks_valid
    check (
      customer_email is null
      or customer_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    );

create or replace function public.require_enquiry_phone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.customer_phone is null or length(trim(new.customer_phone)) = 0 then
    raise exception 'A phone number is required for new enquiries.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger enquiries_require_phone
before insert on public.enquiries
for each row execute function public.require_enquiry_phone();

-- Keep inspiration photos private and accept only small image files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'inspiration-images',
  'inspiration-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Visitors can attach request inspiration"
on storage.objects
for insert
to anon
with check (
  bucket_id = 'inspiration-images'
  and (storage.foldername(name))[1] = 'requests'
  and storage.extension(name) in ('jpg', 'jpeg', 'png', 'webp')
);

create policy "Shop owner can view request inspiration"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'inspiration-images'
  and lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com'
);
