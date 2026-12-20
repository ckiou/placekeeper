-- A property's listing on a booking site, and the (secret) feed used to import its bookings.

create table public.channel_listings (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  property_id uuid not null references public.properties (id) on delete cascade,
  channel public.booking_source not null,
  public_url text check (public_url ~ '^https://'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, channel)
);
alter table public.channel_listings enable row level security;
create trigger channel_listings_updated_at before update on public.channel_listings
  for each row execute function public.set_updated_at();

-- Kept apart from channel_listings because an iCal export URL works like a password.
create table public.channel_feeds (
  channel_listing_id uuid primary key references public.channel_listings (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  provider public.channel_provider not null,
  ical_url text,
  last_synced_at timestamptz,
  last_sync_ok boolean,
  last_sync_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.channel_feeds enable row level security;
create trigger channel_feeds_updated_at before update on public.channel_feeds
  for each row execute function public.set_updated_at();
