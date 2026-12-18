-- ============================================================================
-- GrainLink KE — Phase 1 database schema (Supabase / Postgres)
-- ============================================================================
-- Tables: profiles, listings, orders, ratings
-- Escrow rule: total = qty * price; deposit = 10%; commission = 3%;
--              farmer_payout = 97% (total - commission).
--
-- Phase 1 app runs in mock mode (local demo data). Apply this migration when
-- you are ready to wire the real database in Phase 2:
--   Supabase Dashboard -> SQL Editor -> paste & run, or `supabase db push`.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  phone text,
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  shop_name text,
  location text check (location is null or location in ('Meru', 'Narok', 'Mwea', 'Nyeri')),
  rating_avg numeric(3, 2) not null default 0 check (rating_avg >= 0 and rating_avg <= 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  grain_type text not null check (
    grain_type in ('maize', 'beans', 'green_grams', 'rice', 'millet', 'sorghum')
  ),
  quantity_kg numeric(12, 2) not null check (quantity_kg > 0),
  price_per_kg numeric(12, 2) not null check (price_per_kg > 0),
  location text not null check (location in ('Meru', 'Narok', 'Mwea', 'Nyeri')),
  status text not null default 'active' check (status in ('active', 'sold')),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  quantity_kg numeric(12, 2) not null check (quantity_kg > 0),
  total_kes numeric(12, 2) not null check (total_kes > 0),
  deposit_kes numeric(12, 2) not null check (deposit_kes >= 0),
  commission_kes numeric(12, 2) not null check (commission_kes >= 0),
  farmer_payout_kes numeric(12, 2) not null check (farmer_payout_kes >= 0),
  status text not null default 'pending_deposit' check (
    status in ('pending_deposit', 'confirmed', 'delivered', 'cancelled')
  ),
  reference_code text not null unique,
  created_at timestamptz not null default now(),
  constraint orders_payout_matches_commission check (farmer_payout_kes = total_kes - commission_kes)
);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  rater_id uuid not null references public.profiles (id) on delete cascade,
  rated_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  constraint ratings_one_per_order_per_rater unique (order_id, rater_id),
  constraint ratings_no_self_rating check (rater_id <> rated_id)
);

-- ----------------------------------------------------------------------------
-- 2. Indexes
-- ----------------------------------------------------------------------------

create index if not exists listings_active_grain_created_idx
  on public.listings (grain_type, created_at desc)
  where status = 'active';

create index if not exists listings_location_idx on public.listings (location);
create index if not exists listings_seller_idx on public.listings (seller_id);
create index if not exists orders_buyer_created_idx on public.orders (buyer_id, created_at desc);
create index if not exists orders_listing_idx on public.orders (listing_id);
create index if not exists ratings_rated_idx on public.ratings (rated_id);

-- ----------------------------------------------------------------------------
-- 3. Reference code generator: GL-XXXXXX (6 unambiguous uppercase characters)
-- ----------------------------------------------------------------------------

create or replace function public.generate_reference_code()
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  i integer;
begin
  loop
    candidate := 'GL-';
    for i in 1..6 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::integer, 1);
    end loop;
    exit when not exists (
      select 1 from public.orders where reference_code = candidate
    );
  end loop;
  return candidate;
end;
$$;

alter table public.orders
  alter column reference_code set default public.generate_reference_code();

-- ----------------------------------------------------------------------------
-- 4. Triggers
-- ----------------------------------------------------------------------------

