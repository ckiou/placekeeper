# PlaceKeeper

Property management platform for a New Zealand holiday-home business. See `docs/SCOPE.md` for the full scope and `docs/SCHEMA.md` for the database design.

**Current stage:** Milestone 1 (foundation). The public website, the database with its security rules, admin and owner logins, and the admin and owner portal layouts. Most portal pages are labelled placeholders until later milestones.

## Get the code

You need **Node.js 22** or later and Git.

Download the project (first time only):

```bash
git clone https://github.com/ckiou/placekeeper.git
```

Go into the project folder:

```bash
cd placekeeper
```

Download the project's libraries (first time, and again after `git pull` if `package.json` changed):

```bash
npm install
```

To fetch the latest changes later, run this inside the project folder:

```bash
git pull
```

## Set up your Supabase project (once)

Supabase is the database and login service. The free plan is fine while building.

### 1. Create the project

1. Sign up at [supabase.com](https://supabase.com) and choose **New project**.
2. Name it `placekeeper`. Choose a strong **database password** and save it in your password manager: you need it in step 3.
3. Region: **Asia-Pacific (Sydney)**, `ap-southeast-2`.
4. Wait a minute or two while it starts.

### 2. Put the keys in `.env.local`

Copy the example settings file. `.env.local` stays on your computer and is never committed:

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in the values from the Supabase dashboard:

| Setting | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Project Settings → Data API**: the project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Project Settings → API Keys**: the publishable key (`sb_publishable_…`) |
| `SUPABASE_SECRET_KEY` | **Project Settings → API Keys**: a secret key (`sb_secret_…`). Treat it like a password: it can read everything. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` on your computer; `https://nzplacekeeper.vercel.app` on Vercel (Production) |
| `LEAD_HASH_SALT` | Any long random text (see below). It protects the appraisal form's spam limit. |
| `DATA_ENCRYPTION_KEY` | A random key (see below) that encrypts bank accounts, IRD numbers and door codes. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Leave empty for now. Set them up in step 7. |

To make the random text for `LEAD_HASH_SALT`, run this and paste what it prints:

```bash
openssl rand -hex 32
```

To make `DATA_ENCRYPTION_KEY`, run this and paste what it prints (it must be exactly this kind of key: 32 random bytes in base64):

```bash
openssl rand -base64 32
```

**Keep a safe copy of `DATA_ENCRYPTION_KEY`** (for example in a password manager). Bank accounts, IRD numbers and door codes are saved encrypted with it. If it's lost or changed, the saved values can't be read any more and must be entered again. Never share it or commit it. Use the same key on Vercel as in the real project's `.env.local`.

### 3. Create the tables and security rules

Log the Supabase command-line tool in to your account (it opens your browser):

```bash
npx supabase login
```

Connect this folder to your project. Find the project reference (the letters in your project URL, e.g. `abcdefgh` in `https://abcdefgh.supabase.co`) and enter the database password when asked:

```bash
npx supabase link --project-ref your-project-ref
```

Create the tables, security rules and triggers in your project (it shows what will run and asks you to confirm):

```bash
npm run db:migrate
```

This does **not** load the sample data. Your real project starts empty.

### 4. Login settings in the dashboard

In **Authentication**:

1. **Sign In / Providers**: under **User Signups**, turn **off "Allow new users to sign up"** (we create every login ourselves) and save. Then open the **Email** provider, keep it on, and set the minimum password length to **12**.
2. **URL Configuration**: set **Site URL** to `http://localhost:3000`, and add `http://localhost:3000/**` under **Redirect URLs**. For the live site, set **Site URL** to `https://nzplacekeeper.vercel.app` (no slash at the end) and add `https://nzplacekeeper.vercel.app/**` under **Redirect URLs**.
3. **Emails → Templates**: do this **after step 7** (Resend). On the free plan Supabase only lets you edit templates once your own email sender (SMTP) is set up.
   - **Magic link**: subject `Your PlaceKeeper login link`. Paste the body from `supabase/templates/magic-link.html`.
   - **Invite user**: subject `You're invited to PlaceKeeper`. Paste the body from `supabase/templates/invite.html`.

   Paste both again whenever the files in `supabase/templates/` change: the live project doesn't pick them up by itself.

   These make the email links come back to our own `/auth/confirm` page. Until they're in place, owner magic links and invites don't work; the admin password login does.

Supabase's built-in email is limited to a few emails an hour. That's fine for testing. Step 7 switches login emails to Resend.

### 5. Create your admin login

Replace the email and name with yours. It asks for a password twice (at least 12 characters, with letters and a number) and doesn't show it as you type:

```bash
npm run admin:create -- you@yourdomain.co.nz "Your Name"
```

Run the same command again any time to reset your admin password. Add the rest of your team in the admin portal under **Users** (see "Team users" below).

### 6. Start the site and log in

Start a local web server that reloads as files change:

```bash
npm run dev
```

Then open http://localhost:3000/admin/login and log in.

- **Admin portal**: http://localhost:3000/admin
- **Owner portal**: http://localhost:3000/portal. Owners log in at `/login` with an emailed link, after you invite them (see "Properties and owners" below).

### 7. Email with Resend

Resend sends two kinds of email: the alert you get when someone asks for an appraisal, and (once set up below) the owners' login links.

1. Create a free account at https://resend.com.
2. **API Keys → Create API key** with "Sending access". Copy it into `.env.local` as `RESEND_API_KEY`. Treat it like a password.
3. Until your domain is set up, leave `EMAIL_FROM` empty: Resend then sends from its test address, and **only to the email you signed up to Resend with**. That's enough to try the appraisal alert.
4. Once you have your domain: **Domains → Add domain**, add the DNS records Resend shows at your domain provider, and wait for "Verified". Then set `EMAIL_FROM`, for example `PlaceKeeper <hello@yourdomain.co.nz>`.
5. **Login emails through Resend**: in Supabase, **Authentication → Emails → SMTP Settings**, turn on custom SMTP with host `smtp.resend.com`, port `465`, username `resend`, your API key as the password, and the same sender address. This removes Supabase's few-emails-an-hour limit.

Appraisal alerts go to the **contact email** in **Website → Contact details**. Until you change it from the placeholder, no alerts are sent and the Leads page says so. Requests are always saved either way.

**On Vercel**: add `RESEND_API_KEY`, `EMAIL_FROM`, `LEAD_HASH_SALT` and `DATA_ENCRYPTION_KEY` in **Project → Settings → Environment Variables** (Production and Preview), then redeploy.

## Editing the website

Log in to the admin portal and choose **Website** in the menu. Until you publish something, the site shows its original text, so nothing changes by accident.

### Page text (Home, Services, About, Contact, Privacy policy, Terms of use)

Each page is split into sections (for example the home page's hero, promises and service levels). For each section:

- **Save draft** keeps your changes private. The section shows "Draft changes not published".
- **Preview drafts** (top right) opens the real page in a new tab with all your saved drafts, under a coral "Preview" bar. Visitors still see the live site. Choose **Exit preview** when you're done.
- **Publish** puts the section live straight away.
- **Discard unpublished changes** goes back to the live text.

Lists (promises, steps, services, values) can be added to, removed and reordered with the arrow buttons. A section that still contains a placeholder in square brackets, such as `[YOUR FEE]%`, shows a reminder until you replace it.

The **privacy policy and terms of use** are written in Markdown with a live preview, like guides. Their starting text is a draft based on the Privacy Act 2020: fill in every detail in square brackets (business legal name, NZBN, postal address, privacy officer, how long you keep appraisal requests), have a lawyer check both pages, and update **Last updated** whenever you change them.

### Contact details

Email, phone, hours and the footer tagline. **Save and publish** updates the footer and the Contact page at once. Until you save them the site shows the placeholder details.

### Guides

Blog posts and local guides at `/guides`. Choose **New guide**, then:

- **Title**: the web address is made from it (you can change it before publishing; changing it later breaks old links).
- **Article**: written in Markdown, with a live preview beside it. `## Heading`, `**bold**`, `*italic*`, `- list item` and `[link text](https://…)` cover most needs. Pasted HTML is ignored, so nothing from another site can run on yours.
- **Cover image** (optional): any photo up to 20 MB. It's resized to 1600 pixels wide before upload. Describe the photo for people using screen readers.
- **Status**: Draft guides never appear on the site. Published guides appear straight away, or on the **publish date** if you set one in the future (NZ time; scheduled guides appear within the hour).
- **Preview** shows the guide as last saved, even if it's still a draft.

Property listings are edited under **Properties** (below). Not editable yet: the region names.

## Leads (appraisal requests)

Every "Get a rental appraisal" request appears in **Leads** in the admin portal, newest first, with a count of new ones in the menu. Open one to see the details, email or call them, set the status (New, Contacted, Appraisal booked, Signed, Lost) and keep private notes.

Spam protection: a hidden field catches bots, and each internet address can send at most 5 requests an hour. Only a scrambled (hashed) version of the address is kept, and it's cleared after 7 days, as the privacy policy says.

## Properties and owners

### Properties

**Properties → New property** creates one; the editor then has a section for each part, and each section saves on its own:

- **Details**: name, web address, street address (never shown on the website), town, region, rooms, summary and highlights (one per line). **Show on website** lists it at `/properties` with its own page; **Featured** puts it first on the home page.
- **Fees**: the management fee as a % of booking income, and the cleaning fee per stay including GST (the GST part is worked out and stored separately). These are placeholders until you confirm your fees; Milestone 5 uses them for statements.
- **Owners**: who owns it, and their shares, which must add up to 100%.
- **Booking links**: the public Airbnb, Bookabach and Trade Me addresses for the "Book" buttons. Clear a link to hide it.
- **Access**: door code, Wi-Fi password and notes. They're encrypted, shown as `••••` until you choose **Show and edit**, and never shown to owners or visitors.
- **Photos**: add several at once (each up to 20 MB, resized to 1600 pixels wide). Each needs a short description for people using screen readers. Use the arrows to reorder and **Make cover** for the main photo.
- **Archive property** takes it off the website and the owners' portal but keeps its history. You can restore it.

The website updates as soon as you save.

### Owners and portal invites

**Owners → New owner** adds an owner (a person or company) with their email. Then:

- **Invite to the portal** emails them a link (valid for one hour) that logs them in to the owner portal, where they see only their own properties. If the link expires, choose **Send the invite again**. Once they've logged in, the button becomes **Send login link**.
- The list shows each owner's portal status: Not invited, Invited (with the date) or Active.
- **Payout details**: owners enter their bank account and IRD number under **Profile** in their portal. You see them masked (`•••• 1234`) and can choose **Show and edit** to see or correct them. The GST number is shown when they're GST-registered.
- The email can't be changed after the owner has logged in, because it's their login.

## Team users

**Users** in the admin menu lists everyone who can log in to the admin portal. Every user has **full admin access**, including owners' payout details and other users. Property owners aren't listed here: invite them from **Owners**.

- **Add a user**: enter their name and email. They get an invite link (valid for one hour, works once), choose a password, and land on the dashboard. If the link expires, open them under **Users** and choose **Send the invite again**.
- **Forgotten password**: open the user and choose **Send login link**. Once logged in, they open their own name under **Users** and choose **Change your password**.
- **Turn off access** signs them out straight away and stops them logging in. Nothing they did is deleted, and **Turn access back on** restores it. You can't turn off your own access, so there's always one admin left.
- A user's email can't be changed, because it's their login. Add them again with the new email and turn the old one off.

## Bookings

### Importing from Airbnb and Bookabach

Each property's editor has a **Calendar imports** section. Paste each booking site's private calendar (iCal) link there and choose **Save and import**:

- **Airbnb**: Listings → your listing → Availability → Connect calendars → Export calendar. Copy the link ending in `.ics`.
- **Bookabach**: your listing's Calendar → Import/Export (or Sync calendars) → Export. Copy the calendar link.

The link works like a password: it's stored securely and only shown in part. Stays then import every hour (Airbnb only refreshes its link every few hours, so a new stay can take up to about 4 hours to appear). **Sync now** imports straight away. If an import fails, the property shows why, and the Bookings page and dashboard show a warning.

PlaceKeeper only reads these calendars; it never changes them. Block dates on Airbnb and Bookabach yourself too.

### Turn on the hourly import (once, after deploying)

1. Make a secret. In the terminal, this prints a long random value:

```bash
openssl rand -hex 32
```

2. In Vercel: Settings → Environment Variables → add `CRON_SECRET` with that value (type Secret, Production and Preview), then redeploy.

3. In the Supabase dashboard: SQL Editor → New query. Paste this, put in the same secret, and choose **Run**:

```sql
select vault.create_secret('https://nzplacekeeper.vercel.app/api/cron/ical-sync', 'ical_sync_url');
select vault.create_secret('<the CRON_SECRET value>', 'cron_secret');
```

Until those two values are saved, the hourly job does nothing. To change one later, use `vault.update_secret` or delete and re-create it under Integrations → Vault.

### Bookings, amounts and owner stays

**Bookings** has a calendar (4 weeks across every property; a list on phones) and a list you can filter by property, channel, dates and missing amounts. Overlapping stays get a warning sign.

- **Add booking** is for stays booked by phone, email or a repeat guest. Imported stays take their dates from the booking site; you can still edit the guest's first name, guest count and the note for the owner.
- **Amounts**: open a booking and enter the total the guest paid, the channel's fee and the cleaning fee, all including GST, from the booking site's payout report. The GST part of each is worked out and stored separately (type it in if the report differs). The dashboard counts stays that have started without amounts. Owners never see amounts in the portal, only on their statements.
- **Add block** records owner stays, maintenance and other dates that aren't available. Owners see them in their calendar. Blocks can also be added from the property editor.

Owners see a month calendar for each of their places, with booked and blocked nights, the guest's first name, guest count and channel. Changes show the next time they open the page.

## Statements

Each owner gets one statement a month covering all their places. A stay goes on the statement for the month it **checks out** (New Zealand dates).

### Each month

1. Open **Statements**. It shows last month; pick another with **Month**.
2. Click **Prepare drafts**. A draft is made (or refreshed) for every owner with a stay that checked out that month. Owners can't see drafts.
3. Fix anything listed under **To do**: a stay without amounts links straight to its booking, and a property needs a management fee.
4. Open each draft and check it. **Add an adjustment** for anything else: a charge you paid for the owner (a repair, say) or a credit. Enter the amount including GST; leave GST blank to work it out, or type `0` if there's none. Adjustments are kept when a draft is refreshed.
5. Click **Issue statement**. It's numbered (`PK-2026-11-0001`), turned into a PDF that is stored and never changes, and the owner is emailed a link to their portal. The email holds no amounts or attachment. Until Resend is set up, the page says **Not emailed** and offers **Send email** for later.

The owner sees the statement in their portal under **Statements**, with a **Download PDF** button, and the latest one on their home page.

**Mistakes**: an issued statement can't be edited. Open it, **Void this statement** with a reason, then prepare and issue a corrected one for the same month. The owner keeps both, the old one marked "Replaced".

### What the lines mean

| Line | Amount |
| --- | --- |
| Accommodation | What the guest paid, excluding GST, times the owner's share |
| Flat-rate credit (8.5%) | Owners **not** GST-registered: 8.5% of the GST-exclusive accommodation |
| GST on accommodation | GST-registered owners instead: the GST, for their own GST return |
| Channel fee, Cleaning | Deducted including GST |
| Management fee | The property's fee % of (accommodation − channel fee − cleaning, all excluding GST), plus GST once PlaceKeeper is registered |
| Adjustments | What you added |

**Net payable to you** is the total of the lines.

**Statement settings** (link on the Statements page): whether PlaceKeeper is GST-registered and its GST number, the GST and flat-rate credit rates, and a footer (for example when payouts are made). Changes apply to drafts and future statements; issued ones keep theirs.

**Ask your accountant to confirm before the first statement**: that PlaceKeeper is a listing intermediary under the marketplace GST rules; the 8.5% flat-rate credit for owners who aren't registered; passing the GST to registered owners; deducting channel and cleaning fees including GST; and the management fee base. The rules live in one place, `src/lib/gst.ts` and `src/lib/statements/calculate.ts`.

## Optional: a local copy with sample data

For trying things out and running the security tests without touching your real project. Needs [Docker Desktop](https://www.docker.com/products/docker-desktop/) running.

Start a local Supabase (the first run downloads a few GB):

```bash
npm run db:start
```

It prints a local `API URL`, `Publishable key` and `Secret key`. Put those in `.env.local` in place of your real project's values (keep a copy of the real ones).

Wipe the local database and reload the tables and sample data (3 owners, 6 properties, 40 bookings):

```bash
npm run db:reset
```

Sample logins (local only; the password for all three is `placekeeper-local-only`):

| Login | Where |
| --- | --- |
| `admin@example.test` | http://localhost:3000/admin/login |
| `owner1@example.test` (Hana Walker) | http://localhost:3000/login, then open the link from the local mailbox at http://127.0.0.1:54324 |
| `owner2@example.test` (Tom and Priya Lee) | as above |

Stop the local Supabase when you're done:

```bash
npm run db:stop
```

## Checks and tests

Code style and common mistakes:

```bash
npm run lint
```

TypeScript type checking:

```bash
npm run typecheck
```

Unit tests:

```bash
npm test
```

Security tests: prove owners can't read each other's data, the public can't read leads, and nobody but an admin sees website drafts or uploads photos. Needs the local Supabase from the section above:

```bash
npm run test:db
```

Login and website-editing flows in a real browser (builds the site first, needs the local Supabase):

```bash
npm run test:e2e -- --trace off
```

Locally the sample data includes a sample calendar feed (Nukuhau Riverside Cabin, Trade Me) that imports made-up stays, so **Sync now** works without real links. It only runs when `CHANNEL_MOCK_ENABLED=1` or in development; never set that on Vercel.

After changing the database, regenerate the TypeScript types:

```bash
npm run db:types
```

GitHub runs all of these on every push (`.github/workflows/ci.yml`).

## Branches and deployment

- `main` holds the current version of the site.
- Vercel deploys `main` as the live (production) site: https://nzplacekeeper.vercel.app. Any other branch pushed to GitHub gets its own preview link.
- When a merge into `main` adds a migration in `supabase/migrations/`, GitHub applies it to the live Supabase project (`.github/workflows/deploy-db.yml`). You can also run it by hand: **Actions → Deploy database migrations → Run workflow**.

The live site runs in Vercel's Sydney region (**Settings → Functions → Function Region**: `syd1`), next to the database.

### One-time set-up for automatic database changes

The workflow needs two secrets. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**.

| Secret | Where to find it |
| --- | --- |
| `SUPABASE_ACCESS_TOKEN` | Supabase dashboard → your avatar → **Account preferences → Access Tokens → Generate new token**. Treat it like a password. |
| `SUPABASE_PROJECT_ID` | The live project's reference: the letters in its URL, e.g. `abcdefgh` in `https://abcdefgh.supabase.co` |

Vercel and this workflow both start when you merge, so for a minute the new code can run against the old database. When a change needs a new migration, it's safest to merge the migration first and the code that uses it after.

### If the live address changes

For example, when you move to your own domain. Update all three places:

1. **Vercel**: `NEXT_PUBLIC_SITE_URL` (Production), then redeploy.
2. **Supabase → Authentication → URL Configuration**: **Site URL** and **Redirect URLs**. Login and invite links use these.
3. **Supabase → SQL Editor**: the address the hourly calendar import calls. Put the new address in this and choose **Run**:

```sql
select vault.update_secret(id, 'https://nzplacekeeper.vercel.app/api/cron/ical-sync')
from vault.secrets
where name = 'ical_sync_url';
```

One row back means it's updated. No rows means the import isn't turned on yet: see "Turn on the hourly import".

### Search engines (at launch)

Search engines are blocked until launch, so preview links and the unfinished site never show up in Google. When you go live:

1. In Vercel, **Project → Settings → Environment Variables**, add `SITE_INDEXING` with the value `on`, for **Production only** (never Preview).
2. Check `NEXT_PUBLIC_SITE_URL` is the live address (`https://nzplacekeeper.vercel.app`, or your own domain once you have one): the sitemap and sharing links use it.
3. Redeploy. `/robots.txt` then allows the website (never the portals or logins) and points to `/sitemap.xml`.
4. Optional: add the site to Google Search Console and submit the sitemap.

## Go live (version 1)

1. Upgrade **Vercel** and **Supabase** to Pro before the first real owner logs in (backups, no pausing, more email).
2. **Resend**: verify your domain, then set `EMAIL_FROM` (for example `PlaceKeeper <hello@placekeeper.co.nz>`) and `RESEND_API_KEY` in Vercel.
3. **Search engines**: follow the steps above (`SITE_INDEXING`, `NEXT_PUBLIC_SITE_URL`).
4. **Placeholders**: replace the marked fees (`[YOUR FEE]%`), promises and contact details in the website editor; have the privacy policy and terms reviewed by a lawyer.
5. **Accountant sign-off** on the statement GST treatment (see Statements), then set **Statement settings**.
6. Add your real properties and owners, delete the sample ones, and send the owner invites.
