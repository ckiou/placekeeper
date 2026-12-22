-- Team users: admins added, and their access turned off and on, from the admin portal.
--
-- Access is turned off rather than the login deleted, so statements and website edits
-- still show who made them (statements.issued_by), and it can be turned back on.

alter table public.profiles add column deactivated_at timestamptz;
comment on column public.profiles.deactivated_at is
  'When an admin turned this team login off. RLS then treats it as having no access.';

-- Team logins only. Owner logins are managed from the owner's own page.
alter table public.profiles add constraint profiles_deactivated_admins_only_check
  check (deactivated_at is null or role = 'admin');

-- A turned-off login has no access from its very next query, even while its session
-- token is still valid (tokens last up to an hour).
create or replace function private.my_organisation_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select p.organisation_id from public.profiles p
  where p.id = auth.uid() and p.deactivated_at is null;
$$;

create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.deactivated_at is null
  );
$$;

create or replace function private.is_admin_of(org uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.organisation_id = org
      and p.deactivated_at is null
  );
$$;

-- As before, plus: nobody can turn their own login off or on, and only an admin of the
-- organisation can do it to someone else. As nobody can remove themselves, there is
-- always at least one admin left. The lock makes two admins who remove each other at the
-- same moment take turns, so the second one is refused.
create or replace function private.guard_profile_update()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new; -- service role, migrations and auth triggers
  end if;

  if new.id is distinct from old.id or new.email is distinct from old.email then
    raise exception 'profiles.id and profiles.email cannot be changed here'
      using errcode = '42501';
  end if;

  if new.role is distinct from old.role
    or new.organisation_id is distinct from old.organisation_id
    or new.deactivated_at is distinct from old.deactivated_at then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('profiles_access'));
    if old.id = auth.uid() or not private.is_admin_of(old.organisation_id) then
      raise exception 'You cannot change this role, organisation or access'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

-- Turning a login off also bans it in Supabase Auth (no new logins or email links) and
-- ends its sessions, in the same transaction. Turning it on lifts the ban.
create or replace function private.sync_profile_access_to_auth()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.deactivated_at is null then
    update auth.users set banned_until = null where id = new.id;
  else
    update auth.users set banned_until = now() + interval '100 years' where id = new.id;
    delete from auth.sessions where user_id = new.id;
  end if;
  return new;
end;
$$;

create trigger profiles_sync_access_to_auth
  after update of deactivated_at on public.profiles
  for each row
  when ((old.deactivated_at is null) is distinct from (new.deactivated_at is null))
  execute function private.sync_profile_access_to_auth();

revoke all on function private.sync_profile_access_to_auth() from public, anon, authenticated;

-- Invite and login times for the Users page. Like owner_login_status(): admins only
-- (other callers get no rows), and nothing else about the login.
create or replace function public.team_login_status()
returns table (user_id uuid, invited_at timestamptz, confirmed_at timestamptz, last_sign_in_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select p.id, u.invited_at, u.email_confirmed_at, u.last_sign_in_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'admin' and private.is_admin_of(p.organisation_id);
$$;
revoke all on function public.team_login_status() from public, anon;
grant execute on function public.team_login_status() to authenticated;
