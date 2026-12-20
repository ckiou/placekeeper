-- When an admin changes someone's role or organisation, copy it to the login's
-- app_metadata, so the next session token carries it. (The proxy's optimistic redirects
-- read the token; the Data Access Layer reads profiles.)
create or replace function private.sync_profile_to_auth()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('role', new.role::text, 'organisation_id', new.organisation_id::text)
  where id = new.id;
  return new;
end;
$$;

create trigger profiles_sync_to_auth
  after update of role, organisation_id on public.profiles
  for each row
  when (old.role is distinct from new.role or old.organisation_id is distinct from new.organisation_id)
  execute function private.sync_profile_to_auth();

revoke all on function private.sync_profile_to_auth() from public, anon, authenticated;
