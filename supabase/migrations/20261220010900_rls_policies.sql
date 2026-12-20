-- Row-level security policies. RLS is already enabled on every table (deny by default);
-- these policies are the only ways in. Admin access is always scoped to the admin's own
-- organisation. Owners only ever read, and only their own rows.

-- organisations
create policy "members read their organisation" on public.organisations
  for select to authenticated using (id = (select private.my_organisation_id()));
create policy "admins update their organisation" on public.organisations
  for update to authenticated
  using ((select private.is_admin_of(id)))
  with check ((select private.is_admin_of(id)));

-- profiles (role and organisation changes are guarded by a trigger as well)
create policy "users read own profile; admins read all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin_of(organisation_id)));
create policy "users update own profile; admins update all" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin_of(organisation_id)))
  with check (id = (select auth.uid()) or (select private.is_admin_of(organisation_id)));

-- owners
create policy "admins manage owners" on public.owners
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read themselves" on public.owners
  for select to authenticated using (profile_id = (select auth.uid()));

-- owner_private_details
create policy "admins manage owner private details" on public.owner_private_details
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read their private details" on public.owner_private_details
  for select to authenticated using (owner_id = (select private.my_owner_id()));

-- properties
create policy "admins manage properties" on public.properties
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read their properties" on public.properties
  for select to authenticated using ((select private.owns_property(id)));
create policy "public reads listed properties" on public.properties
  for select to anon using (show_on_website and archived_at is null);

-- property_owners
create policy "admins manage property owners" on public.property_owners
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read their property links" on public.property_owners
  for select to authenticated using (owner_id = (select private.my_owner_id()));

-- property_access: admin only
create policy "admins manage property access" on public.property_access
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));

-- channel_listings
create policy "admins manage channel listings" on public.channel_listings
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read their listings" on public.channel_listings
  for select to authenticated using ((select private.owns_property(property_id)));
create policy "public reads active listings of listed properties" on public.channel_listings
  for select to anon using (
    active and exists (
      select 1 from public.properties p
      where p.id = channel_listings.property_id and p.show_on_website and p.archived_at is null
    )
  );

-- channel_feeds: admin only (the import uses the service role)
create policy "admins manage channel feeds" on public.channel_feeds
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));

-- bookings
create policy "admins manage bookings" on public.bookings
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read bookings of their properties" on public.bookings
  for select to authenticated using ((select private.owns_property(property_id)));

-- blocks
create policy "admins manage blocks" on public.blocks
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read blocks of their properties" on public.blocks
  for select to authenticated using ((select private.owns_property(property_id)));

-- leads: anyone may submit a new lead; nobody but admins can read them
create policy "anyone submits a new lead" on public.leads
  for insert to anon, authenticated
  with check (status = 'new' and admin_notes is null);
create policy "admins manage leads" on public.leads
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
