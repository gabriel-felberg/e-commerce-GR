do $$
begin
  if to_regclass('public.orders') is null
    and to_regclass('public.pedidos') is not null then
    execute 'alter table public.pedidos rename to orders';
  end if;

  if to_regclass('public.profiles') is null
    and to_regclass('public.perfis') is not null then
    execute 'alter table public.perfis rename to profiles';
  end if;

  if to_regclass('public.storefront_config') is null
    and to_regclass('public."configuração_da_loja"') is not null then
    execute 'alter table public."configuração_da_loja" rename to storefront_config';
  end if;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '',
  phone text not null default '',
  latitude double precision,
  longitude double precision,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.storefront_config (
  id text primary key check (id = 'main'),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table if not exists public.orders (
  id text primary key,
  created_at timestamptz not null default now(),
  total numeric(10, 2) not null check (total >= 0),
  items jsonb not null check (
    case
      when jsonb_typeof(items) = 'array'
        then jsonb_array_length(items) between 1 and 30
      else false
    end
  ),
  customer_name text,
  customer_phone text,
  payment_method text check (
    payment_method is null or payment_method in ('pix', 'card', 'cash')
  ),
  created_by uuid references auth.users (id) on delete set null,
  check (customer_name is null or char_length(customer_name) between 1 and 120),
  check (customer_phone is null or char_length(customer_phone) between 7 and 32)
);

create index if not exists orders_created_at_idx
  on public.orders (created_at desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, phone, latitude, longitude)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'latitude', '')::double precision,
    nullif(new.raw_user_meta_data ->> 'longitude', '')::double precision
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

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

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists storefront_config_updated_at on public.storefront_config;
create trigger storefront_config_updated_at
  before update on public.storefront_config
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.storefront_config enable row level security;
alter table public.orders enable row level security;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'storefront_config', 'orders')
  loop
    execute format(
      'drop policy %I on %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  end loop;
end;
$$;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
revoke all on public.storefront_config from anon, authenticated;
grant select on public.storefront_config to anon, authenticated;
grant insert, update on public.storefront_config to authenticated;
revoke all on public.orders from anon, authenticated;
grant insert on public.orders to anon, authenticated;
grant select on public.orders to authenticated;

drop policy if exists "Users can read permitted profiles" on public.profiles;
create policy "Users can read permitted profiles"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Storefront configuration is public" on public.storefront_config;
create policy "Storefront configuration is public"
  on public.storefront_config for select to anon, authenticated
  using (true);

drop policy if exists "Admins can create storefront configuration" on public.storefront_config;
create policy "Admins can create storefront configuration"
  on public.storefront_config for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can update storefront configuration" on public.storefront_config;
create policy "Admins can update storefront configuration"
  on public.storefront_config for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can read orders" on public.orders;
create policy "Admins can read orders"
  on public.orders for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Visitors can submit order requests" on public.orders;
create policy "Visitors can submit order requests"
  on public.orders for insert to anon, authenticated
  with check (
    char_length(id) between 1 and 80
    and total >= 0
    and case
      when jsonb_typeof(items) = 'array'
        then jsonb_array_length(items) between 1 and 30
      else false
    end
    and (customer_name is null or char_length(customer_name) between 1 and 120)
    and (customer_phone is null or char_length(customer_phone) between 7 and 32)
    and (created_by is null or created_by = (select auth.uid()))
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and (select public.is_admin())
  );
