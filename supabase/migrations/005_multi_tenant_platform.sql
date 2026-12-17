-- 005_multi_tenant_platform.sql
-- OTOSolutions Multi-Tenant SaaS Migration
-- Adds platform_owner vs shop_admin roles, per-shop admin assignments (shop_admins),
-- tenant-scoped Row Level Security (RLS), and neutral profile column defaults.
-- Does NOT rename existing columns or alter historical rows.

-- 1. Extend admin_users with role ('platform_owner' | 'shop_admin')
alter table public.admin_users
  add column if not exists role text;

-- Promote any pre-existing admin_users (initial setup owner) to platform_owner
update public.admin_users
set role = 'platform_owner'
where role is null;

alter table public.admin_users
  alter column role set default 'shop_admin',
  alter column role set not null;

alter table public.admin_users
  drop constraint if exists admin_users_role_check;

alter table public.admin_users
  add constraint admin_users_role_check
  check (role in ('platform_owner', 'shop_admin'));

-- 2. Per-shop independent administrator mapping
create table if not exists public.shop_admins (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.shop_admins enable row level security;

create unique index if not exists idx_shop_admins_profile_email_unique
  on public.shop_admins (profile_id, lower(trim(email)));

create index if not exists idx_shop_admins_user_id
  on public.shop_admins (user_id);

create index if not exists idx_shop_admins_email
  on public.shop_admins (lower(trim(email)));

-- 3. Ensure all required columns exist (for databases that had an earlier schema) and neutralize defaults
alter table public.profiles
  add column if not exists shop_name text not null default '',
  add column if not exists username text,
  add column if not exists tagline text not null default '',
  add column if not exists description text not null default '',
  add column if not exists address text not null default '',
  add column if not exists profile_image text not null default '',
  add column if not exists cover_image text not null default '',
  add column if not exists show_cover_image boolean not null default false,
  add column if not exists phone text not null default '',
  add column if not exists whatsapp_number text not null default '',
  add column if not exists email text not null default '',
  add column if not exists instagram_username text not null default '',
  add column if not exists business_hours text not null default '',
  add column if not exists category text not null default '',
  add column if not exists verified_badge boolean not null default false,
  add column if not exists is_published boolean not null default true;

alter table public.profiles
  alter column shop_name set default '',
  alter column username drop default,
  alter column tagline set default '',
  alter column instagram_username set default '',
  alter column business_hours set default '',
  alter column category set default '';

create index if not exists idx_profiles_is_published on public.profiles (is_published);

alter table public.links
  add column if not exists description text not null default '',
  add column if not exists platform text not null default 'custom',
  add column if not exists icon text not null default 'custom',
  add column if not exists is_active boolean not null default true,
  add column if not exists display_order integer not null default 0,
  add column if not exists featured boolean not null default false,
  add column if not exists custom_bg_color text,
  add column if not exists custom_text_color text;

alter table public.appearance
  add column if not exists theme text not null default 'dark-premium',
  add column if not exists background_type text not null default 'gradient',
  add column if not exists background_color text not null default '#09090B',
  add column if not exists background_gradient text not null default 'linear-gradient(160deg, #09090B 0%, #111827 55%, #0F172A 100%)',
  add column if not exists background_image text not null default '',
  add column if not exists background_overlay_opacity numeric(3,2) not null default 0.65,
  add column if not exists button_color text not null default '#18181B',
  add column if not exists button_text_color text not null default '#F8FAFC',
  add column if not exists button_border_color text not null default '#27272A',
  add column if not exists text_color text not null default '#F8FAFC',
  add column if not exists muted_text_color text not null default '#94A3B8',
  add column if not exists accent_color text not null default '#38BDF8',
  add column if not exists card_bg_color text not null default 'rgba(24, 24, 27, 0.85)',
  add column if not exists button_style text not null default 'lg',
  add column if not exists button_radius text not null default 'lg',
  add column if not exists button_shadow text not null default 'medium',
  add column if not exists font_style text not null default 'jakarta',
  add column if not exists profile_shape text not null default 'circle',
  add column if not exists animation_style text not null default 'slide';

-- 4. Authorization Helper Functions
create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and role = 'platform_owner'
  );
