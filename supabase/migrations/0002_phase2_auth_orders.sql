-- ============================================================================
-- GrainLink KE — Phase 2 migration: profile completion, Karatina, order guards
-- ============================================================================
-- Run AFTER 0001_init.sql in Supabase Dashboard -> SQL Editor (or `supabase db
-- push`). Safe to re-run: constraints/triggers/functions are replaced.
--
-- What this adds on top of Phase 1:
--   1. profiles.full_name (required by the profile-setup screen)
--   2. Karatina in profile + listing locations
--   3. Seed sellers can exist without a Supabase Auth user (profiles.id is no
--      longer a foreign key to auth.users; handle_new_user still populates it)
--   4. DB-side escrow math on order insert (10% / 3% / 97%) so DB and UI match
--   5. Order immutability + strict status transitions + atomic stock decrement
--      when the deposit is confirmed
--   6. Tighter RLS: only complete profiles can place orders; buyers only update
--      their own orders; users cannot edit their own rating or grant admin
--   7. Profile rating protection trigger
--
-- Phase 3 TODO: move `pending_deposit -> confirmed` behind a Supabase Edge
-- Function / RPC called by the verified Daraja M-Pesa callback, then revoke the
-- authenticated UPDATE grant on orders.status if direct client updates are no
-- longer needed.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Profiles: full_name + allow seeded sellers without auth users
-- ----------------------------------------------------------------------------

alter table public.profiles add column if not exists full_name text;

-- Seed/demo sellers have no auth.users row. The app sets id = auth.uid() when a
-- signed-in user inserts/updates their own profile, and RLS still enforces it.
alter table public.profiles drop constraint if exists profiles_id_fkey;

-- ----------------------------------------------------------------------------
-- 2. Locations: add Karatina
-- ----------------------------------------------------------------------------

alter table public.profiles drop constraint if exists profiles_location_check;
alter table public.profiles
  add constraint profiles_location_check
  check (location is null or location in ('Nyeri', 'Karatina', 'Meru', 'Narok', 'Mwea'));

alter table public.listings drop constraint if exists listings_location_check;
alter table public.listings
  add constraint listings_location_check
  check (location in ('Nyeri', 'Karatina', 'Meru', 'Narok', 'Mwea'));

-- ----------------------------------------------------------------------------
-- 3. New-user trigger includes full_name and Karatina
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role, shop_name, location)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    case
      when new.raw_user_meta_data ->> 'role' in ('buyer', 'seller', 'admin')
        then new.raw_user_meta_data ->> 'role'
      else 'buyer'
    end,
    nullif(new.raw_user_meta_data ->> 'shop_name', ''),
    case
      when new.raw_user_meta_data ->> 'location' in ('Nyeri', 'Karatina', 'Meru', 'Narok', 'Mwea')
        then new.raw_user_meta_data ->> 'location'
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Profiles: protect rating fields + admin role from self-service updates
-- ----------------------------------------------------------------------------

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- SQL editor / service role (no auth.uid()) may adjust anything.
  if auth.uid() is not null and auth.uid() = new.id then
    if new.role = 'admin' and old.role <> 'admin' then
      raise exception 'Only an admin can grant the admin role' using errcode = '42501';
    end if;
    if old.rating_avg is distinct from new.rating_avg
       or old.rating_count is distinct from new.rating_count then
      raise exception 'rating_avg and rating_count are managed by ratings' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ----------------------------------------------------------------------------
-- 5. Orders: DB-side escrow math on insert
-- ----------------------------------------------------------------------------
-- Mirrors src/lib/pricing.js:
--   total      = round(quantity_kg * price_per_kg)
--   deposit    = round(total * 0.10)
--   commission = round(total * 0.03)
--   payout     = total - commission   (97%)
-- Client-supplied totals are overwritten so DB + UI can never drift.

create or replace function public.set_order_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_price numeric(12, 2);
begin
  select l.price_per_kg
    into v_price
    from public.listings l
   where l.id = new.listing_id;

  if v_price is null then
    raise exception 'Listing not found' using errcode = '23503';
  end if;

  new.total_kes := round(new.quantity_kg * v_price);
  new.deposit_kes := round(new.total_kes * 0.10);
  new.commission_kes := round(new.total_kes * 0.03);
  new.farmer_payout_kes := new.total_kes - new.commission_kes;
  return new;
