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
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` for now (the Vercel address later) |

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

1. **Sign In / Providers → Email**: keep Email on, turn **off "Allow new users to sign up"** (we create every login ourselves), and set the minimum password length to **12**.
2. **URL Configuration**: set **Site URL** to `http://localhost:3000`, and add `http://localhost:3000/**` under **Redirect URLs**. When the site goes live on Vercel, change these to the live address.
3. **Emails → Templates**:
   - **Magic link**: subject `Your PlaceKeeper login link`. Paste the body from `supabase/templates/magic-link.html`.
   - **Invite user**: subject `You're invited to the PlaceKeeper owner portal`. Paste the body from `supabase/templates/invite.html`.

   These make the email links come back to our own `/auth/confirm` page.

Supabase's built-in email is limited to a few emails an hour. That's fine for testing; Milestone 2 switches to Resend.

### 5. Create your admin login

Replace the email and name with yours. It asks for a password twice (at least 12 characters, with letters and a number) and doesn't show it as you type:

```bash
npm run admin:create -- you@yourdomain.co.nz "Your Name"
```

Run the same command again any time to reset your admin password.

### 6. Start the site and log in

Start a local web server that reloads as files change:

```bash
npm run dev
```

Then open http://localhost:3000/admin/login and log in.

- **Admin portal**: http://localhost:3000/admin
- **Owner portal**: http://localhost:3000/portal. Owners log in at `/login` with an emailed link. Inviting owners arrives in Milestone 3.

## Editing the website

Log in to the admin portal and choose **Website** in the menu. Until you publish something, the site shows its original text, so nothing changes by accident.

### Page text (Home, Services, About, Contact)

Each page is split into sections (for example the home page's hero, promises and service levels). For each section:

- **Save draft** keeps your changes private. The section shows "Draft changes not published".
- **Preview drafts** (top right) opens the real page in a new tab with all your saved drafts, under a coral "Preview" bar. Visitors still see the live site. Choose **Exit preview** when you're done.
- **Publish** puts the section live straight away.
- **Discard unpublished changes** goes back to the live text.

Lists (promises, steps, services, values) can be added to, removed and reordered with the arrow buttons. A section that still contains a placeholder in square brackets, such as `[YOUR FEE]%`, shows a reminder until you replace it.

### Contact details

Email, phone, hours and the footer tagline. **Save and publish** updates the footer and the Contact page at once. Until you save them the site shows the placeholder details.

### Guides

Blog posts and local guides at `/guides`. Choose **New guide**, then:

- **Title**: the web address is made from it (you can change it before publishing; changing it later breaks old links).
- **Article**: written in Markdown, with a live preview beside it. `## Heading`, `**bold**`, `*italic*`, `- list item` and `[link text](https://…)` cover most needs. Pasted HTML is ignored, so nothing from another site can run on yours.
- **Cover image** (optional): any photo up to 20 MB. It's resized to 1600 pixels wide before upload. Describe the photo for people using screen readers.
- **Status**: Draft guides never appear on the site. Published guides appear straight away, or on the **publish date** if you set one in the future (NZ time; scheduled guides appear within the hour).
- **Preview** shows the guide as last saved, even if it's still a draft.

Not editable yet: the property listings (Milestone 3), the region names, and the privacy policy and terms (later in Milestone 2).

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

After changing the database, regenerate the TypeScript types:

```bash
npm run db:types
```

GitHub runs all of these on every push (`.github/workflows/ci.yml`).

## Branches and deployment

- `main` holds the current version of the site.
- Vercel deploys `main` as the live (production) site. Any other branch pushed to GitHub gets its own preview link.