$$;

create or replace function public.can_manage_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_platform_owner()
    or exists (
      select 1
      from public.shop_admins sa
      where sa.profile_id = p_profile_id
        and sa.user_id = auth.uid()
    );
$$;

-- Keep legacy is_admin() accurate for any platform owner or assigned shop admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and role in ('platform_owner', 'shop_admin')
  );
$$;

-- Safe helper for storage RLS to extract profile UUID from 'profiles/<uuid>/...'
create or replace function public.storage_object_profile_id(object_name text)
returns uuid
language plpgsql
immutable
as $$
declare
  v_parts text[];
begin
  if object_name is null then
    return null;
  end if;
  if object_name !~ '^profiles/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/' then
    return null;
  end if;
  v_parts := string_to_array(object_name, '/');
  return v_parts[2]::uuid;
end;
$$;

-- Platform owner assigns an independent shop admin by email.
-- If that user already exists in auth.users, links user_id and admin_users immediately.
create or replace function public.assign_shop_admin(p_profile_id uuid, p_email text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text;
  v_uid uuid;
begin
  if not public.is_platform_owner() then
    raise exception 'Only the OTOSolutions platform owner can assign shop administrators.';
  end if;

  v_email := lower(trim(p_email));
  if v_email = '' or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Valid administrator email is required.';
  end if;

  select id into v_uid
  from auth.users
  where lower(email) = v_email
  limit 1;

  insert into public.shop_admins (profile_id, user_id, email)
  values (p_profile_id, v_uid, v_email)
  on conflict (profile_id, lower(trim(email)))
  do update set user_id = coalesce(excluded.user_id, public.shop_admins.user_id);

  if v_uid is not null then
    insert into public.admin_users (user_id, email, role)
    values (v_uid, v_email, 'shop_admin')
    on conflict (user_id) do nothing;
  end if;

  return true;
end;
$$;

revoke all on function public.assign_shop_admin(uuid, text) from public;
grant execute on function public.assign_shop_admin(uuid, text) to authenticated;

-- Allows a newly created shop admin (pre-assigned in shop_admins by email) to link their auth.uid() on sign-in
create or replace function public.claim_shop_admin_access()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_email text;
  v_claimed boolean := false;
begin
  v_uid := auth.uid();
  v_email := lower(trim(coalesce(auth.jwt() ->> 'email', '')));

  if v_uid is null or v_email = '' then
    return false;
  end if;

  if exists (select 1 from public.admin_users where user_id = v_uid) then
    return true;
  end if;

  if exists (
    select 1
    from public.shop_admins
    where lower(trim(email)) = v_email
  ) then
    update public.shop_admins
    set user_id = v_uid
    where lower(trim(email)) = v_email
      and (user_id is null or user_id = v_uid);

    insert into public.admin_users (user_id, email, role)
    values (v_uid, v_email, 'shop_admin')
    on conflict (user_id) do nothing;

    v_claimed := true;
  end if;

  return v_claimed;
end;
$$;

revoke all on function public.claim_shop_admin_access() from public;
grant execute on function public.claim_shop_admin_access() to authenticated;

-- 5. Updated Multi-Tenant Row Level Security Policies

-- admin_users
drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_platform_owner());

drop policy if exists "Platform owner can manage shop admin users" on public.admin_users;
create policy "Platform owner can manage shop admin users"
  on public.admin_users
  for all
  to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

-- shop_admins
drop policy if exists "Shop admins and platform owner can view shop assignments" on public.shop_admins;
create policy "Shop admins and platform owner can view shop assignments"
  on public.shop_admins
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_platform_owner());

drop policy if exists "Platform owner can manage shop assignments" on public.shop_admins;
create policy "Platform owner can manage shop assignments"
  on public.shop_admins
  for all
  to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

-- profiles
drop policy if exists "Public can view published profiles" on public.profiles;
create policy "Public can view published profiles"
  on public.profiles
  for select
  to anon, authenticated
  using (is_published = true or public.can_manage_profile(id));

