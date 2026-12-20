-- Property owners (clients). An owner can exist before they have a login.

create table public.owners (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  profile_id uuid unique references public.profiles (id) on delete set null,
  display_name text not null,
  legal_name text,
  email text not null,
  phone text,
  gst_registered boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.owners enable row level security;
create index owners_organisation_id_idx on public.owners (organisation_id);
create unique index owners_org_email_idx on public.owners (organisation_id, lower(email));
create trigger owners_updated_at before update on public.owners
  for each row execute function public.set_updated_at();

-- Sensitive owner data. Values are encrypted by the app (AES-256-GCM) before saving,
-- so this table only ever holds ciphertext. Never log these columns.
create table public.owner_private_details (
  owner_id uuid primary key references public.owners (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  bank_account_encrypted text,
  ird_number_encrypted text,
  gst_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.owner_private_details enable row level security;
create trigger owner_private_details_updated_at before update on public.owner_private_details
  for each row execute function public.set_updated_at();