-- Create a profile row whenever a new auth user signs up.
-- Expected user metadata (optional): phone, role, shop_name, location.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone, role, shop_name, location)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    case
      when new.raw_user_meta_data ->> 'role' in ('buyer', 'seller', 'admin')
        then new.raw_user_meta_data ->> 'role'
      else 'buyer'
    end,
    nullif(new.raw_user_meta_data ->> 'shop_name', ''),
    case
      when new.raw_user_meta_data ->> 'location' in ('Meru', 'Narok', 'Mwea', 'Nyeri')
        then new.raw_user_meta_data ->> 'location'
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.rating_avg / rating_count in sync with the ratings table.
create or replace function public.refresh_profile_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  affected_ids uuid[];
begin
  if tg_op = 'DELETE' then
    affected_ids := array[old.rated_id];
  elsif tg_op = 'UPDATE' then
    affected_ids := array[new.rated_id, old.rated_id];
  else
    affected_ids := array[new.rated_id];
  end if;

  update public.profiles p
  set
    rating_avg = coalesce(
      (
        select round(avg(r.stars)::numeric, 2)
        from public.ratings r
        where r.rated_id = p.id
      ),
      0
    ),
    rating_count = (
      select count(*)::integer
      from public.ratings r
      where r.rated_id = p.id
    )
  where p.id = any(affected_ids);

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists ratings_refresh_profile_rating on public.ratings;
create trigger ratings_refresh_profile_rating
  after insert or update or delete on public.ratings
  for each row execute function public.refresh_profile_rating();

-- ----------------------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.orders enable row level security;
alter table public.ratings enable row level security;

-- Profiles: public seller info is readable; users manage only their own row.
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Listings: public marketplace; sellers own their listings.
drop policy if exists "Listings are viewable by everyone" on public.listings;
create policy "Listings are viewable by everyone"
  on public.listings for select
  using (true);

drop policy if exists "Sellers can create their own listings" on public.listings;
create policy "Sellers can create their own listings"
  on public.listings for insert
  with check (
    auth.uid() = seller_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('seller', 'admin')
    )
  );

drop policy if exists "Sellers can update their own listings" on public.listings;
create policy "Sellers can update their own listings"
  on public.listings for update
  using (auth.uid() = seller_id)
  with check (auth.uid() = seller_id);

drop policy if exists "Sellers can delete their own listings" on public.listings;
create policy "Sellers can delete their own listings"
  on public.listings for delete
  using (auth.uid() = seller_id);

-- Orders: visible to the buyer and the listing's seller.
drop policy if exists "Buyers and sellers can view their orders" on public.orders;
create policy "Buyers and sellers can view their orders"
  on public.orders for select
  using (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.seller_id = auth.uid()
    )
  );

drop policy if exists "Buyers can create their own orders" on public.orders;
create policy "Buyers can create their own orders"
  on public.orders for insert
  with check (
    auth.uid() = buyer_id
    and exists (
      select 1 from public.listings l
      where l.id = listing_id and l.status = 'active'
    )
  );

-- NOTE (Phase 2): tighten status transitions with an RPC / Edge Function so
-- only a verified M-Pesa callback can set 'confirmed' and only the buyer can
-- set 'delivered', and stock is decremented atomically at the same time.
drop policy if exists "Buyers and sellers can update their orders" on public.orders;
create policy "Buyers and sellers can update their orders"
  on public.orders for update
  using (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.seller_id = auth.uid()
    )
  )
  with check (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.seller_id = auth.uid()
    )
  );

-- Ratings: public read (shown on listings); can only be created after delivery
-- by the buyer rating the seller, or the seller rating the buyer.
drop policy if exists "Ratings are viewable by everyone" on public.ratings;
create policy "Ratings are viewable by everyone"
  on public.ratings for select
  using (true);

drop policy if exists "Buyers and sellers can rate after delivery" on public.ratings;
create policy "Buyers and sellers can rate after delivery"
  on public.ratings for insert
  with check (
    auth.uid() = rater_id
    and exists (
      select 1
      from public.orders o
      join public.listings l on l.id = o.listing_id
      where o.id = order_id
        and o.status = 'delivered'
        and (
          (o.buyer_id = auth.uid() and rated_id = l.seller_id)
          or (l.seller_id = auth.uid() and rated_id = o.buyer_id)
        )
    )
  );

-- ----------------------------------------------------------------------------
-- 6. Grants (Supabase anon / authenticated roles)
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant select on public.listings to anon, authenticated;
grant select on public.ratings to anon, authenticated;
grant select on public.orders to authenticated;

grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.listings to authenticated;
grant insert, update on public.orders to authenticated;
grant insert on public.ratings to authenticated;

grant execute on function public.generate_reference_code() to authenticated;
