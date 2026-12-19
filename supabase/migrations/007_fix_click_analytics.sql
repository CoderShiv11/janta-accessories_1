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

notify pgrst, 'reload schema';