-- Hourly calendar import. pg_cron calls the app's sync address (POST /api/cron/ical-sync)
-- with pg_net. The address and the shared secret live in Supabase Vault, set once per
-- project (README, "Calendar imports"). Until both are set the job does nothing, so local
-- and new projects are safe.

create extension if not exists pg_net;

create or replace function private.request_ical_sync()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  sync_url text;
  secret text;
begin
  select decrypted_secret into sync_url from vault.decrypted_secrets where name = 'ical_sync_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'cron_secret';
  if sync_url is null or secret is null or sync_url !~ '^https://' then
    return;
  end if;
  perform net.http_post(
    url := sync_url,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
end;
$$;
revoke all on function private.request_ical_sync() from public, anon, authenticated;

-- Every hour at :17 (off the busy top of the hour).
select cron.schedule('ical-sync', '17 * * * *', $$select private.request_ical_sync()$$);
