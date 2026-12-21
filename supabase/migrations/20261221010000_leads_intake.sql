-- Appraisal leads arrive only through the website's server action (Milestone 2).
--
-- Until now the public could insert into `leads` directly. The publishable key is public,
-- so anyone could post straight to the table and skip the form's spam checks (honeypot and
-- rate limit). From here on, the server action validates each request and inserts it with
-- the secret key; nobody inserts through the Data API except an admin.

drop policy "anyone submits a new lead" on public.leads;
revoke insert on public.leads from anon;

-- submitter_hash: salted SHA-256 of the sender's IP address (never the address itself),
--   used only for the rate limit and cleared after 7 days (see the job below).
-- notified_at: when the alert email was sent; null means not emailed (yet).
-- source_page: the website page the request came from.
alter table public.leads
  add column submitter_hash text check (length(submitter_hash) = 64),
  add column notified_at timestamptz,
  add column source_page text check (length(source_page) <= 200);

create index leads_submitter_recent_idx on public.leads (submitter_hash, created_at)
  where submitter_hash is not null;

-- Every night at 14:15 UTC (03:15 NZ summer time, 02:15 in winter), clear the IP hashes
-- older than 7 days, as the privacy policy promises.
create extension if not exists pg_cron;

select cron.schedule(
  'clear-lead-submitter-hashes',
  '15 14 * * *',
  $$update public.leads set submitter_hash = null
    where submitter_hash is not null and created_at < now() - interval '7 days'$$
);
