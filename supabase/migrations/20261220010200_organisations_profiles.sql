-- The business, and one profile per login.

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  gst_registered boolean not null default false,
  gst_number text,
  timezone text not null default 'Pacific/Auckland',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.organisations enable row level security;
create trigger organisations_updated_at before update on public.organisations
  for each row execute function public.set_updated_at();

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  role public.app_role not null,
  full_name text,
  email text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create index profiles_organisation_id_idx on public.profiles (organisation_id);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

comment on column public.profiles.role is
  'Set from server-only app_metadata when the login is created. Users can never change their own role.';
