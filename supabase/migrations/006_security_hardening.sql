-- 006_security_hardening.sql
-- Hardens claim_shop_admin_access() to require email confirmation in auth.users
-- and restricts shop-media uploads to raster image MIME types (no active SVG scripts).

create or replace function public.claim_shop_admin_access()
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid;
  v_email text;
  v_confirmed boolean := false;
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

  -- Require verified email before claiming pre-assigned shop_admins access
  select (email_confirmed_at is not null) into v_confirmed
  from auth.users
  where id = v_uid
    and lower(email) = v_email;

  if coalesce(v_confirmed, false) = false then
    return false;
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

-- Restrict shop-media storage bucket to safe raster image formats
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'shop-media';

-- Pin explicit search_path on utility functions
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.storage_object_profile_id(object_name text)
returns uuid
language plpgsql
immutable
set search_path = public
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

notify pgrst, 'reload schema';
