# PlaceKeeper database schema (version 1)

Proposed 18/12/2026; Milestone 1 tables built 20/12/2026 (`supabase/migrations/`). Supabase Postgres. This covers the version 1 tables in full, which milestone creates each one, the row-level security (RLS) rules, and how later modules attach.

## Conventions

- **Keys**: `id uuid primary key default gen_random_uuid()`, except where noted.
- **Organisation**: every business table has `organisation_id uuid not null references organisations`. Version 1 has one organisation, but this keeps the door open for more without a rebuild.
- **Timestamps**: `created_at timestamptz not null default now()` and `updated_at timestamptz not null default now()` (kept current by a trigger). Business dates such as check-in and check-out are `date` values in **Pacific/Auckland**, not timestamps.
- **Money**: integer **cents** (`bigint`), NZD only (`currency text not null default 'NZD' check (currency = 'NZD')` where a row holds money). **GST is stored separately on every amount** as its own `*_gst_cents` column. Rates are basis points (`int`, 1500 = 15%).
- **Sensitive values** (door codes, Wi-Fi passwords, bank account and IRD numbers) live in separate **admin-only tables**. They are encrypted by the app before saving (AES-256-GCM, key in a server environment variable) and stored as `text` ciphertext. They are never logged.
- **RLS**: enabled on **every** table, deny by default. A table with no policy for a role is invisible to that role. Admin policies are scoped to the admin's own organisation. As a second layer, `anon` (the public) has no table privileges except those granted for the website. Helper functions (in the `private` schema, which the Data API doesn't expose; security definer, `stable`):
  - `is_admin()`: true when the signed-in user's profile has role `admin` and isn't turned off; `is_admin_of(org)` also checks the organisation
  - `my_organisation_id()`: the signed-in user's organisation
  - `my_owner_id()`: the `owners.id` linked to the signed-in user, or null
  - `owns_property(property_id)`: true when `my_owner_id()` is an owner of that property
- **Service role** (server only) is used for the scheduled iCal import and for sending invites, never in the browser.

## Enums

| Enum | Values |
| --- | --- |
| `app_role` | `admin`, `owner` (later `staff`, `tenant`) |
| `booking_source` | `airbnb`, `bookabach`, `trademe`, `direct`, `manual`, `other` |
| `booking_status` | `confirmed`, `cancelled` |
| `channel_provider` | `ical`, `mock` (later `channel_manager`) |
| `block_reason` | `owner_stay`, `maintenance`, `channel_unavailable`, `other` |
| `lead_status` | `new`, `contacted`, `appraisal_booked`, `signed`, `lost` |
| `statement_status` | `draft`, `issued`, `void` |
| `statement_line_type` | `booking_income`, `channel_fee`, `cleaning`, `management_fee`, `flat_rate_credit`, `adjustment` |
| `content_status` | `draft`, `published` |

## Tables by milestone

### Milestone 1: foundation

**`organisations`**: the business.
`id`, `name`, `gst_registered boolean`, `gst_number text`, `timezone text default 'Pacific/Auckland'`, timestamps.
RLS: signed-in users read their own organisation; admin updates.

**`profiles`**: one per login, `id` = `auth.users.id`.
`id uuid pk references auth.users on delete cascade`, `organisation_id`, `role app_role not null`, `full_name`, `email`, `phone`, `deactivated_at timestamptz null` (admins only), timestamps.
Created by a trigger when the login gets its role (Supabase Auth writes `app_metadata` just after creating the login). The role comes from `app_metadata`, which only the server can set, never from the sign-up form or `user_metadata`. When an admin changes a role here, a trigger copies it back to `app_metadata` so the next session token carries it.
RLS: users read their own row and can update their name and phone. Admin reads and updates all. Nobody can change their own `role` or `deactivated_at`, so one admin always remains.
Turning a team login off sets `deactivated_at`: the access helpers used by RLS refuse it from the next query, and a trigger bans the login in Supabase Auth and deletes its sessions. `team_login_status()` gives admins the invite and login times for the Users page.

