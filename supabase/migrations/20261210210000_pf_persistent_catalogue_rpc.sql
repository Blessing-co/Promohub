-- Persistent PromoFinder catalogue snapshots and protected refresh RPCs.
-- This project is the separate PromoHub database; Creditflex is not referenced.

create or replace function public.pf_read_snapshot(p_subcategory text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'category', s.subcategory,
    'country', 'Ghana',
    'offers', s.offers,
    'sources', s.sources,
    'checkedAt', s.checked_at
  )
  from public.pf_snapshots as s
  where s.subcategory = p_subcategory
  limit 1;
$$;

create or replace function public.pf_claim_refresh(p_subcategory text, p_secret text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored_secret text;
  claimed integer;
begin
  select decrypted_secret into stored_secret
  from vault.decrypted_secrets
  where name = 'pf_refresh_secret'
  limit 1;

  if stored_secret is null or p_secret is distinct from stored_secret then
    return false;
  end if;

  if p_subcategory is null or p_subcategory <> all (array[
    'Fridges','Freezers','Televisions','Washing machines','Air conditioners','Cookers',
    'Smartphones','Feature phones','Tablets','Phone accessories','Computer accessories',
    'Laptops','Desktops','Monitors','Men''s clothing','Women''s clothing','Shoes','Bags',
    'Furniture','Kitchenware','Bedding','Lighting','Food','Drinks','Household supplies',
    'Car parts','Tyres','Automotive accessories','Skincare','Haircare','Personal care'
  ]::text[]) then
    return false;
  end if;

  insert into public.pf_snapshots (subcategory)
  values (p_subcategory)
  on conflict (subcategory) do nothing;

  update public.pf_snapshots
  set locked_until = now() + interval '5 minutes'
  where subcategory = p_subcategory
    and locked_until < now();

  get diagnostics claimed = row_count;
  return claimed = 1;
end;
$$;

create or replace function public.pf_claim_next_refresh(p_categories text[], p_secret text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored_secret text;
  claimed_category text;
begin
  select decrypted_secret into stored_secret
  from vault.decrypted_secrets
  where name = 'pf_refresh_secret'
  limit 1;

  if stored_secret is null or p_secret is distinct from stored_secret
     or p_categories is null or cardinality(p_categories) = 0
     or cardinality(p_categories) > 40 then
    return null;
  end if;

  insert into public.pf_snapshots (subcategory)
  select distinct categories.category_name
  from unnest(p_categories) as categories(category_name)
  where categories.category_name = any (array[
    'Fridges','Freezers','Televisions','Washing machines','Air conditioners','Cookers',
    'Smartphones','Feature phones','Tablets','Phone accessories','Computer accessories',
    'Laptops','Desktops','Monitors','Men''s clothing','Women''s clothing','Shoes','Bags',
    'Furniture','Kitchenware','Bedding','Lighting','Food','Drinks','Household supplies',
    'Car parts','Tyres','Automotive accessories','Skincare','Haircare','Personal care'
  ]::text[])
  on conflict (subcategory) do nothing;

  with candidate as (
    select subcategory
    from public.pf_snapshots
    where subcategory = any (p_categories)
      and locked_until < now()
    order by checked_at asc nulls first, subcategory asc
    for update skip locked
    limit 1
  )
  update public.pf_snapshots as snapshot
  set locked_until = now() + interval '5 minutes'
  from candidate
  where snapshot.subcategory = candidate.subcategory
  returning snapshot.subcategory into claimed_category;

  return claimed_category;
end;
$$;

create or replace function public.pf_store_snapshot(
  p_subcategory text,
  p_offers jsonb,
  p_sources jsonb,
  p_checked_at timestamptz,
  p_secret text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored_secret text;
begin
  select decrypted_secret into stored_secret
  from vault.decrypted_secrets
  where name = 'pf_refresh_secret'
  limit 1;

  if stored_secret is null or p_secret is distinct from stored_secret then
    raise exception 'unauthorized';
  end if;

  if p_subcategory is null or p_subcategory <> all (array[
    'Fridges','Freezers','Televisions','Washing machines','Air conditioners','Cookers',
    'Smartphones','Feature phones','Tablets','Phone accessories','Computer accessories',
    'Laptops','Desktops','Monitors','Men''s clothing','Women''s clothing','Shoes','Bags',
    'Furniture','Kitchenware','Bedding','Lighting','Food','Drinks','Household supplies',
    'Car parts','Tyres','Automotive accessories','Skincare','Haircare','Personal care'
  ]::text[]) then
    raise exception 'unsupported category';
  end if;

  if jsonb_typeof(coalesce(p_offers, '[]'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(p_sources, '[]'::jsonb)) <> 'array' then
    raise exception 'invalid snapshot payload';
  end if;
  if jsonb_array_length(coalesce(p_offers, '[]'::jsonb)) > 250
     or jsonb_array_length(coalesce(p_sources, '[]'::jsonb)) > 40 then
    raise exception 'snapshot payload exceeds limits';
  end if;

  insert into public.pf_snapshots (subcategory, offers, sources, checked_at, locked_until)
  values (
    p_subcategory,
    coalesce(p_offers, '[]'::jsonb),
    coalesce(p_sources, '[]'::jsonb),
    coalesce(p_checked_at, now()),
    'epoch'::timestamptz
  )
  on conflict (subcategory) do update
  set offers = excluded.offers,
      sources = excluded.sources,
      checked_at = excluded.checked_at,
      locked_until = 'epoch'::timestamptz;

  return true;
end;
$$;

-- No direct table access: public reads and protected writes go through the RPCs.
revoke all on table public.pf_snapshots from anon, authenticated;
revoke all on table public.pf_store_settings from anon, authenticated;

revoke all on function public.pf_read_snapshot(text) from public;
revoke all on function public.pf_claim_refresh(text, text) from public;
revoke all on function public.pf_claim_next_refresh(text[], text) from public;
revoke all on function public.pf_store_snapshot(text, jsonb, jsonb, timestamptz, text) from public;

grant execute on function public.pf_read_snapshot(text) to anon, authenticated;
grant execute on function public.pf_claim_refresh(text, text) to anon, authenticated;
grant execute on function public.pf_claim_next_refresh(text[], text) to anon, authenticated;
grant execute on function public.pf_store_snapshot(text, jsonb, jsonb, timestamptz, text) to anon, authenticated;

-- Retire the original unauthenticated lock helper.
revoke all on function public.pf_claim_refresh(text) from public, anon, authenticated;
