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
