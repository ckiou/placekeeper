-- Table privileges, as a second layer under RLS.
--
-- Supabase grants every Data API role full privileges on new tables by default. RLS
-- already denies by default, but we also take away what the public (anon) never needs,
-- so a policy mistake can't expose a table. Later migrations grant anon access table by
-- table where the website needs it.

revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- Nobody signed in through the Data API may truncate tables or add triggers.
revoke truncate, trigger, references on all tables in schema public from authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from authenticated;

-- The public website: listed properties (website-safe columns only, no address or
-- fees), their booking links, and submitting an appraisal lead.
grant select (
  id, organisation_id, slug, name, suburb, town, region, bedrooms, bathrooms, sleeps,
  summary, highlights, show_on_website, featured, archived_at
) on public.properties to anon;
grant select on public.channel_listings to anon;
grant insert on public.leads to anon;
