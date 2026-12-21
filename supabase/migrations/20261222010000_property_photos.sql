-- Property photos: rows in property_photos, files in the public `property-photos` bucket.
--
-- Files are stored as properties/<property id>/<random uuid>.webp. The bucket is public
-- (the website shows the photos by URL), but the file names are random, so a photo of a
-- property that isn't on the website can't be found by guessing. Only admins upload.

create table public.property_photos (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  property_id uuid not null references public.properties (id) on delete cascade,
  storage_path text not null unique
    check (storage_path ~ '^properties/[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|png)$'),
  alt_text text not null check (length(trim(alt_text)) between 1 and 200),
  sort_order int not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.property_photos enable row level security;
create index property_photos_property_idx on public.property_photos (property_id, sort_order);
-- At most one cover photo per property.
create unique index property_photos_one_cover_idx on public.property_photos (property_id) where is_cover;
create trigger property_photos_updated_at before update on public.property_photos
  for each row execute function public.set_updated_at();

create policy "admins manage property photos" on public.property_photos
  for all to authenticated
  using ((select private.is_admin_of(organisation_id)))
  with check ((select private.is_admin_of(organisation_id)));
create policy "owners read photos of their properties" on public.property_photos
  for select to authenticated using ((select private.owns_property(property_id)));
create policy "public reads photos of listed properties" on public.property_photos
  for select to anon
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_photos.property_id and p.show_on_website and p.archived_at is null
    )
  );

grant select on public.property_photos to anon;

-- Storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-photos', 'property-photos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "admins read property photo files" on storage.objects
  for select to authenticated
  using (bucket_id = 'property-photos' and (select private.is_admin()));
create policy "admins upload property photo files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'property-photos' and (select private.is_admin()));
create policy "admins update property photo files" on storage.objects
  for update to authenticated
  using (bucket_id = 'property-photos' and (select private.is_admin()))
  with check (bucket_id = 'property-photos' and (select private.is_admin()));
create policy "admins delete property photo files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'property-photos' and (select private.is_admin()));