**`owners`**: property owners (clients). A person or a company; may exist before they have a login.
`id`, `organisation_id`, `profile_id uuid unique null references profiles` (set when they accept the invite), `display_name`, `legal_name`, `email`, `phone`, `gst_registered boolean not null default false`, timestamps.
RLS: admin all. An owner reads their own row.

**`owner_private_details`**: sensitive owner data, one row per owner.
`owner_id uuid pk references owners on delete cascade`, `organisation_id`, `bank_account_encrypted`, `ird_number_encrypted`, `gst_number`, timestamps.
RLS: admin all; nobody else (since Milestone 3). Owners enter and see their own bank and IRD numbers only through the portal's server action, which encrypts on save and sends back masked values (`•••• 1234`).
Encryption: AES-256-GCM in `src/lib/crypto/secret.ts`, stored as `v1:<iv>:<tag>:<ciphertext>` with the key `DATA_ENCRYPTION_KEY`. Each value is bound to its table, column and row, so a value copied to another row won't decrypt.

**`properties`**
`id`, `organisation_id`, `slug unique`, `name`, `address_line`, `suburb`, `town`, `region text check (region in ('Taupō','Auckland'))`, `bedrooms int`, `bathrooms int`, `sleeps int`, `summary`, `highlights text[]`, `show_on_website boolean default false`, `featured boolean default false`, `management_fee_bps int` (e.g. 1800 = 18%), `cleaning_fee_cents bigint`, `cleaning_fee_gst_cents bigint`, `archived_at timestamptz null`, timestamps.
RLS: admin all. An owner reads properties they own. The public (`anon`) reads rows where `show_on_website` is true and `archived_at` is null, and only the website-safe columns (no address, fees or cleaning costs).

**`property_owners`**: which owners own which property (supports co-owners).
`property_id`, `owner_id`, `share_bps int not null default 10000`, primary key (`property_id`, `owner_id`).
RLS: admin all. An owner reads their own rows.

**`property_access`**: admin-only secrets, one row per property.
`property_id uuid pk references properties on delete cascade`, `organisation_id`, `door_code_encrypted`, `wifi_password_encrypted`, `notes_encrypted`, timestamps.
RLS: admin only.

**`channel_listings`**: a property's listing on a booking site (the public link).
`id`, `organisation_id`, `property_id`, `channel booking_source`, `public_url text` (the "Book on Airbnb" link), `active boolean default true`, timestamps. Unique (`property_id`, `channel`).
RLS: admin all. An owner reads listings of their properties. The public reads active listings of properties shown on the website.

**`channel_feeds`**: how bookings are pulled in for a listing (kept apart because the iCal URL is a secret link).
`channel_listing_id uuid pk references channel_listings on delete cascade`, `organisation_id`, `provider channel_provider not null`, `ical_url text` (https only), `last_synced_at`, `last_sync_ok boolean`, `last_sync_error text` (a short code, never the link), `consecutive_failures int default 0`, timestamps.
RLS: admin only. The scheduled import uses the service role.

**`bookings`**: every stay from every channel, in one table.
`id`, `organisation_id`, `property_id`, `channel_listing_id null`, `source booking_source not null`, `external_uid text null` (the iCal event UID), `status booking_status default 'confirmed'`, `guest_first_name text null`, `guests int null`, `check_in date not null`, `check_out date not null check (check_out > check_in)`, `nights int generated always as (check_out - check_in) stored`, `currency 'NZD'`, `notes text` (≤1000 characters; the note for the owner), timestamps. Since Milestone 4 the amounts live in `booking_private_details`, so the rows owners can read hold no money. Unique (`channel_listing_id`, `external_uid`) so re-imports update rather than duplicate.
RLS: admin all. An owner reads bookings of their properties. Only admin and the import write.
Assumption: owners see the guest's first name only. No other guest contact details are stored in version 1.

**`blocks`**: dates a property can't be booked (owner stays, maintenance, "not available" events from iCal).
`id`, `organisation_id`, `property_id`, `starts_on date`, `ends_on date` (exclusive), `reason block_reason`, `source booking_source null`, `external_uid null`, `note`, timestamps.
RLS: admin all. An owner reads blocks of their properties (requesting blocks comes later). Unique (`property_id`, `source`, `external_uid`) where `external_uid` is set, so imported "not available" blocks update rather than duplicate.

