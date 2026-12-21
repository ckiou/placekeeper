-- Booking money moves to an admin-only table, so owners never receive amounts before
-- their statement (decided 21/12/2026). Owners keep reading bookings: dates, nights,
-- guest first name, guests, channel and the note for the owner.

create table public.booking_private_details (
  booking_id uuid primary key references public.bookings (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  -- Integer cents, GST-inclusive, with the GST part stored separately (src/lib/gst.ts).
  gross_cents bigint check (gross_cents >= 0),
  gross_gst_cents bigint check (gross_gst_cents >= 0),
  channel_fee_cents bigint check (channel_fee_cents >= 0),
  channel_fee_gst_cents bigint check (channel_fee_gst_cents >= 0),
  cleaning_fee_cents bigint check (cleaning_fee_cents >= 0),
  cleaning_fee_gst_cents bigint check (cleaning_fee_gst_cents >= 0),
  amounts_entered_at timestamptz,
  -- Never shown to owners.
  admin_notes text check (length(admin_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (gross_gst_cents is null or gross_gst_cents <= gross_cents),
  check (channel_fee_gst_cents is null or channel_fee_gst_cents <= channel_fee_cents),
  check (cleaning_fee_gst_cents is null or cleaning_fee_gst_cents <= cleaning_fee_cents)
);
alter table public.booking_private_details enable row level security;
create index booking_private_details_organisation_id_idx on public.booking_private_details (organisation_id);
create trigger booking_private_details_updated_at before update on public.booking_private_details
  for each row execute function public.set_updated_at();

create policy "admins manage booking private details" on public.booking_private_details
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));

-- Move any amounts already entered, then drop the money columns from bookings.
insert into public.booking_private_details (
  booking_id, organisation_id, gross_cents, gross_gst_cents, channel_fee_cents,
  channel_fee_gst_cents, cleaning_fee_cents, cleaning_fee_gst_cents, amounts_entered_at
)
select id, organisation_id, gross_cents, gross_gst_cents, channel_fee_cents,
  channel_fee_gst_cents, cleaning_fee_cents, cleaning_fee_gst_cents, amounts_entered_at
from public.bookings
where amounts_entered_at is not null or gross_cents is not null;

alter table public.bookings
  drop column gross_cents,
  drop column gross_gst_cents,
  drop column channel_fee_cents,
  drop column channel_fee_gst_cents,
  drop column cleaning_fee_cents,
  drop column cleaning_fee_gst_cents,
  drop column amounts_entered_at;

-- Visible to owners: keep it short and plain.
alter table public.bookings
  add constraint bookings_notes_length check (length(notes) <= 1000),
  add constraint bookings_guest_first_name_length check (length(guest_first_name) <= 60),
  add constraint bookings_guests_max check (guests <= 50);

alter table public.blocks
  add constraint blocks_note_length check (length(note) <= 500);

-- Imported "not available" dates update rather than duplicate on each sync.
create unique index blocks_imported_uid_idx on public.blocks (property_id, source, external_uid)
  where external_uid is not null;

-- Sync health for each feed. An error is a short code, never the feed address.
alter table public.channel_feeds
  add column consecutive_failures int not null default 0,
  add constraint channel_feeds_ical_url_https check (ical_url ~ '^https://'),
  add constraint channel_feeds_last_sync_error_length check (length(last_sync_error) <= 100);
