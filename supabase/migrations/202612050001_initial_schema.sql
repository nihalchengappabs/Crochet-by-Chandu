-- Crochet by Chandu: first database tables for products and customer enquiries.
-- Customers do not need accounts. They can create new enquiries, but only the
-- shop owner can read or change enquiries and manage products.

create extension if not exists pgcrypto;

create type public.enquiry_status as enum (
  'new',
  'reviewing',
  'accepted',
  'in_progress',
  'ready',
  'completed',
  'not_feasible'
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  description text not null default '',
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_name_not_blank check (length(trim(name)) > 0),
  constraint products_category_not_blank check (length(trim(category)) > 0)
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  requested_items text[] not null default '{}',
  message text not null default '',
  inspiration_image_url text,
  status public.enquiry_status not null default 'new',
  email_status_updates boolean not null default false,
  status_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enquiries_name_not_blank check (length(trim(customer_name)) > 0),
  constraint enquiries_email_looks_valid check (customer_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  constraint enquiries_items_limit check (cardinality(requested_items) <= 30),
  constraint enquiries_message_limit check (length(message) <= 4000),
  constraint enquiries_status_note_limit check (length(status_note) <= 1000)
);

create index enquiries_created_at_idx on public.enquiries (created_at desc);
create index enquiries_status_idx on public.enquiries (status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create trigger enquiries_set_updated_at
before update on public.enquiries
for each row execute function public.set_updated_at();

alter table public.products enable row level security;
alter table public.enquiries enable row level security;

revoke all on public.products from anon, authenticated;
revoke all on public.enquiries from anon, authenticated;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert on public.enquiries to anon;
grant select, update, delete on public.enquiries to authenticated;

create policy "Visitors can browse active products"
on public.products
for select
to anon, authenticated
using (
  is_active
  or lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com'
);

create policy "Shop owner can add products"
on public.products
for insert
to authenticated
with check (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com');

create policy "Shop owner can update products"
on public.products
for update
to authenticated
using (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com')
with check (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com');

create policy "Shop owner can remove products"
on public.products
for delete
to authenticated
using (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com');

create policy "Visitors can submit new enquiries"
on public.enquiries
for insert
to anon
with check (status = 'new');

create policy "Shop owner can view enquiries"
on public.enquiries
for select
to authenticated
using (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com');

create policy "Shop owner can update enquiries"
on public.enquiries
for update
to authenticated
using (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com')
with check (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com');

create policy "Shop owner can remove enquiries"
on public.enquiries
for delete
to authenticated
using (lower((select auth.jwt() ->> 'email')) = 'crochetbychandu@gmail.com');