**`leads`**: website appraisal requests.
`id`, `organisation_id`, `name`, `email`, `phone`, `address`, `region`, `bedrooms text`, `current_use text`, `message`, `status lead_status default 'new'`, `admin_notes`, `submitter_hash text` (salted SHA-256 of the sender's IP, 64 hex characters, never the IP), `notified_at timestamptz` (alert email sent), `source_page text`, timestamps.
RLS: admin all; nobody else can read, insert or change a lead. Since Milestone 2 (`20261221010000_leads_intake.sql`) the public has **no insert** either: the website's server action (`src/lib/leads/actions.ts`) checks the form schema, a honeypot field and a rate limit (5 an hour per `submitter_hash`), then saves with the secret key. A nightly `pg_cron` job (`clear-lead-submitter-hashes`) clears `submitter_hash` after 7 days.

### Milestone 2: website CMS (built 20/12/2026)

Decided 18/12/2026: the CMS lives in the admin portal and covers **page text, blog/guides and contact details**. Properties and photos stay with Milestone 3. Migration: `20261220020000_cms.sql`.

**`site_settings`**: one row per organisation.
`organisation_id uuid pk`, `contact_email`, `contact_phone`, `office_hours`, `tagline`, `updated_by uuid references profiles`, timestamps. (The planned `regions_blurb` was dropped: the regions text is part of the About page sections.)
RLS: admin all. The public reads. With no row, the website shows the placeholder details from `src/content/site.ts`.

**`page_sections`**: editable text blocks for website pages.
`id`, `organisation_id`, `page text` (`home`, `services`, `about`, `contact`, `privacy`, `terms`; the last two added in `20261221020000_legal_pages.sql`), `section_key text`, `draft jsonb not null`, `published jsonb null`, `published_at`, `updated_by`, timestamps. Unique (`organisation_id`, `page`, `section_key`).
Sections: home `hero`, `promises`, `how_it_works`, `services`, `comparison`, `stays`, `cta`; services `intro`, `short_term`, `long_term`; about `intro`, `story`, `values`, `regions`; contact `intro`, `cta`; privacy and terms `intro`, `body` (`lastUpdated` and Markdown `body`).
Each section has a Zod schema, its original text and its form fields in `src/lib/content/sections.ts`, so the admin form, the save action and the website all agree on the shape. "Save draft" updates `draft`; "Publish" copies it to `published` and refreshes the cached page; "Discard" puts the draft back to the published (or original) text. A section with no row, or stored JSON that no longer fits its schema, shows its original text.
RLS: admin all. The public reads `published` only: the `draft` column isn't granted to `anon`, and the website reads through the `published_page_sections` view (security invoker). Owners and other signed-in non-admins read nothing here: the website always reads as the public.

**`posts`**: blog and guide articles.
`id`, `organisation_id`, `slug unique`, `title`, `excerpt`, `body_markdown`, `cover_image_path` (`posts/<uuid>.webp|jpg|png`), `cover_image_alt` (required with a cover), `region text null` (`Taupō` or `Auckland`; null means all regions), `status content_status default 'draft'`, `published_at` (required when published; a future date schedules the post), `seo_title` (≤ 70), `seo_description` (≤ 160), `author_id references profiles`, timestamps.
RLS: admin all. The public reads rows where `status = 'published'` and `published_at <= now()`.

**Storage bucket `site-media`** (public read by URL, admin-only upload, replace and delete; 5 MB; WebP, JPEG or PNG): guide cover photos, resized in the browser to at most 1600 px wide WebP before upload.

### Milestone 3: properties and owners

Built 21/12/2026. The Milestone 1 tables gain admin screens, and these are added:

**`property_photos`**: `id`, `organisation_id`, `property_id`, `storage_path` (`properties/<property id>/<random id>.webp|jpg|png`), `alt_text not null` (1–200 characters), `sort_order int`, `is_cover boolean`, timestamps. At most one cover per property (partial unique index).
RLS: admin all. An owner reads photos of their properties. The public reads photos of properties shown on the website and not archived.

**Storage bucket `property-photos`** (public read by URL; admin-only upload, replace and delete; 5 MB; WebP, JPEG or PNG). Photos are resized in the browser to 1600 px WebP. File names are random, so photos of unlisted properties can't be guessed.

**`owners.invited_at timestamptz`**: when the admin last sent the portal invite. The portal status (Not invited, Invited, Active) comes from it and from the login itself.

**`owner_login_status()`**: a security-definer function that returns each owner's `confirmed_at` and `last_sign_in_at` from Supabase Auth, for admins only (anyone else gets no rows).

**`property_access`** values (door code, Wi-Fi password, notes) are now encrypted like the payout details, and decrypted only when an admin chooses **Show**.

### Milestone 4: bookings

Built 21/12/2026. Migrations `20261223010000_booking_private_details.sql` and `20261223020000_ical_sync_schedule.sql`.

**`booking_private_details`**: a booking's money, admin only (the same pattern as `owner_private_details`).
`booking_id uuid pk references bookings on delete cascade`, `organisation_id`, `gross_cents`, `gross_gst_cents`, `channel_fee_cents`, `channel_fee_gst_cents`, `cleaning_fee_cents`, `cleaning_fee_gst_cents` (`bigint null` until entered; each GST part ≤ its amount), `amounts_entered_at timestamptz`, `admin_notes` (≤2000), timestamps.
Amounts are entered including GST; `src/lib/gst.ts` works out each GST part (it can be typed in instead) and stores it separately. Owners see no amounts until their statement.
RLS: admin all; owners and the public nothing.

**Calendar import.** A `pg_cron` job (`ical-sync`, every hour at :17) runs `private.request_ical_sync()`, which reads the site address and a shared secret from Supabase Vault (`ical_sync_url`, `cron_secret`) and posts to `/api/cron/ical-sync` with `pg_net`. Without those secrets it does nothing. The route checks `Authorization: Bearer <CRON_SECRET>` and syncs every feed of a property that isn't archived, 4 at a time, through the `ChannelProvider` adapter (`src/lib/channels/`: iCal and mock providers).

Each import reconciles the feed with what's stored (`src/lib/channels/reconcile.ts`):

- a new stay becomes a booking with `source` = the channel;
- a known stay gets its dates updated (and is confirmed again if it comes back). A first name or guest count is filled in only when none is stored. Amounts and notes are never touched;
- a stay that disappears from the feed is cancelled only if it **hasn't started yet**. Past and current stays are kept, because booking sites drop old stays from their feeds;
- "not available" events become `channel_unavailable` blocks, and future ones are deleted when they disappear;
- if the download or the file fails, nothing changes. An empty feed where future stays were expected counts as an error until it happens twice in a row.

The iCal reader never reads `DESCRIPTION` (Airbnb puts part of the guest's phone number there). Feed links must be https on that channel's own hosts; redirects are checked again, with a 15-second timeout and a 2 MB limit.

### Milestone 5: statements (built 21/12/2026)

**`organisations`** gains the statement settings: `gst_rate_bps` (default 1500), `flat_rate_credit_bps` (default 850) and `statement_footer` (≤500). `gst_registered` and `gst_number` were already there.

**`statements`**: one per owner per month (covers all their properties); stays count in their **check-out** month (Pacific/Auckland dates).
`id`, `organisation_id`, `owner_id`, `period_month date` (first day of the month), `status statement_status default 'draft'`, `number` (`PK-2027-01-0003`, set on issue, unique per organisation).
Snapshots taken when worked out and frozen on issue: `owner_name`, `owner_gst_registered`, `business_gst_registered`, `business_gst_number`, `gst_rate_bps`, `flat_rate_credit_bps`, `footer`.
Totals: `gross_cents`, `channel_fees_cents`, `cleaning_cents`, `management_fee_cents`, `gst_cents`, `flat_rate_credit_cents`, `adjustments_cents`, `net_payout_cents`, `stays`.
Issue and void: `pdf_path`, `issued_at`, `issued_by`, `emailed_at`, `voided_at`, `void_reason`, timestamps. Unique (`owner_id`, `period_month`) where status ≠ `void`.

**`statement_lines`**: the snapshot that makes a statement reproducible.
`id`, `statement_id` (cascade), `organisation_id`, `property_id`, `property_name` (snapshot), `booking_id null` (set null if the booking is deleted), `stay_check_in`, `stay_check_out` (snapshots), `line_type statement_line_type`, `description` (≤200), `amount_cents bigint` (signed: deductions negative), `gst_cents bigint` (same sign), `is_manual` (true only for adjustments), `sort_order`.

**Immutability** (triggers `private.guard_statement_change` and `private.guard_statement_line_change`): only drafts can be deleted or have lines changed. An issued statement may only gain `emailed_at` or move to `void` (with `voided_at` and a reason); void is final. The one change allowed on an issued line is unlinking a deleted booking. A correction voids the statement and issues a new one for the month.

RLS: admin all. An owner reads their own **issued and void** statements and those statements' lines; never drafts.

**Storage bucket `statements`** (private, PDF only, 2 MB): `{owner_id}/{yyyy-mm}-{number}.pdf`, written once at issue by the server (secret key; no write policies). An owner can read only their own folder; admin all. Downloads go through `/portal/statements/[id]/pdf` and `/admin/statements/[id]/pdf`, which check the row with RLS first.

## RLS summary

| Table | Public (anon) | Owner | Admin |
| --- | --- | --- | --- |
| organisations | – | read own | all |
| profiles | – | read own, edit name/phone | all |
| owners | – | read own | all |
| owner_private_details | – | – (masked, through the server) | all |
| properties | read listed | read own | all |
| property_owners | – | read own | all |
| property_access | – | – | all |
| channel_listings | read listed | read own | all |
| channel_feeds | – | – | all |
| bookings | – | read own properties (no amounts) | all |
| booking_private_details | – | – | all |
| blocks | – | read own properties | all |
| leads | – (saved by the server action) | – | all |
| site_settings | read | read | all |
| page_sections | read published (no `draft` column) | – (the website reads as the public) | all |
| posts | read published and due | read published and due | all |
| storage `site-media` | view by URL | view by URL | upload, replace, delete |
| property_photos | read listed | read own | all |
| storage `property-photos` | view by URL | view by URL | upload, replace, delete |
| statements, statement_lines | – | read own issued and void (no drafts) | all (issued rows fixed) |

Tests (Milestone 1 onward) sign in as each seeded owner and prove they cannot read, insert or change another owner's owners, properties, bookings, blocks or statements rows, and that the public cannot read leads or drafts.

## How later modules attach

- **Finance ledger (Milestone 7)**: add `ledger_entries` (owner, property, type, amount, GST, reference, posted_at), append-only: corrections reverse and repost. Statements then generate from the ledger instead of directly from bookings. Version 1 statement lines already have the same shape, so existing statements stay valid. Add `payouts` for money paid to owners.
- **Operations (Milestone 6)**: add `tasks` (clean or maintenance, property, booking, assignee, due date, status), `contractors`, `quotes` and `task_photos`, plus a `staff` value in `app_role`. Turnover cleans are created from `bookings.check_out`.
- **Channel manager (Milestone 8)**: a new `channel_provider` value and a provider class behind the same `ChannelProvider` interface. Bookings keep flowing into `bookings`, matched by `external_uid`.
- **Guest pages, messages, direct booking (Milestones 9–10)**: `message_templates`, `guest_guides` (per property, token link), and Stripe payment references on `bookings` with `source = 'direct'`.
- **Audit (Milestone 11)**: `audit_log` filled by triggers on sensitive tables, never storing decrypted values.
- **Long-term tenancies (Phase 2)**: `tenancies` sits beside `bookings` as a second kind of occupancy on the same `properties`. It adds `tenants`, `applications`, `bonds`, `rent_schedules`, `inspections`, `compliance_items` and `notices`, plus a `tenant` role. If a property ever needs several rentable units, add `units` with one default unit per existing property, plus a nullable `unit_id` on bookings and tenancies. No existing table changes shape.