drop policy if exists "Admin can insert profiles" on public.profiles;
create policy "Admin can insert profiles"
  on public.profiles
  for insert
  to authenticated
  with check (public.is_platform_owner());

drop policy if exists "Admin can update profiles" on public.profiles;
create policy "Admin can update profiles"
  on public.profiles
  for update
  to authenticated
  using (public.can_manage_profile(id))
  with check (public.can_manage_profile(id));

drop policy if exists "Admin can delete profiles" on public.profiles;
create policy "Admin can delete profiles"
  on public.profiles
  for delete
  to authenticated
  using (public.is_platform_owner());

-- links
drop policy if exists "Public can view active links" on public.links;
create policy "Public can view active links"
  on public.links
  for select
  to anon, authenticated
  using (
    (
      is_active = true
      and exists (
        select 1
        from public.profiles p
        where p.id = links.profile_id
          and p.is_published = true
      )
    )
    or public.can_manage_profile(profile_id)
  );

drop policy if exists "Admin can insert links" on public.links;
create policy "Admin can insert links"
  on public.links
  for insert
  to authenticated
  with check (public.can_manage_profile(profile_id));

drop policy if exists "Admin can update links" on public.links;
create policy "Admin can update links"
  on public.links
  for update
  to authenticated
  using (public.can_manage_profile(profile_id))
  with check (public.can_manage_profile(profile_id));

drop policy if exists "Admin can delete links" on public.links;
create policy "Admin can delete links"
  on public.links
  for delete
  to authenticated
  using (public.can_manage_profile(profile_id));

-- appearance
drop policy if exists "Public can view published appearance" on public.appearance;
create policy "Public can view published appearance"
  on public.appearance
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = appearance.profile_id
        and p.is_published = true
    )
    or public.can_manage_profile(profile_id)
  );

drop policy if exists "Admin can insert appearance" on public.appearance;
create policy "Admin can insert appearance"
  on public.appearance
  for insert
  to authenticated
  with check (public.can_manage_profile(profile_id));

drop policy if exists "Admin can update appearance" on public.appearance;
create policy "Admin can update appearance"
  on public.appearance
  for update
  to authenticated
  using (public.can_manage_profile(profile_id))
  with check (public.can_manage_profile(profile_id));

drop policy if exists "Admin can delete appearance" on public.appearance;
create policy "Admin can delete appearance"
  on public.appearance
  for delete
  to authenticated
  using (public.can_manage_profile(profile_id));

-- link_clicks
drop policy if exists "Admin can view link clicks" on public.link_clicks;
create policy "Admin can view link clicks"
  on public.link_clicks
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.links l
      where l.id = link_clicks.link_id
        and public.can_manage_profile(l.profile_id)
    )
  );

drop policy if exists "Admin can delete link clicks" on public.link_clicks;
create policy "Admin can delete link clicks"
  on public.link_clicks
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.links l
      where l.id = link_clicks.link_id
        and public.can_manage_profile(l.profile_id)
    )
  );

-- storage.objects (shop-media bucket scoped by profile_id path)
drop policy if exists "Admin can upload shop media" on storage.objects;
create policy "Admin can upload shop media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'shop-media'
    and (
      public.is_platform_owner()
      or public.can_manage_profile(public.storage_object_profile_id(name))
    )
  );

drop policy if exists "Admin can update shop media" on storage.objects;
create policy "Admin can update shop media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'shop-media'
    and (
      public.is_platform_owner()
      or public.can_manage_profile(public.storage_object_profile_id(name))
    )
  )
  with check (
    bucket_id = 'shop-media'
    and (
      public.is_platform_owner()
      or public.can_manage_profile(public.storage_object_profile_id(name))
    )
  );

drop policy if exists "Admin can delete shop media" on storage.objects;
create policy "Admin can delete shop media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'shop-media'
    and (
      public.is_platform_owner()
      or public.can_manage_profile(public.storage_object_profile_id(name))
    )
  );

notify pgrst, 'reload schema';
