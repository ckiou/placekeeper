# CLAUDE.md

Guidance for Claude Code (and people) working in this repository. Read this, `AGENTS.md` and `docs/SCOPE.md` before starting a milestone.

## Project summary

**PlaceKeeper** is a property management platform for a new New Zealand holiday-home (short-term rental) business operating in **Taupō and Auckland** (including Waiheke Island). One Next.js app on Supabase provides:

- a public website that wins owners (appraisal leads) and links guests to Airbnb and Bookabach listings;
- an **owner portal** (mobile-first) for bookings, calendars and monthly statements;
- an **admin portal** for the business: properties, owners, bookings, statements, leads and website content (CMS).

Full long-term scope: `docs/SCOPE.md`. Database design: `docs/SCHEMA.md`.

## Version 1 scope (Milestones 1–5 only)

Build only this. Design the data model so later modules attach without a rebuild.

1. **Website**: home, services, properties, about, contact, and a "Get a rental appraisal" form that saves a lead and emails the admin. Plus a simple **CMS** in the admin portal (decided 18/12/2026) for page text, blog/guide posts and contact details.
2. **Logins and roles**: admin (email + password) and owners (magic link), Supabase Auth, row-level security.
3. **Properties and owners**: admin CRUD, photos, fee settings, owner invites by magic link.
4. **Bookings**: iCal import per listing on a schedule, manual entry of booking amounts, calendar for admin and owners.
5. **Owner portal**: dashboard, booking calendar, simple monthly statement as PDF.

**Not in version 1**: channel manager, direct booking and Stripe, cleaner/staff logins, maintenance approvals, Xero sync, guest pages, reporting, analytics and error tracking (PostHog, Sentry), long-term tenancies.

## Stack (use exactly this; ask before adding anything)

- Next.js 16 (App Router, Turbopack, `cacheComponents`), TypeScript strict, Tailwind CSS 4, shadcn/ui (new-york, `radix-ui` package)
- Supabase: Postgres, Auth, Storage, RLS, scheduled jobs (pg_cron / Edge Functions). **No Clerk.**
- Resend (email), React-PDF (statements)
- Zod 4 + React Hook Form; TanStack Table for admin tables
- Vitest (unit), Playwright (key flows)
- Vercel + Supabase, Sydney region (ap-southeast-2), free plans while building; both move to Pro before the first real owner logs in
- **Do NOT add** Clerk, Pinecone, Upstash, Stripe, PostHog or Sentry in version 1.

**This is not the Next.js you know.** Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code. Notable: `middleware.ts` is now **`proxy.ts`**; with `cacheComponents` any read of `cookies()` must sit behind `<Suspense>`; see `guides/authentication.md` and `guides/authentication-with-cache-components.md`.

## Folder structure

