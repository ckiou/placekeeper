-- Sample data for LOCAL and TEST databases only. Never load this into the real project.
-- Generated once; edit freely. Everything here is fictional.
-- Local logins (password for all three: placekeeper-local-only):
--   admin@example.test   (admin)
--   owner1@example.test  (owner: Hana Walker)
--   owner2@example.test  (owner: Tom and Priya Lee)
-- Owner 3 (Kauri Holdings) is a co-owner with no login yet.

insert into public.organisations (id, name, gst_registered) values ('00000000-0000-4000-8000-000000000001', 'PlaceKeeper (sample data)', true);

insert into public.owners (id, organisation_id, display_name, legal_name, email, phone, gst_registered) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 'Hana Walker', 'Hana Walker', 'owner1@example.test', '021 000 0001', false),
  ('00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000001', 'Tom and Priya Lee', 'Tom Lee and Priya Lee', 'owner2@example.test', '021 000 0002', false),
  ('00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-000000000001', 'Kauri Holdings', 'Kauri Holdings Limited (sample)', 'owner3@example.test', null, true);

-- Logins. app_metadata carries the role; the on_auth_user_created trigger makes the profile
-- and links each owner login to its owners row.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  reauthentication_token, phone_change, phone_change_token)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'admin@example.test',
  extensions.crypt('placekeeper-local-only', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"], "organisation_id": "00000000-0000-4000-8000-000000000001", "role": "admin", "full_name": "Sample Admin"}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '', '', '', '', '');
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', '{"sub": "00000000-0000-4000-8000-0000000000a1", "email": "admin@example.test", "email_verified": true}'::jsonb,
  'email', now(), now(), now());
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  reauthentication_token, phone_change, phone_change_token)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000b1', 'authenticated', 'authenticated', 'owner1@example.test',
  extensions.crypt('placekeeper-local-only', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"], "organisation_id": "00000000-0000-4000-8000-000000000001", "role": "owner", "owner_id": "00000000-0000-4000-8000-0000000000c1", "full_name": "Hana Walker"}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '', '', '', '', '');
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000b1', '{"sub": "00000000-0000-4000-8000-0000000000b1", "email": "owner1@example.test", "email_verified": true}'::jsonb,
  'email', now(), now(), now());
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  reauthentication_token, phone_change, phone_change_token)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000b2', 'authenticated', 'authenticated', 'owner2@example.test',
  extensions.crypt('placekeeper-local-only', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"], "organisation_id": "00000000-0000-4000-8000-000000000001", "role": "owner", "owner_id": "00000000-0000-4000-8000-0000000000c2", "full_name": "Tom Lee"}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '', '', '', '', '');
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000b2', '{"sub": "00000000-0000-4000-8000-0000000000b2", "email": "owner2@example.test", "email_verified": true}'::jsonb,
  'email', now(), now(), now());

insert into public.properties (id, organisation_id, slug, name, address_line, suburb, town, region, bedrooms,
  bathrooms, sleeps, summary, highlights, show_on_website, featured, management_fee_bps, cleaning_fee_cents,
  cleaning_fee_gst_cents) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'acacia-bay-lakefront', 'Acacia Bay Lakefront', '12 Sample Lane', 'Acacia Bay', 'Taupō', 'Taupō', 4, 2, 8, 'Sample property: a lakefront home with a private jetty and mountain views.', array['Lake views', 'Private jetty', 'Spa pool']::text[], true, true, 1800, 12000, 1565),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'kinloch-family-bach', 'Kinloch Family Bach', '4 Example Road', 'Kinloch', 'Taupō', 'Taupō', 3, 1, 6, 'Sample property: a classic Kiwi bach a short walk from the marina.', array['Walk to the beach', 'Kayaks', 'Fire pit']::text[], true, true, 1800, 9500, 1239),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'nukuhau-riverside-cabin', 'Nukuhau Riverside Cabin', '88 Placeholder Street', 'Nukuhau', 'Taupō', 'Taupō', 2, 1, 4, 'Sample property: a quiet cabin above the Waikato River.', array['River trail', 'Heat pump', 'Pet friendly']::text[], false, false, 1800, 8000, 1043),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001', 'onetangi-vineyard-cottage', 'Onetangi Vineyard Cottage', '7 Demo Way', 'Onetangi', 'Waiheke Island', 'Auckland', 2, 1, 4, 'Sample property: a vineyard cottage near Onetangi Beach on Waiheke Island.', array['Vineyard views', 'Walk to wineries', 'Ferry pick-up']::text[], true, true, 1800, 11000, 1435),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001', 'takapuna-beach-apartment', 'Takapuna Beach Apartment', '3/21 Sample Parade', 'Takapuna', 'Auckland', 'Auckland', 2, 2, 4, 'Sample property: a beachfront apartment with Rangitoto views.', array['Beachfront', 'Secure parking', 'Balcony']::text[], true, false, 1800, 9000, 1174),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000001', 'ponsonby-garden-studio', 'Ponsonby Garden Studio', '15 Example Terrace', 'Ponsonby', 'Auckland', 'Auckland', 1, 1, 2, 'Sample property: a garden studio close to Ponsonby Road.', array['Walk to cafés', 'Courtyard', 'Fast Wi-Fi']::text[], false, false, 1800, 6500, 848);
