-- Owner portal invites, and owners' payout details.

-- When the admin last sent this owner a portal invite. With owners.profile_id this gives
-- the status shown to the admin: Not invited, Invited, Active.
alter table public.owners add column invited_at timestamptz;

-- Owners no longer read owner_private_details directly. The portal reads their own row
-- on the server (after requireOwner()) and sends only masked values (•••• 1234) to the
-- browser. Ciphertext never needs to reach an owner's browser.
drop policy "owners read their private details" on public.owner_private_details;

-- The GST number is no secret, but it belongs with the other payout details.
alter table public.owner_private_details
  add constraint owner_private_details_gst_number_check check (length(gst_number) <= 20);

-- Portal status for the admin's owner list: when each owner's login was confirmed and
-- last used. Auth's own tables aren't exposed to the Data API, so this reads them for
-- admins only (other callers get no rows) and returns nothing else about the login.
create or replace function public.owner_login_status()
returns table (owner_id uuid, confirmed_at timestamptz, last_sign_in_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select o.id, u.email_confirmed_at, u.last_sign_in_at
  from public.owners o
  join auth.users u on u.id = o.profile_id
  where private.is_admin_of(o.organisation_id);
$$;
revoke all on function public.owner_login_status() from public, anon;
grant execute on function public.owner_login_status() to authenticated;
