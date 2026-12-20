-- Creates a profile when a login gets its role, and stops anyone changing their own role.
--
-- The role and organisation come from auth.users.raw_app_meta_data, which only the
-- server (service role: invites and the admin:create script) can set. user_metadata,
-- which a user can edit, is never used for access.
--
-- Supabase Auth's admin API creates the login first and adds app_metadata in a second
-- write, so this runs on insert AND when app_metadata changes, and is safe to run twice.

create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_app_meta_data, '{}'::jsonb);
  new_role text := meta ->> 'role';
  org uuid := nullif(meta ->> 'organisation_id', '')::uuid;
begin
  if new_role is null or new_role not in ('admin', 'owner') then
    -- No role: the login gets no profile and therefore no access.
    return new;
  end if;

  if org is null then
    -- Version 1 has one organisation.
    select o.id into org from public.organisations o order by o.created_at limit 1;
  end if;
  if org is null then
    raise exception 'No organisation exists for the new % login', new_role;
  end if;

  -- An existing profile is left alone: after that, roles change only through profiles
  -- (by an admin), which copies them back to app_metadata.
  insert into public.profiles (id, organisation_id, role, email, full_name)
  values (new.id, org, new_role::public.app_role, new.email, meta ->> 'full_name')
  on conflict (id) do nothing;

  if new_role = 'owner' and meta ? 'owner_id' then
    update public.owners o
    set profile_id = new.id
    where o.id = (meta ->> 'owner_id')::uuid
      and o.organisation_id = org
      and o.profile_id is null
      and exists (select 1 from public.profiles p where p.id = new.id and p.role = 'owner');
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger on_auth_user_app_metadata_changed
  after update of raw_app_meta_data on auth.users
  for each row when (old.raw_app_meta_data is distinct from new.raw_app_meta_data)
  execute function private.handle_new_user();

-- Keep profiles.email in step when a login's email changes.
create or replace function private.handle_user_email_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();

-- Guard role, organisation and email on profiles. Through the Data API:
--  * nobody can change their own role or organisation;
--  * only an admin of the organisation can change someone else's;
--  * email only changes through Supabase Auth (the trigger above).
-- Security invoker on purpose: current_user must be the caller's role, not the owner's.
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

  if new.role is distinct from old.role or new.organisation_id is distinct from old.organisation_id then
    if old.id = auth.uid() or not private.is_admin_of(old.organisation_id) then
      raise exception 'You cannot change this role or organisation'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function private.guard_profile_update();

revoke all on function
  private.handle_new_user(),
  private.handle_user_email_change(),
  private.guard_profile_update()
from public, anon, authenticated;