```
src/
  app/
    (site)/      public website; /login is the owner magic-link login
    (owner)/portal/        owner portal (mobile-first, bottom tab bar)
    (admin)/admin/login/   admin password login
    (admin)/admin/(app)/   admin portal pages incl. the CMS (Website)
    auth/        /auth/confirm (email links) and /auth/refresh (role changed)
    layout.tsx   root layout, font, metadata
    globals.css  design tokens and global styles
  components/
    ui/          shadcn/ui components (copied source; edit freely)
    site/        public website components
    auth/ admin/ owner/ portal/ statements/   login forms, portal components and the shared statement view (admin/properties, admin/owners, admin/users: editor sections; admin/pill.tsx: status labels)
  content/site.ts  the CMS's original text (used until a section is published)
  content/sample-photos.ts  labelled Unsplash placeholders (public/sample-photos) for the home hero and the sample properties only
  content/legal.ts original privacy policy and terms (drafts with placeholders, for lawyer review)
  lib/
    content/     CMS: sections.ts (schema, original text, form fields per section), get-content.ts (cached website reads), actions.ts (save/publish), posts.ts, settings.ts
    channels/    ChannelProvider adapter: types.ts, ical/ (parse.ts, fetch.ts), mock.ts, providers.ts, reconcile.ts (pure import rules), sync.ts (hourly import, secret key)
    bookings/    calendar.ts (date maths), stay-label.ts (calendar bar text), admin-data.ts and admin-actions.ts (bookings, amounts, blocks), feed-data.ts and feed-actions.ts (calendar links), owner-data.ts (portal; no amounts)
    statements/  calculate.ts (pure statement maths, uses gst.ts), drafts.ts (build a draft from bookings), admin-actions.ts (prepare, adjust, issue, void, email), admin-data.ts, data.ts (views; RLS decides), pdf.tsx (React-PDF, fonts/), pdf-download.ts
    leads/       appraisal form: actions.ts (public server action: honeypot, rate limit, save, alert), intake.ts (spam checks), admin-actions.ts
    properties/  admin-actions.ts and admin-data.ts (editor), owner-data.ts (portal), get-public.ts (cached website reads), photos.ts (paths, URLs, cache tags)
    owners/      admin-actions.ts (incl. invites), admin-data.ts, portal-actions.ts and portal-data.ts (owner's own details and payout)
    users/       admin-actions.ts and admin-data.ts: team users (admin logins): add, invite, turn access off and on
    crypto/      secret.ts: AES-256-GCM for bank, IRD and access values (server-only, DATA_ENCRYPTION_KEY)
    gst.ts       the only place for GST maths (rates in basis points; treatment to be confirmed by an accountant)
    mask.ts      •••• 1234 display of secrets
    images/      resize.ts: browser-side resize to WebP before upload
    email/       send.ts (Resend, server-only; skipped without RESEND_API_KEY), lead-alert.ts (the alert email)
    seo.ts       page metadata, robots.txt (SITE_INDEXING launch switch), sitemap; seo-json-ld.ts
    auth/        route-access.ts (pure redirect rules), dal.ts (requireAdmin/requireOwner), actions.ts
    supabase/    server.ts, client.ts, admin.ts (secret key, server-only), database.types.ts (generated)
    validation/  Zod schemas shared by forms and server actions
    format.ts    NZD and DD/MM/YYYY formatting, todayInNZ()
    utils.ts     cn() helper
  proxy.ts       session refresh and optimistic role redirects
supabase/
  config.jsonc   local stack settings (sign-ups off, email templates)
  migrations/    SQL migrations, one change per file
  seed.sql       local sample data only (3 owners, 6 properties, 40 bookings)
  templates/     login and invite email bodies
scripts/create-admin.ts   npm run admin:create
tests/
  rls/           security tests against the local database, as each role
  e2e/           Playwright login and access flows
docs/
  SCOPE.md       full scope and open questions
  SCHEMA.md      database design
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` then `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run test:db` | RLS security tests (needs the local Supabase) |
| `npm run test:e2e` | Playwright flows against a production build (pass `--trace off`; needs the local Supabase) |
| `npm run db:start` / `db:stop` | Start or stop the local Supabase stack (Docker) |
| `npm run db:reset` / `db:seed` | Rebuild the local database from migrations and load `seed.sql` |
| `npm run db:migrate` | Push migrations to the linked (real) project |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` from the local database |
| `npm run admin:create -- email "Name"` | Create or reset an admin login in the project in `.env.local` |

Finish every milestone by running lint, typecheck and tests.

## Non-negotiable rules

- **Security**: RLS on every table, deny by default. Owners see only their own properties, bookings and statements; admin sees all. Keep tests proving an owner cannot read another owner's data. Proxy checks are optimistic only: authorise again next to the data (Data Access Layer + RLS).
- **Money**: integer cents, NZD, GST stored separately on every amount. Statements must be reproducible from stored data (snapshot lines and rates when issued).
- **GST**: we act as a "listing intermediary" under NZ marketplace GST rules for short-stay accommodation. All GST logic lives in one isolated, tested module with configurable rates (15% GST, 8.5% flat-rate credit) and a comment that the treatment must be confirmed by an accountant.
- **Channels**: never integrate with Airbnb's API. Use a `ChannelProvider` adapter interface with an iCal provider and a mock provider; all bookings normalise into one `bookings` table with a `source`.
- **Sensitive data** (door codes, bank accounts, IRD numbers): encrypted at rest, kept in admin-only tables, never logged, never sent to the browser unless the viewer is allowed to see it.
- **NZ conventions**: en-NZ spelling, DD/MM/YYYY, NZD, Pacific/Auckland for all business dates.
- **Accessibility**: WCAG AA everywhere; owner views mobile-first.
- **Commits**: small and reviewable. No secrets in the repo: `.env.local` (ignored) plus `.env.example` (committed, no values).

## Conventions

- Every website page sets its metadata with `pageMetadata()` from `src/lib/seo.ts` (canonical address, social card, the shared image). Add new public pages to `sitemapPages` there.
- Never log personal details (lead names, emails, messages): log error codes only.
- Website copy, prices and contact details are content, not code. Page text, guides and contact details live in the CMS tables; `src/content/site.ts` holds the original text the site falls back to. Properties come from the database (`src/lib/properties/get-public.ts`); saving a property refreshes the `properties` and `property:<slug>` cache tags.
- To add an editable section: add its schema, original text and fields in `src/lib/content/sections.ts`, then read it in the page with `getPageContent(page)`. Publishing refreshes the page's cache tag (`updateTag`); admins preview drafts with Draft Mode at `/admin/website/preview`.
- Placeholders (fees `[YOUR FEE]%`, promises, contact details, sample properties) must stay clearly marked until the owner confirms them.
- Forms: a Zod schema in `src/lib/validation/`, used by both the React Hook Form client and the server action.
- Unlayered CSS in `globals.css` styles the design system (buttons, panels, photos); prefer tokens (`bg-primary`, `text-muted-foreground`, `rounded-(--radius-panel)`) over raw colours.
- Encrypt sensitive values with `encryptSecret(value, secretContext.x(rowId))` from `src/lib/crypto/secret.ts`; show them with `maskSecret()` and decrypt only in an admin action the viewer chose ("Show").
- Server-only code (service role key, encryption, email) lives in modules that import `server-only`.
- Auth: the role lives in `profiles.role`, mirrored to the login's `app_metadata.role` (server-set only; never `user_metadata`). Pages that read the session render inside `<Suspense>`; `createClient()` in `src/lib/supabase/server.ts` calls `connection()` first. The public website reads with `createPublicClient()` (no cookies) so it can stay static.
- Team users are never deleted, only turned off (`profiles.deactivated_at`): RLS then refuses them at once, and a trigger bans the login and ends its sessions. New access helpers for admins must check it too.
- New tables: enable RLS in the same migration, add policies, and grant `anon` only what the website needs (anon has no table privileges by default). Add security tests in `tests/rls/`.

## Approved design direction (18/12/2026)

"Sleek and funky", design option D. Single typeface **Bricolage Grotesque** (loaded with `next/font`).

| Token | Colour | Use |
| --- | --- | --- |
| Paper | `#FBF7F0` | page background |
| Ink | `#121212` | text, 2px outlines, hard offset shadows |
| Muted text | `#5A534B` | secondary text |
| Sand | `#F1E8DA` | soft panels and chips |
| Coral | `#FF5B3A` | buttons and highlights, **only behind ink text**, never as text on paper |
| Kawakawa | `#1E4D3B` | links, focus rings, feature panels (light text on it) |

