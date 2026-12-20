-- Website appraisal requests. The public may insert but never read.

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  name text not null check (length(name) between 1 and 120),
  email text not null check (length(email) between 3 and 254),
  phone text check (length(phone) <= 40),
  address text check (length(address) <= 200),
  region text check (length(region) <= 60),
  bedrooms text check (length(bedrooms) <= 10),
  current_use text check (length(current_use) <= 60),
  message text check (length(message) <= 2000),
  status public.lead_status not null default 'new',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.leads enable row level security;
create index leads_organisation_created_idx on public.leads (organisation_id, created_at desc);
create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();
