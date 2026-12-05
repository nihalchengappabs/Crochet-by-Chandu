-- Require new enquiries to include at least one non-blank requested item.
create or replace function public.require_enquiry_items()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(array_length(new.requested_items, 1), 0) = 0
     or not exists (
       select 1
       from unnest(new.requested_items) as item(value)
       where length(trim(value)) > 0
     ) then
    raise exception 'Please tell us what you would like to request.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger enquiries_require_requested_items
before insert on public.enquiries
for each row execute function public.require_enquiry_items();
