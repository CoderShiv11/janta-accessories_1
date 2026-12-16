-- 001_initial_schema.sql
-- Janta Accessories: Production PostgreSQL schema, functions, indexes, and Row Level Security (RLS)

create extension if not exists pgcrypto;

-- 1. Authorized Admin Users Table
-- Only users listed here (manually added by the shop owner after creating the Auth user in Supabase Dashboard)
-- are authorized to access and mutate shop data.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Helper function to verify whether the current authenticated user is an authorized shop admin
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
  );
$$;

-- 2. Profiles Table
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  shop_name text not null default 'Janta Accessories',
  username text not null unique default 'jantaaccessories',
  tagline text not null default 'Mobile Accessories | Gadgets | Best Service',
  description text not null default '',
  address text not null default '',
  profile_image text not null default '',
  cover_image text not null default '',
  show_cover_image boolean not null default true,
  phone text not null default '',
  whatsapp_number text not null default '',
  email text not null default '',
  instagram_username text not null default 'jantaaccessories',
  business_hours text not null default 'Mon – Sun: 10:00 AM – 9:30 PM',
  category text not null default 'Mobile Accessories & Gadgets',
  verified_badge boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create index if not exists idx_profiles_is_published on public.profiles (is_published);

-- 3. Links Table
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  url text not null,
  description text not null default '',
  platform text not null default 'custom',
  icon text not null default 'custom',
  is_active boolean not null default true,
  display_order integer not null default 0,
  featured boolean not null default false,
  custom_bg_color text,
  custom_text_color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint links_title_nonempty check (char_length(trim(title)) > 0),
  constraint links_url_safe check (
    url ~* '^(https?://|tel:|mailto:)'
  )
);

alter table public.links enable row level security;

create unique index if not exists idx_links_profile_title_unique
  on public.links (profile_id, lower(trim(title)));

create index if not exists idx_links_profile_order
  on public.links (profile_id, display_order asc);

create index if not exists idx_links_profile_active
  on public.links (profile_id, is_active);

-- 4. Appearance Table
create table if not exists public.appearance (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  theme text not null default 'dark-premium',
  background_type text not null default 'gradient',
  background_color text not null default '#09090B',
  background_gradient text not null default 'linear-gradient(160deg, #09090B 0%, #111827 55%, #0F172A 100%)',
  background_image text not null default '',
  background_overlay_opacity numeric(3,2) not null default 0.65,
  button_color text not null default '#18181B',
  button_text_color text not null default '#F8FAFC',
  button_border_color text not null default '#27272A',
  text_color text not null default '#F8FAFC',
  muted_text_color text not null default '#94A3B8',
  accent_color text not null default '#38BDF8',
  card_bg_color text not null default 'rgba(24, 24, 27, 0.85)',
  button_style text not null default 'lg',
  button_radius text not null default 'lg',
  button_shadow text not null default 'medium',
  font_style text not null default 'jakarta',
  profile_shape text not null default 'circle',
  animation_style text not null default 'slide',
  updated_at timestamptz not null default now()
);

alter table public.appearance enable row level security;

-- 5. Link Clicks Table (Analytics)
create table if not exists public.link_clicks (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.links(id) on delete cascade,
  clicked_at timestamptz not null default now()
);

alter table public.link_clicks enable row level security;

create index if not exists idx_link_clicks_link_id
  on public.link_clicks (link_id, clicked_at desc);

create index if not exists idx_link_clicks_clicked_at
  on public.link_clicks (clicked_at desc);

-- 6. Automatic updated_at Trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_links_updated_at on public.links;
create trigger trg_links_updated_at
  before update on public.links
  for each row execute function public.set_updated_at();

drop trigger if exists trg_appearance_updated_at on public.appearance;
create trigger trg_appearance_updated_at
  before update on public.appearance
  for each row execute function public.set_updated_at();

-- 7. Controlled Click Recording Function (prevents arbitrary client inserts into link_clicks)
create or replace function public.record_link_click(p_link_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_valid boolean;
begin
  select exists (
    select 1
    from public.links l
    join public.profiles p on p.id = l.profile_id
    where l.id = p_link_id
      and l.is_active = true
      and p.is_published = true
  ) into v_valid;

  if not v_valid then
    return false;
  end if;

  insert into public.link_clicks (link_id)
  values (p_link_id);

  return true;
end;
$$;

revoke all on function public.record_link_click(uuid) from public;
grant execute on function public.record_link_click(uuid) to anon, authenticated;

-- 8. Row Level Security Policies

-- admin_users: authenticated users can only check their own row
drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid());

-- profiles: public read only if published; admin full access
drop policy if exists "Public can view published profiles" on public.profiles;
create policy "Public can view published profiles"
  on public.profiles
  for select
  to anon, authenticated
  using (is_published = true or public.is_admin());

drop policy if exists "Admin can insert profiles" on public.profiles;
create policy "Admin can insert profiles"
  on public.profiles
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admin can update profiles" on public.profiles;
create policy "Admin can update profiles"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin can delete profiles" on public.profiles;
create policy "Admin can delete profiles"
  on public.profiles
  for delete
  to authenticated
  using (public.is_admin());

-- links: public read only active links of published profiles; admin full access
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
    or public.is_admin()
  );

drop policy if exists "Admin can insert links" on public.links;
create policy "Admin can insert links"
  on public.links
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admin can update links" on public.links;
create policy "Admin can update links"
  on public.links
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin can delete links" on public.links;
create policy "Admin can delete links"
  on public.links
  for delete
  to authenticated
  using (public.is_admin());

-- appearance: public read for published profiles; admin full access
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
    or public.is_admin()
  );

drop policy if exists "Admin can insert appearance" on public.appearance;
create policy "Admin can insert appearance"
  on public.appearance
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admin can update appearance" on public.appearance;
create policy "Admin can update appearance"
  on public.appearance
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin can delete appearance" on public.appearance;
create policy "Admin can delete appearance"
  on public.appearance
  for delete
  to authenticated
  using (public.is_admin());

-- link_clicks: admin can read & delete analytics; inserts happen only via controlled record_link_click() RPC
drop policy if exists "Admin can view link clicks" on public.link_clicks;
create policy "Admin can view link clicks"
  on public.link_clicks
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admin can delete link clicks" on public.link_clicks;
create policy "Admin can delete link clicks"
  on public.link_clicks
  for delete
  to authenticated
  using (public.is_admin());
