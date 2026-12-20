-- Every stay from every channel in one table, plus unavailable dates.
-- check_in / check_out are Pacific/Auckland calendar dates (check_out is the departure day).

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  property_id uuid not null references public.properties (id) on delete cascade,
  channel_listing_id uuid references public.channel_listings (id) on delete set null,
  source public.booking_source not null,
  external_uid text,
  status public.booking_status not null default 'confirmed',
  -- Owners can see this. No other guest contact details are stored in version 1.
  guest_first_name text,
  guests int check (guests > 0),
  check_in date not null,
  check_out date not null,
  nights int generated always as (check_out - check_in) stored,
  currency text not null default 'NZD' check (currency = 'NZD'),
  -- Integer cents, GST stored separately. Null until the amounts are entered.
  gross_cents bigint check (gross_cents >= 0),
  gross_gst_cents bigint check (gross_gst_cents >= 0),
  channel_fee_cents bigint check (channel_fee_cents >= 0),
  channel_fee_gst_cents bigint check (channel_fee_gst_cents >= 0),
  cleaning_fee_cents bigint check (cleaning_fee_cents >= 0),
  cleaning_fee_gst_cents bigint check (cleaning_fee_gst_cents >= 0),
  amounts_entered_at timestamptz,
  -- Visible to the property's owners.
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (check_out > check_in),
  unique (channel_listing_id, external_uid)
);
alter table public.bookings enable row level security;
create index bookings_property_dates_idx on public.bookings (property_id, check_in);
create index bookings_organisation_id_idx on public.bookings (organisation_id);
create trigger bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  property_id uuid not null references public.properties (id) on delete cascade,
  starts_on date not null,
  -- Exclusive: the first day the property is available again.
  ends_on date not null,
  reason public.block_reason not null,
  source public.booking_source,
  external_uid text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on > starts_on)
);
alter table public.blocks enable row level security;
create index blocks_property_dates_idx on public.blocks (property_id, starts_on);
create trigger blocks_updated_at before update on public.blocks
  for each row execute function public.set_updated_at();