end;
$$;

drop trigger if exists orders_set_totals on public.orders;
create trigger orders_set_totals
  before insert on public.orders
  for each row execute function public.set_order_totals();

-- ----------------------------------------------------------------------------
-- 6. Orders: immutability + strict status transitions
-- ----------------------------------------------------------------------------
-- Allowed transitions:
--   pending_deposit -> confirmed   (buyer; mock STK in Phase 2 — Phase 3: callback only)
--   pending_deposit -> cancelled   (buyer)
--   confirmed       -> delivered   (buyer confirms receipt)
-- Everything else is rejected. Order amounts/parties/reference are immutable.

create or replace function public.guard_order_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_privileged boolean := auth.uid() is null;
begin
  if new.id is distinct from old.id
     or new.listing_id is distinct from old.listing_id
     or new.buyer_id is distinct from old.buyer_id
     or new.quantity_kg is distinct from old.quantity_kg
     or new.total_kes is distinct from old.total_kes
     or new.deposit_kes is distinct from old.deposit_kes
     or new.commission_kes is distinct from old.commission_kes
     or new.farmer_payout_kes is distinct from old.farmer_payout_kes
     or new.reference_code is distinct from old.reference_code
     or new.created_at is distinct from old.created_at then
    raise exception 'Order amounts and parties cannot be changed after creation'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if not (
      v_is_privileged
      or (
        auth.uid() = old.buyer_id
        and (
          (old.status = 'pending_deposit' and new.status in ('confirmed', 'cancelled'))
          or (old.status = 'confirmed' and new.status = 'delivered')
        )
      )
    ) then
      raise exception 'Invalid order status change: % -> %', old.status, new.status
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_guard_update on public.orders;
create trigger orders_guard_update
  before update on public.orders
  for each row execute function public.guard_order_update();

-- ----------------------------------------------------------------------------
-- 7. Orders: atomic stock decrement when deposit is confirmed
-- ----------------------------------------------------------------------------
-- The listing row is locked FOR UPDATE so two buyers cannot oversell the same
-- stock. When stock reaches 0 the listing flips to 'sold'.

create or replace function public.apply_order_confirmation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining numeric(12, 2);
begin
  if new.status = 'confirmed' and old.status = 'pending_deposit' then
    select l.quantity_kg - new.quantity_kg
      into v_remaining
      from public.listings l
     where l.id = new.listing_id
       for update;

    if not found then
      raise exception 'Listing not found' using errcode = '23503';
    end if;

    if v_remaining < 0 then
      raise exception 'Not enough stock left for this order' using errcode = '23514';
    end if;

    update public.listings
       set quantity_kg = v_remaining,
           status = case when v_remaining <= 0 then 'sold' else 'active' end
     where id = new.listing_id;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_apply_confirmation on public.orders;
create trigger orders_apply_confirmation
  after update of status on public.orders
  for each row execute function public.apply_order_confirmation();

-- ----------------------------------------------------------------------------
-- 8. Tighter RLS for orders
-- ----------------------------------------------------------------------------

-- Only complete profiles can place an order, only on someone else's active
-- listing, and only for themselves.
drop policy if exists "Buyers can create their own orders" on public.orders;
create policy "Buyers can create their own orders"
  on public.orders for insert
  with check (
    auth.uid() = buyer_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.full_name is not null and btrim(p.full_name) <> ''
        and p.phone is not null and p.phone ~ '^(0|\+?254)[17][0-9]{8}$'
        and p.location is not null
    )
    and exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.status = 'active'
        and l.seller_id <> auth.uid()
    )
  );

-- Phase 2 only has buyer actions (confirm mock deposit / cancel / confirm
-- delivery). Sellers still see orders for their listings through SELECT.
-- Phase 3 will replace the client-side confirmed update with a verified Daraja
-- callback using the service role.
drop policy if exists "Buyers and sellers can update their orders" on public.orders;
drop policy if exists "Buyers can update their own orders" on public.orders;
create policy "Buyers can update their own orders"
  on public.orders for update
  using (auth.uid() = buyer_id)
  with check (auth.uid() = buyer_id);

-- Trigger functions are invoked by Postgres only; no extra grants are required.
