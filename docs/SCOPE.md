# Property management platform: scope and Claude Code prompt

Dec 18, 2026 · @Chris K | Octavo Group

## Overview and key decisions

Build one platform in two phases: Phase 1 runs a small short-term rental (STR) portfolio across Airbnb, Bookabach and Trade Me; Phase 2 adds long-term residential tenancies on the same data model. Build the owner/guest experience and the business logic; integrate (don’t build) the channel sync.

**Decision 1 — Integrate a channel manager, don’t connect to Airbnb directly.** Airbnb’s API is partner-only and it is not taking new partner requests ([Hospitable](https://hospitable.com/airbnb-partnerships), [Lodgify](https://webflow-mkt.lodgify.com/encyclopedia/airbnb-api)). Use a channel manager / PMS with its own open API (e.g. Hospitable, Hostaway, Guesty, Smoobu, Lodgify; check Bookabach support — [Zeevou](https://zeevou.com/channels/bookabach/) lists it). Our platform reads reservations, calendars and payouts from it and becomes the owner-facing and operations layer on top. iCal sync is the fallback for any channel the manager doesn’t cover.

**Decision 2 — Model GST as a listing intermediary from day one.** Since 1 April 2024 online marketplaces collect 15% GST on short-stay accommodation and cleaning fees ([IRD](https://ird.govt.nz/sharing-economy/online-marketplaces/gst-changes)). A property manager listing on an owner’s behalf is a “listing intermediary” and administers the flat-rate credit (8.5% for non-GST-registered owners) instead of the marketplace ([IRD](https://www.ird.govt.nz/gst-changes), [IRD](https://www.ird.govt.nz/sharing-economy/sellers-of-listed-services/short-stay-accommodation)). Direct bookings through your own site fall under ordinary GST rules. Owner statements must show this correctly — confirm the treatment with your accountant before launch.

**Decision 3 — One data model for both phases.** Property, owner, unit, booking/tenancy, ledger and maintenance are shared; STR and long-term differ only in the “occupancy” record (stay vs tenancy) and their compliance modules.

**Decision 4 — Direct bookings are a Phase 1b add-on, not MVP.** Start with the website as a lead-gen and owner-acquisition site that links out to listings; add direct booking with Stripe once the core is stable.

## Start with the basics

Version 1 runs the first few properties on free plans with five features; everything else in this doc is the long-term plan, added once owners are using it.

1. **Website**: home, services, contact, and a “Get a rental appraisal” form that saves a lead and emails you
2. **Logins and roles**: admin (you) and owners, with Supabase Auth and row-level security
3. **Properties and owners**: add properties, invite owners by magic link
4. **Bookings**: Airbnb and Bookabach calendars pulled in by iCal link, plus manual entry of booking amounts (gross, channel fee, cleaning, GST)
5. **Owner portal**: booking calendar and a simple monthly statement (PDF)

**Not in version 1**: channel manager, direct booking and Stripe, cleaner/staff logins, maintenance approvals, Xero sync, guest pages, reporting, analytics and error tracking.

**Before the first real owner logs in**: move Vercel to Pro and Supabase to Pro (about US$45/month combined) — Vercel’s free plan is for non-commercial use only, and Supabase’s free plan pauses inactive projects and has no automatic backups.

## Users and roles

Five roles, enforced by row-level security so every user sees only their own properties and records.

| Role | Who | Sees and does | Phase |
| --- | --- | --- | --- |
| Admin | You, future staff | Everything: properties, owners, bookings, money, staff, settings | 1 |
| Staff / field | Cleaners, maintenance contractors | Their assigned jobs, checklists, photo upload, mark complete | 1 |
| Owner (client) | Property owners | Their properties, bookings calendar, statements, payouts, documents, maintenance approvals | 1 |
| Guest | STR guests | Pre-arrival page: check-in guide, house rules, wifi, local tips (token link, no login) | 1 |
| Tenant | Long-term tenants | Lease, rent ledger, maintenance requests, inspection reports, documents | 2 |

## Phase 1 scope: short-term rentals

Phase 1 delivers a public website, an owner portal and an admin portal that together run 5–20 STR properties without spreadsheets.

### Public website (front end)

- Home, Services (STR management, later long-term), Pricing / fees, About, Contact
- Property showcase: each managed property with photos and “Book on Airbnb / Bookabach / Trade Me” links
- Owner lead capture: “Get a rental appraisal” form (address, bedrooms, current use) → creates a lead in admin
- Blog / guides for SEO (e.g. “Holiday rental management in \[region\]”)
- Privacy policy and terms (NZ Privacy Act 2020)
- Fast, mobile-first, SEO metadata, Open Graph, sitemap

### Owner portal (client back end)

- Dashboard: occupancy %, nights booked, gross revenue, net to owner, upcoming stays, month vs last year
- Booking calendar per property (read from channel manager), with owner-block requests for personal use
- Monthly owner statements: bookings, channel fees, management fee, cleaning, maintenance, GST / flat-rate credit, net payout — PDF download
- Maintenance: see jobs, approve quotes over an agreed threshold, view before/after photos
- Documents: management agreement, insurance, compliance certificates
- Profile: bank account for payouts, GST registration status and IRD number (needed for marketplace GST rules)
- Notifications by email: new booking, statement ready, approval needed

### Admin portal

- **CRM**: leads pipeline (new → appraisal → signed), owners, contacts
- **Properties**: details, photos, amenities, access codes (encrypted), fee structure per property, channel listing IDs
- **Bookings**: unified list and multi-property calendar synced from the channel manager; manual and direct bookings
- **Operations**: auto-create a turnover clean on every checkout; assign cleaner; checklists with photo proof; linen and consumables tracking
- **Maintenance**: jobs, contractors, quotes, owner approval, invoices against the owner ledger
- **Finance**: trust-style ledger per owner, payout reconciliation from channels, management fee calc, owner statement generation, export to Xero
- **Guest comms**: templated pre-arrival / check-in / checkout messages and a guest guide page per property
- **Reporting**: portfolio revenue, occupancy, ADR, RevPAR, by property and month
- **Settings**: users and roles, fee templates, message templates, audit log

### Out of scope for Phase 1

Dynamic pricing (use the channel manager’s or PriceLabs), a native mobile app, direct booking checkout (Phase 1b), and building our own channel connections.

## Phase 2 scope: long-term residential

Phase 2 adds tenancies to the same properties, owners and ledger, plus the compliance that the Residential Tenancies Act 1986 and Healthy Homes Standards require. Confirm every rule below against [tenancy.govt.nz](https://www.tenancy.govt.nz) before building it.

- **Listings and applications**: vacancy listings on the website, push to Trade Me Property, online application form, viewing bookings, applicant shortlist with references and credit-check status
- **Tenancy agreements**: generate from template, e-sign, store; fixed-term and periodic; renewals
- **Bond**: record bond, track lodgement with Tenancy Services and the bond number, refunds at end of tenancy
- **Rent**: rent schedule, ledger per tenancy, arrears alerts and reminders, bank-feed matching (via Xero or Akahu), rent-increase rules and notice dates
- **Inspections**: routine and ingoing/outgoing inspections on mobile with photos, PDF reports to owners and tenants
- **Healthy Homes**: per-property compliance record (heating, insulation, ventilation, moisture, draught stopping) with evidence and expiry tracking
- **Tenant portal**: ledger, pay rent info, maintenance requests with photos, documents, inspection reports
- **Notices**: templated notices with statutory notice periods calculated
- **Owner portal additions**: tenancy status, arrears, inspection reports, compliance status

The data model, roles, ledger, maintenance and documents built in Phase 1 are reused unchanged; Phase 2 is new modules, not a rebuild.

## Tech stack and data model

One Next.js app on Supabase, with the public site, owner portal, tenant portal and admin portal as route groups sharing one database and auth.

| Layer | Choice | Version 1 | Cost |
| --- | --- | --- | --- |
| Code and version control | GitHub | Yes | Free |
| Coding | Claude Code | Yes | US$20/month (upgrade only if you hit limits) |
| Domain and DNS | `.co.nz` domain; Cloudflare DNS | Yes | Domain \~NZ$20–30/year; DNS free |
| App | Next.js (App Router), TypeScript, Tailwind, shadcn/ui | Yes | Free |
| Hosting | Vercel (Sydney region) | Yes | Free while building; Pro at launch |
| Database, logins, files | Supabase (Postgres, Auth, Storage, RLS, cron) — no Clerk | Yes | Free while building; Pro US$25/month at launch |
| Email | Resend | Yes | Free |
| PDFs | React-PDF | Yes | Free |
| Booking sync | iCal links first; channel manager API later | iCal only | Channel manager later, per property |
| Payments | Stripe (NZD), direct booking only | Later | Per transaction |
| Analytics / errors | PostHog, Sentry | Later | Free |
| Accounting | Xero API | Later | Existing Xero plan |
| Not needed | Clerk (Supabase handles logins), Pinecone (no AI search), Upstash (Supabase cron covers jobs) | — | — |

**Core tables**: `organisations`, `profiles` (role), `owners`, `properties`, `property_owners`, `channel_listings`, `bookings` (source, guest, dates, gross, fees, GST, net), `blocks`, `tasks` (clean, maintenance), `contractors`, `quotes`, `ledger_entries` (owner, property, type, amount, GST, reference), `statements`, `payouts`, `documents`, `message_templates`, `leads`, `audit_log`. Phase 2 adds `tenancies`, `tenants`, `applications`, `bonds`, `rent_schedules`, `inspections`, `compliance_items`, `notices`.

**Money rules**: store cents as integers in NZD, store GST separately on every ledger line, never edit a posted ledger entry (reverse and repost), and make every statement reproducible from the ledger.

## Milestones and build order

Milestones 1–5 build version 1 (about 5–6 weeks part-time with Claude Code); 6–11 complete Phase 1 once owners are using it. Each milestone ends with something usable and is a natural Claude Code session boundary.

1. **Foundation** (1 wk): repo, Next.js + Supabase, Supabase Auth, admin and owner roles, RLS, base layouts, seed data
2. **Website** (1 wk): pages, appraisal form → lead + email via Resend, SEO basics
3. **Properties and owners** (1 wk): admin CRUD, photos, fee settings per property, owner invites, owner dashboard shell
4. **Bookings** (1–2 wks): iCal import per listing on a schedule, manual booking entry with amounts, unified calendar for admin and owners
5. **Simple statements** (1 wk): monthly owner statement from bookings and fees, PDF download, email when ready — **version 1 done; upgrade Vercel and Supabase, then go live**
6. **Operations**: auto turnover cleans, cleaner job links, checklists with photos, maintenance and owner approvals
7. **Finance**: immutable ledger, GST / flat-rate credit module, payouts, Xero export
8. **Channel manager**: replace iCal with a channel manager provider behind the same adapter
9. **Guest comms and reporting**: guest guide pages, message templates, revenue and occupancy reports, PostHog and Sentry
10. **Direct booking**: availability search, Stripe checkout, ordinary-GST handling
11. **Audit and polish**: audit log, staff roles, accessibility and performance pass

Phase 2 (long-term rentals) follows as its own milestone set once Phase 1 has run live for a month or two.

## Open questions

These change the build; answer them before or during Milestone 1.

- [ ] Business name, domain and brand colours/logo — *partly answered 18/12/2026: name **PlaceKeeper** (one word, changed from "Place Keeper" on 18/12/2026); "sleek and funky" design (option D, chosen 18/12/2026): warm paper `#FBF7F0`, ink outlines `#121212`, coral `#FF5B3A` and kawakawa green `#1E4D3B`, Bricolage Grotesque type. Domain and logo still to decide.*
- [ ] Which channel manager? Pick one with an open API and Airbnb + Bookabach coverage; check Trade Me holiday listings support
- [ ] Fee model: % of gross, % of net, or flat per stay; who pays cleaning and linen
- [ ] Do owner payouts flow through your own trust account, or straight from the channels to owners?
- [ ] Are you GST-registered, and which owners are? (drives listing-intermediary GST and flat-rate credit handling — confirm with accountant)
- [x] Region(s) you’ll operate in (for website SEO and contractor lists) — *answered 18/12/2026: Taupō and Auckland (including Waiheke Island). Narrowed from five regions on 18/12/2026.*
- [ ] Do cleaners need logins, or SMS links to their jobs?
- [ ] Use Xero for the business accounts? (assumed yes)

## The Claude Code kickoff prompt

Export this doc as Markdown, save it in an empty repo as `docs/SCOPE.md`, start Claude Code in that folder, and paste the prompt below. It builds version 1 only (“Start with the basics”), starts with a clickable website preview for your approval, plans first, and writes a `CLAUDE.md` for future sessions. Start each later milestone with: “Read CLAUDE.md and docs/SCOPE.md. Plan Milestone N, wait for my approval, then build it.”

```markdown
You are the lead engineer building a property management platform for a new New Zealand business. The full scope is in docs/SCOPE.md — read it completely before doing anything. We are building VERSION 1 ONLY (the "Start with the basics" section, Milestones 1–5). The rest of the scope is the long-term plan: design for it, don't build it.

## Version 1
1. Public website: home, services, contact, "Get a rental appraisal" form (saves a lead, emails me)
2. Logins and roles: admin (me) and owner (clients)
3. Properties and owners: admin CRUD, photos, fee settings, owner invites by magic link
4. Bookings: iCal import from Airbnb/Bookabach listing URLs on a schedule, plus manual booking entry with amounts (gross, channel fee, cleaning, GST, net); calendar for admin and owners
5. Owner portal: dashboard, booking calendar, simple monthly statement as PDF

Phase 1 later adds cleaning/maintenance ops, a full finance ledger, a channel manager, guest pages, direct booking with Stripe. Phase 2 adds long-term tenancies. The data model must absorb these as new modules, never a rebuild.

## Stack (use exactly this; ask before adding anything)
- Next.js (App Router) + TypeScript (strict) + Tailwind + shadcn/ui
- Supabase for database, auth, storage, row level security and scheduled jobs (pg_cron / Edge Functions). Use Supabase Auth — NOT Clerk. Magic link for owners, email + password for admin.
- Resend for email; React-PDF for statements
- Route groups: (site), (owner), (admin); middleware enforces role access
- Zod + React Hook Form for forms; TanStack Table for admin tables
- Supabase migrations in /supabase/migrations; generated types; seed script with realistic NZ sample data (3 owners, 6 properties, 40 bookings)
- Vitest for unit tests, Playwright for the key owner and admin flows
- Hosting: Vercel + Supabase on free plans while building (Sydney / ap-southeast-2)
- Do NOT add Clerk, Pinecone, Upstash, Stripe, PostHog or Sentry in version 1.

## Non-negotiable rules
- Security: RLS on every table, deny by default. Owners see only their own properties, bookings and statements; admin sees all. Write tests that prove an owner cannot read another owner's data.
- Money: integer cents, NZD, GST stored separately on every amount. Statements must be reproducible from stored data.
- GST: we act as a "listing intermediary" under NZ marketplace GST rules for short-stay accommodation. Keep GST logic in one isolated, tested module with configurable rates (15% GST, 8.5% flat-rate credit) and a code comment that the treatment must be confirmed by an accountant.
- Channels: do NOT integrate with Airbnb's API (partner-only). Build a ChannelProvider adapter interface; implement an iCal provider and a mock provider now so a channel-manager provider can drop in later. All bookings normalise into one bookings table with source.
- Sensitive data (door codes, bank accounts, IRD numbers) encrypted at rest and never logged.
- NZ conventions: en-NZ spelling, DD/MM/YYYY, NZD, Pacific/Auckland timezone for all business dates.
- Mobile-first owner views; accessible (WCAG AA).
- Small, reviewable commits. No secrets in the repo: .env.local plus an .env.example.

## How to work with me
- I'm newer to terminal-based development: briefly explain any command I need to run and why.
- When you change existing code, show exact find/replace blocks or the full file, not descriptions.
- Use plan mode first. Don't write code until I approve the plan.
- Ask me about anything in "Open questions" in SCOPE.md that blocks the current milestone; make clearly-marked assumptions for the rest.

## Your first task: a website preview for my approval
Before any database, auth or portal work, show me what the public website will look like.
1. Read docs/SCOPE.md.
2. Ask me up to 5 quick questions first: business name (or a placeholder), region(s), the feel I want (e.g. coastal and relaxed, premium, modern and clean), brand colours if any, and 2–3 websites I like.
3. Build a static, clickable preview of the public site only: Home, Services (short-term now, long-term "coming soon"), Our properties (3–4 sample properties with placeholder photos and "Book on Airbnb / Bookabach" buttons), About, Contact, and the "Get a rental appraisal" form (front end only, shows a thank-you message, saves nothing). Include a header with an "Owner login" button that goes to a placeholder login screen.
4. Use realistic NZ placeholder copy, not lorem ipsum. Mobile-first and responsive. Use free placeholder images or neutral image blocks; no copyrighted photos or brand logos other than text links to the booking sites.
5. Build it inside the Next.js app in the (site) route group with static data, so we keep it — no Supabase yet.
6. Tell me exactly how to run it (the command, then the local URL to open), and also how to deploy it to a free Vercel preview link so I can view it on my phone.
7. Stop. I'll give feedback; revise until I say "approved".

## After the website is approved
1. Create CLAUDE.md at the repo root: project summary, version 1 scope, stack, folder structure, commands (dev, test, migrate, seed, typegen), conventions, the rules above, the approved design direction, and a Milestone 1–5 checklist.
2. Propose the database schema as docs/SCHEMA.md: version 1 tables in full (key columns, relationships, enums, RLS summary per table), plus a short note on how later modules (ledger, tasks, tenancies) attach without breaking it.
3. Give me a step-by-step plan for Milestone 1 (Foundation) only, list any questions, and stop for my approval.

After that approval, build Milestone 1: Supabase setup and migrations, Supabase Auth with admin and owner roles, RLS, middleware, owner and admin layouts with navigation, seed data, tests, and a README with setup steps. Finish by running lint, typecheck and tests, then summarise what was built and what's next.
```
