-- Properties, who owns them, and admin-only access secrets.

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  address_line text,
  suburb text,
  town text,
  region text not null check (region in ('Taupō', 'Auckland')),
  bedrooms int check (bedrooms >= 0),
  bathrooms int check (bathrooms >= 0),
  sleeps int check (sleeps >= 0),
  summary text,
  highlights text[] not null default '{}',
  show_on_website boolean not null default false,
  featured boolean not null default false,
  -- Basis points: 1800 = 18%.
  management_fee_bps int check (management_fee_bps between 0 and 10000),
  -- Money is integer cents (NZD); GST is stored separately.
  cleaning_fee_cents bigint check (cleaning_fee_cents >= 0),
  cleaning_fee_gst_cents bigint check (cleaning_fee_gst_cents >= 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.properties enable row level security;
create index properties_organisation_id_idx on public.properties (organisation_id);
create trigger properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();

create table public.property_owners (
  property_id uuid not null references public.properties (id) on delete cascade,
  owner_id uuid not null references public.owners (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  share_bps int not null default 10000 check (share_bps between 1 and 10000),
  created_at timestamptz not null default now(),
  primary key (property_id, owner_id)
);
alter table public.property_owners enable row level security;
create index property_owners_owner_id_idx on public.property_owners (owner_id);

-- Door codes, Wi-Fi passwords and access notes: encrypted by the app, admin only.
create table public.property_access (
  property_id uuid primary key references public.properties (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  door_code_encrypted text,
  wifi_password_encrypted text,
  notes_encrypted text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.property_access enable row level security;
create trigger property_access_updated_at before update on public.property_access
  for each row execute function public.set_updated_at();
