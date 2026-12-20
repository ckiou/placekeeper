-- Helper functions used by RLS policies. They live in the `private` schema, which the
-- Data API does not expose, and run as security definer so policies can look up the
-- caller's profile without recursing into RLS.

create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

-- The organisation of the signed-in user, or null.
create or replace function private.my_organisation_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select p.organisation_id from public.profiles p where p.id = auth.uid();
$$;

-- True when the signed-in user is an admin (of any organisation).
create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- True when the signed-in user is an admin of the given organisation.
create or replace function private.is_admin_of(org uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.organisation_id = org
  );
$$;

-- The owners.id linked to the signed-in user, or null.
create or replace function private.my_owner_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select o.id
  from public.owners o
  join public.profiles p on p.id = o.profile_id
  where o.profile_id = auth.uid() and p.role = 'owner';
$$;

-- True when the signed-in user is an owner of the given property.
create or replace function private.owns_property(target_property_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.property_owners po
    where po.property_id = target_property_id
      and po.owner_id = private.my_owner_id()
  );
$$;

revoke all on all functions in schema private from public;
grant execute on function
  private.my_organisation_id(),
  private.is_admin(),
  private.is_admin_of(uuid),
  private.my_owner_id(),
  private.owns_property(uuid)
to anon, authenticated, service_role;