Signature details: pill buttons with ink borders and a hard shadow on hover, outlined cards, a coral squiggle under the hero headline, a spinning "Free appraisal" sticker, a scrolling region band, outlined step numbers, sun-and-hills illustrations in place of missing photos (the home hero and sample properties use labelled Unsplash "Sample photo" placeholders). Motion stops under `prefers-reduced-motion`.

### Admin portal: "Kawakawa rail" (22/12/2026)

The admin uses the same typeface, star and colours in a calmer way: white pages, a kawakawa menu, green buttons, thin lines and small corners. The website and owner portal keep the design above.

- It is a theme: `data-theme="admin"` on the admin layout and login page swaps the tokens in `globals.css`. Anything that renders in a portal (e.g. a sheet or dialog) needs `data-theme="admin"` too; `data-admin-rail` marks the green menu areas.
- **Coral means "needs attention"** in the admin (`bg-attention`, `<Pill tone="attention">`, `data-tone="attention"` panels) and today's date. It is never a button or decoration there.
- Stays are coloured by where they were booked with `data-source` (`<SourceLabel>` in lists); always write the name beside the colour.

## Working with the owner of this repo

- They are newer to terminal-based development: briefly explain any command they need to run and why, one command per code block.
- When changing existing code, show exact find/replace blocks or the full file, not descriptions.
- Plan first; don't write code for a milestone until its plan is approved.
- Ask about any `docs/SCOPE.md` open question that blocks the current milestone; make clearly marked assumptions for the rest.
- Work on and push to the `main` branch.

## Milestones

- [x] Website preview approved (18/12/2026)
- [x] **1. Foundation** (20/12/2026): Supabase setup and migrations, Supabase Auth (admin password, owner magic link), roles, RLS, `proxy.ts`, owner and admin layouts with navigation, seed data, tests, README setup steps
- [x] **2. Website + CMS** (21/12/2026): CMS in the admin portal for page text, blog/guides and contact details (20/12/2026); appraisal form saves a lead (honeypot, rate limit) and emails the admin through Resend, with an admin Leads page; SEO basics (metadata, Open Graph image, sitemap, robots.txt behind `SITE_INDEXING`); privacy policy and terms in the CMS (drafts awaiting lawyer review)
- [x] **3. Properties and owners** (21/12/2026): admin CRUD, photos (Storage), fee settings, owner invites by magic link, owner dashboard shell; the public property pages read from the database
- [x] **4. Bookings** (21/12/2026): `ChannelProvider` (iCal + mock), hourly iCal import per listing (pg_cron → `/api/cron/ical-sync`), manual bookings, amounts in admin-only `booking_private_details` with GST split, owner stays as blocks, admin timeline and list, owner month calendar (dates only)
- [x] **5. Simple statements** (21/12/2026): monthly owner statement by check-out month (GST module, flat-rate credit, owner shares), admin review with adjustments then issue (numbered, PDF stored once, link-only email), void and re-issue, owner portal view and PDF download. **Version 1 done**: upgrade Vercel and Supabase to Pro, then go live.
