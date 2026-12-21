-- Milestone 5: monthly owner statements (decided 21/12/2026).
--
-- A statement is one owner's month: stays that check out in that month (Pacific/Auckland),
-- worked out by src/lib/statements/calculate.ts with every GST figure from src/lib/gst.ts.
-- Drafts are worked out again from current data whenever they're refreshed. Issuing
-- snapshots the rates, names and lines, so an issued statement is reproducible from its
-- own rows and is never changed: a correction voids it and a new one is issued.

-- Statement settings on the organisation (gst_registered and gst_number already exist).
-- ACCOUNTANT TO CONFIRM: the rates and the listing-intermediary treatment (see gst.ts).
alter table public.organisations
  add column gst_rate_bps int not null default 1500 check (gst_rate_bps between 0 and 10000),
  add column flat_rate_credit_bps int not null default 850 check (flat_rate_credit_bps between 0 and 10000),
  add column statement_footer text check (length(statement_footer) <= 500),
  add constraint organisations_gst_number_length check (length(gst_number) <= 20);

create table public.statements (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  owner_id uuid not null references public.owners (id),
  period_month date not null check (extract(day from period_month) = 1),
  status public.statement_status not null default 'draft',
  -- Set when issued, e.g. PK-2027-01-0003.
  number text check (number ~ '^PK-[0-9]{4}-[0-9]{2}-[0-9]{4}$'),
  -- Snapshots (refreshed on drafts, fixed once issued).
  owner_name text not null check (length(owner_name) <= 200),
  owner_gst_registered boolean not null,
  business_gst_registered boolean not null,
  business_gst_number text check (length(business_gst_number) <= 20),
  gst_rate_bps int not null check (gst_rate_bps between 0 and 10000),
  flat_rate_credit_bps int not null check (flat_rate_credit_bps between 0 and 10000),
  footer text check (length(footer) <= 500),
  -- Totals in integer cents (NZD). The lines add up to these.
  gross_cents bigint not null default 0,
  channel_fees_cents bigint not null default 0,
  cleaning_cents bigint not null default 0,
  management_fee_cents bigint not null default 0,
  gst_cents bigint not null default 0,
  flat_rate_credit_cents bigint not null default 0,
  adjustments_cents bigint not null default 0,
  net_payout_cents bigint not null default 0,
  stays int not null default 0,
  pdf_path text check (pdf_path ~ '^[0-9a-f-]{36}/[0-9]{4}-[0-9]{2}-PK-[0-9]{4}-[0-9]{2}-[0-9]{4}\.pdf$'),
  issued_at timestamptz,
  issued_by uuid references public.profiles (id),
  emailed_at timestamptz,
  voided_at timestamptz,
  void_reason text check (length(void_reason) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or (number is not null and issued_at is not null and pdf_path is not null)),
  check (status <> 'void' or (voided_at is not null and void_reason is not null))
);
alter table public.statements enable row level security;
create unique index statements_one_live_per_owner_month on public.statements (owner_id, period_month)
  where status <> 'void';
create unique index statements_number_key on public.statements (organisation_id, number) where number is not null;
create index statements_organisation_month_idx on public.statements (organisation_id, period_month);
create trigger statements_updated_at before update on public.statements
  for each row execute function public.set_updated_at();

create table public.statement_lines (
  id uuid primary key default gen_random_uuid(),
  statement_id uuid not null references public.statements (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  property_id uuid not null references public.properties (id),
  property_name text not null check (length(property_name) <= 200),
  booking_id uuid references public.bookings (id) on delete set null,
  stay_check_in date,
  stay_check_out date,
  line_type public.statement_line_type not null,
  description text not null check (length(description) between 1 and 200),
  -- Signed: money to the owner is positive, deductions negative.
  amount_cents bigint not null,
  gst_cents bigint not null default 0,
  is_manual boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  check (is_manual = (line_type = 'adjustment'))
);
alter table public.statement_lines enable row level security;
create index statement_lines_statement_idx on public.statement_lines (statement_id, sort_order);
create index statement_lines_organisation_idx on public.statement_lines (organisation_id);

-- Issued statements never change, except to record the email or to be voided.
create or replace function private.guard_statement_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  editable constant text[] := array['status', 'voided_at', 'void_reason', 'emailed_at', 'updated_at'];
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'Issued statements can''t be deleted; void them instead' using errcode = 'P0001';
    end if;
    return old;
  end if;
  if old.status = 'void' then
    raise exception 'A void statement can''t be changed' using errcode = 'P0001';
  end if;
  if old.status = 'issued' then
    if new.status not in ('issued', 'void')
       or (to_jsonb(new) - editable) <> (to_jsonb(old) - editable) then
      raise exception 'An issued statement can''t be changed; void it instead' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
create trigger statements_guard before update or delete on public.statements
  for each row execute function private.guard_statement_change();

-- Lines change only while their statement is a draft.
create or replace function private.guard_statement_line_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_status public.statement_status;
begin
  select status into parent_status from public.statements
  where id = case when tg_op = 'DELETE' then old.statement_id else new.statement_id end;
  -- Deleting a booking later only unlinks it (on delete set null): the line keeps its
  -- snapshot of the stay, so allow that one change.
  if tg_op = 'UPDATE' and new.booking_id is null and old.booking_id is not null
     and (to_jsonb(new) - 'booking_id') = (to_jsonb(old) - 'booking_id') then
    return new;
  end if;
  -- A cascade from deleting a draft finds no parent row: allow it.
  if parent_status is not null and parent_status <> 'draft' then
    raise exception 'Lines of an issued statement can''t be changed' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and new.statement_id <> old.statement_id then
    raise exception 'A line can''t move to another statement' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger statement_lines_guard before insert or update or delete on public.statement_lines
  for each row execute function private.guard_statement_line_change();

-- RLS: admins manage their organisation's statements; an owner reads their own issued
-- (and void) statements and those statements' lines. Owners never see drafts.
create policy "admins manage statements" on public.statements
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read their issued statements" on public.statements
  for select to authenticated
  using (owner_id = (select private.my_owner_id()) and status <> 'draft');

create policy "admins manage statement lines" on public.statement_lines
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read lines of their issued statements" on public.statement_lines
  for select to authenticated
  using (
    exists (
      select 1 from public.statements s
      where s.id = statement_id
        and s.owner_id = (select private.my_owner_id())
        and s.status <> 'draft'
    )
  );

-- Statement PDFs: private. Files are <owner id>/<yyyy-mm>-<number>.pdf. Only the server
-- (secret key) writes them; admins read all, an owner reads only their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('statements', 'statements', false, 2097152, array['application/pdf']);

create policy "admins read statement files" on storage.objects
  for select to authenticated
  using (bucket_id = 'statements' and (select private.is_admin()));
create policy "owners read their statement files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'statements'
    and (storage.foldername(name))[1] = (select private.my_owner_id())::text
  );
