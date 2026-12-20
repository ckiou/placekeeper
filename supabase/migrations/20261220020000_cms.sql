-- Website CMS: contact details, editable page sections (draft + published) and guide posts.

-- Contact details and other site-wide settings, one row per organisation.
create table public.site_settings (
  organisation_id uuid primary key references public.organisations (id) on delete cascade,
  contact_email text check (length(contact_email) <= 254),
  contact_phone text check (length(contact_phone) <= 40),
  office_hours text check (length(office_hours) <= 200),
  tagline text check (length(tagline) <= 120),
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- Editable text blocks. `draft` is private to admins; `published` is what the website shows.
-- The shape of each section's JSON is checked by a Zod schema in src/lib/content/sections.ts.
create table public.page_sections (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  page text not null check (page in ('home', 'services', 'about', 'contact')),
  section_key text not null check (section_key ~ '^[a-z_]{2,40}$'),
  draft jsonb not null,
  published jsonb,
  published_at timestamptz,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, page, section_key)
);
alter table public.page_sections enable row level security;
create trigger page_sections_updated_at before update on public.page_sections
  for each row execute function public.set_updated_at();

-- The public view of page sections: no draft column. Runs with the caller's permissions.
create view public.published_page_sections
with (security_invoker = true) as
  select organisation_id, page, section_key, published, published_at
  from public.page_sections
  where published is not null;

-- Blog and guide articles.
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title text not null check (length(title) between 1 and 150),
  excerpt text check (length(excerpt) <= 300),
  body_markdown text not null default '' check (length(body_markdown) <= 50000),
  cover_image_path text check (cover_image_path ~ '^posts/[a-zA-Z0-9-]+\.(webp|jpg|png)$'),
  cover_image_alt text check (length(cover_image_alt) <= 200),
  region text check (region in ('Taupō', 'Auckland')),
  status public.content_status not null default 'draft',
  published_at timestamptz,
  seo_title text check (length(seo_title) <= 70),
  seo_description text check (length(seo_description) <= 160),
  author_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or published_at is not null),
  check (cover_image_path is null or cover_image_alt is not null)
);
alter table public.posts enable row level security;
create index posts_published_idx on public.posts (status, published_at desc);
create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

-- RLS
create policy "admins manage site settings" on public.site_settings
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "everyone reads site settings" on public.site_settings
  for select to anon, authenticated using (true);

create policy "admins manage page sections" on public.page_sections
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
-- The public reads published sections only, and (see grants below) never the draft column.
create policy "public reads published sections" on public.page_sections
  for select to anon using (published is not null);

create policy "admins manage posts" on public.posts
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "everyone reads published posts" on public.posts
  for select to anon, authenticated
  using (status = 'published' and published_at <= now());

-- Grants for the public website (anon has no table privileges by default).
grant select on public.site_settings to anon;
grant select (organisation_id, page, section_key, published, published_at) on public.page_sections to anon;
grant select on public.published_page_sections to anon, authenticated;
grant select on public.posts to anon;

-- Signed-in non-admins (owners) must not see draft text either: they read the website
-- through the public client. Only admins (via the policy above) reach page_sections.

-- Storage: public images for the website (guide covers). Anyone can view by URL;
-- only admins can upload, replace or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "admins read site media" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()));
create policy "admins upload site media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and (select private.is_admin()));
create policy "admins update site media" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()))
  with check (bucket_id = 'site-media' and (select private.is_admin()));
create policy "admins delete site media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()));