-- management_fee_bps 1800 (18%) is a PLACEHOLDER until the fee model is confirmed.

insert into public.property_owners (property_id, owner_id, organisation_id, share_bps) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 10000),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 5000),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-000000000001', 5000),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000001', 10000),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000001', 10000),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000001', 6000),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-000000000001', 4000),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 10000);

-- Access secrets stay empty in the seed: real values are encrypted by the app.
insert into public.property_access (property_id, organisation_id) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000001');

insert into public.channel_listings (id, organisation_id, property_id, channel, public_url) values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', 'airbnb', 'https://www.airbnb.co.nz/rooms/sample-acacia-bay-lakefront'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', 'bookabach', 'https://www.bookabach.co.nz/sample-acacia-bay-lakefront'),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', 'airbnb', 'https://www.airbnb.co.nz/rooms/sample-kinloch-family-bach'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', 'bookabach', 'https://www.bookabach.co.nz/sample-kinloch-family-bach'),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', 'airbnb', 'https://www.airbnb.co.nz/rooms/sample-nukuhau-riverside-cabin'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', 'bookabach', 'https://www.bookabach.co.nz/sample-nukuhau-riverside-cabin'),
  ('00000000-0000-4000-8000-000000000204', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', 'airbnb', 'https://www.airbnb.co.nz/rooms/sample-onetangi-vineyard-cottage'),
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', 'bookabach', 'https://www.bookabach.co.nz/sample-onetangi-vineyard-cottage'),
  ('00000000-0000-4000-8000-000000000205', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', 'airbnb', 'https://www.airbnb.co.nz/rooms/sample-takapuna-beach-apartment'),
  ('00000000-0000-4000-8000-000000000305', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', 'bookabach', 'https://www.bookabach.co.nz/sample-takapuna-beach-apartment'),
  ('00000000-0000-4000-8000-000000000206', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', 'airbnb', 'https://www.airbnb.co.nz/rooms/sample-ponsonby-garden-studio'),
  ('00000000-0000-4000-8000-000000000306', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', 'bookabach', 'https://www.bookabach.co.nz/sample-ponsonby-garden-studio');

-- Calendar feeds. The sample listings' feeds have no iCal link yet (paste one in the property
-- editor to try a real import). One extra Trade Me listing on Nukuhau uses the mock provider,
-- so "Sync now" works offline: it adds a few sample stays and a blocked period.
insert into public.channel_listings (id, organisation_id, property_id, channel, public_url, active) values
  ('00000000-0000-4000-8000-000000000403', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', 'trademe', null, false);

insert into public.channel_feeds (channel_listing_id, organisation_id, provider)
select id, organisation_id, 'ical' from public.channel_listings where id <> '00000000-0000-4000-8000-000000000403';
insert into public.channel_feeds (channel_listing_id, organisation_id, provider) values
  ('00000000-0000-4000-8000-000000000403', '00000000-0000-4000-8000-000000000001', 'mock');

insert into public.blocks (organisation_id, property_id, starts_on, ends_on, reason, source, note) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', '2026-12-24', '2027-01-02', 'owner_stay', null, 'Owner family holiday (sample)'),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', '2026-11-09', '2026-11-13', 'maintenance', null, 'Deck repairs (sample)'),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', '2027-02-01', '2027-02-04', 'channel_unavailable', 'airbnb', 'Blocked on Airbnb (sample)');

-- 40 bookings, 01/10/2026 to 31/03/2027. Stays that ended before 20/12/2026 have amounts
-- entered; later ones are 'imported only' (dates, no amounts yet). Amounts are GST-inclusive
-- cents with GST stored separately. Channel fees are sample figures, not real commission rates.
-- Loaded into a scratch table first, then split: dates go to bookings (owners can read
-- them) and amounts to booking_private_details (admin only).
create temporary table seed_bookings (
  id uuid not null default gen_random_uuid(), organisation_id uuid, property_id uuid,
  channel_listing_id uuid, source public.booking_source, external_uid text,
  status public.booking_status, guest_first_name text, guests int, check_in date,
  check_out date, gross_cents bigint, gross_gst_cents bigint, channel_fee_cents bigint,
  channel_fee_gst_cents bigint, cleaning_fee_cents bigint, cleaning_fee_gst_cents bigint,
  amounts_entered_at timestamptz
);
insert into seed_bookings (organisation_id, property_id, channel_listing_id, source, external_uid, status,
  guest_first_name, guests, check_in, check_out, gross_cents, gross_gst_cents, channel_fee_cents,
  channel_fee_gst_cents, cleaning_fee_cents, cleaning_fee_gst_cents, amounts_entered_at) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201', 'airbnb', 'sample-000@airbnb.example', 'confirmed', 'Sarah', 2, '2026-10-03', '2026-10-06', 138000, 18000, 4140, 540, 12000, 1565, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000301', 'bookabach', 'sample-001@bookabach.example', 'confirmed', 'Wiremu', 3, '2026-10-30', '2026-11-01', 96000, 12522, 4800, 626, 12000, 1565, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201', 'airbnb', 'sample-002@airbnb.example', 'confirmed', 'Emma', 4, '2026-11-20', '2026-11-25', 222000, 28957, 6660, 869, 12000, 1565, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', null, 'manual', null, 'confirmed', 'Liam', 5, '2027-01-06', '2027-01-10', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201', 'airbnb', 'sample-004@airbnb.example', 'confirmed', 'Mei', 2, '2027-01-31', '2027-02-02', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000301', 'bookabach', 'sample-005@bookabach.example', 'confirmed', 'James', 3, '2027-02-19', '2027-02-25', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201', 'airbnb', 'sample-006@airbnb.example', 'confirmed', 'Aroha', 4, '2027-03-22', '2027-03-25', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000202', 'airbnb', 'sample-007@airbnb.example', 'cancelled', 'Noah', 5, '2026-10-06', '2026-10-09', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000302', 'bookabach', 'sample-008@bookabach.example', 'confirmed', 'Olivia', 2, '2026-10-25', '2026-10-27', 61500, 8022, 3075, 401, 9500, 1239, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000202', 'airbnb', 'sample-009@airbnb.example', 'confirmed', 'Ravi', 3, '2026-11-20', '2026-11-25', 139500, 18196, 4185, 546, 9500, 1239, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', null, 'manual', null, 'confirmed', 'Grace', 4, '2026-12-14', '2026-12-18', 113500, 14804, 0, 0, 9500, 1239, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000202', 'airbnb', 'sample-011@airbnb.example', 'confirmed', 'Tama', 5, '2027-01-14', '2027-01-16', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000302', 'bookabach', 'sample-012@bookabach.example', 'confirmed', 'Chloe', 2, '2027-02-06', '2027-02-12', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000202', 'airbnb', 'sample-013@airbnb.example', 'confirmed', 'Ben', 3, '2027-03-01', '2027-03-04', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000203', 'airbnb', 'sample-014@airbnb.example', 'confirmed', 'Anika', 4, '2026-10-09', '2026-10-12', 65000, 8478, 1950, 254, 8000, 1043, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000303', 'bookabach', 'sample-015@bookabach.example', 'confirmed', 'Lucas', 5, '2026-11-01', '2026-11-03', 46000, 6000, 2300, 300, 8000, 1043, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000203', 'airbnb', 'sample-016@airbnb.example', 'confirmed', 'Ella', 2, '2026-11-19', '2026-11-24', 103000, 13435, 3090, 403, 8000, 1043, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', null, 'manual', null, 'confirmed', 'Hemi', 3, '2026-12-18', '2026-12-22', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000203', 'airbnb', 'sample-018@airbnb.example', 'confirmed', 'Sophie', 4, '2027-01-10', '2027-01-12', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000303', 'bookabach', 'sample-019@bookabach.example', 'confirmed', 'Jack', 5, '2027-02-08', '2027-02-14', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', null, 'manual', null, 'confirmed', 'Sarah', 2, '2026-10-12', '2026-10-16', 155000, 20217, 0, 0, 11000, 1435, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000204', 'airbnb', 'sample-021@airbnb.example', 'confirmed', 'Wiremu', 3, '2026-11-10', '2026-11-13', 119000, 15522, 3570, 466, 11000, 1435, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000304', 'bookabach', 'sample-022@bookabach.example', 'confirmed', 'Emma', 4, '2026-12-05', '2026-12-07', 83000, 10826, 4150, 541, 11000, 1435, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000204', 'airbnb', 'sample-023@airbnb.example', 'cancelled', 'Liam', 5, '2026-12-27', '2027-01-01', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', null, 'manual', null, 'confirmed', 'Mei', 2, '2027-01-17', '2027-01-21', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000204', 'airbnb', 'sample-025@airbnb.example', 'confirmed', 'James', 3, '2027-02-14', '2027-02-16', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000304', 'bookabach', 'sample-026@bookabach.example', 'confirmed', 'Aroha', 4, '2027-03-07', '2027-03-13', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000205', 'airbnb', 'sample-027@airbnb.example', 'confirmed', 'Noah', 5, '2026-10-15', '2026-10-19', 133000, 17348, 3990, 520, 9000, 1174, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000205', 'airbnb', 'sample-028@airbnb.example', 'confirmed', 'Olivia', 2, '2026-11-05', '2026-11-08', 102000, 13304, 3060, 399, 9000, 1174, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000305', 'bookabach', 'sample-029@bookabach.example', 'confirmed', 'Ravi', 3, '2026-12-03', '2026-12-05', 71000, 9261, 3550, 463, 9000, 1174, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000205', 'airbnb', 'sample-030@airbnb.example', 'confirmed', 'Grace', 4, '2026-12-27', '2027-01-01', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', null, 'manual', null, 'confirmed', 'Tama', 5, '2027-01-21', '2027-01-25', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000205', 'airbnb', 'sample-032@airbnb.example', 'confirmed', 'Chloe', 2, '2027-02-10', '2027-02-12', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000305', 'bookabach', 'sample-033@bookabach.example', 'confirmed', 'Ben', 3, '2027-03-08', '2027-03-14', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', null, 'manual', null, 'confirmed', 'Anika', 4, '2026-10-18', '2026-10-22', 74500, 9717, 0, 0, 6500, 848, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000206', 'airbnb', 'sample-035@airbnb.example', 'confirmed', 'Lucas', 5, '2026-11-12', '2026-11-15', 57500, 7500, 1725, 225, 6500, 848, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000206', 'airbnb', 'sample-036@airbnb.example', 'confirmed', 'Ella', 2, '2026-12-02', '2026-12-04', 40500, 5283, 1215, 158, 6500, 848, now()),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000206', 'airbnb', 'sample-037@airbnb.example', 'confirmed', 'Hemi', 3, '2026-12-29', '2027-01-03', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', null, 'manual', null, 'confirmed', 'Sophie', 4, '2027-01-25', '2027-01-29', null, null, null, null, null, null, null),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000206', 'airbnb', 'sample-039@airbnb.example', 'confirmed', 'Jack', 5, '2027-02-18', '2027-02-20', null, null, null, null, null, null, null);

insert into public.bookings (id, organisation_id, property_id, channel_listing_id, source, external_uid,
  status, guest_first_name, guests, check_in, check_out)
select id, organisation_id, property_id, channel_listing_id, source, external_uid, status,
  guest_first_name, guests, check_in, check_out
from seed_bookings;

insert into public.booking_private_details (booking_id, organisation_id, gross_cents, gross_gst_cents,
  channel_fee_cents, channel_fee_gst_cents, cleaning_fee_cents, cleaning_fee_gst_cents, amounts_entered_at)
select id, organisation_id, gross_cents, gross_gst_cents, channel_fee_cents, channel_fee_gst_cents,
  cleaning_fee_cents, cleaning_fee_gst_cents, amounts_entered_at
from seed_bookings
where amounts_entered_at is not null;

drop table seed_bookings;

insert into public.leads (organisation_id, name, email, phone, address, region, bedrooms, current_use, message, status) values
  ('00000000-0000-4000-8000-000000000001', 'Sample Lead One', 'lead1@example.test', '021 000 0101', '1 Sample Street, Rainbow Point', 'Taupō', '3', 'Holiday home we use sometimes', 'Keen to rent it over summer.', 'new'),
  ('00000000-0000-4000-8000-000000000001', 'Sample Lead Two', 'lead2@example.test', null, '2 Example Road, Oneroa', 'Auckland', '2', 'Currently a long-term rental', null, 'contacted'),
  ('00000000-0000-4000-8000-000000000001', 'Sample Lead Three', 'lead3@example.test', '021 000 0103', '3 Demo Avenue, Mission Bay', 'Auckland', '4', 'Empty most of the year', 'What would you charge?', 'appraisal_booked');
