-- The privacy policy and terms of use are edited in the CMS like the other pages.
alter table public.page_sections drop constraint page_sections_page_check;
alter table public.page_sections add constraint page_sections_page_check
  check (page in ('home', 'services', 'about', 'contact', 'privacy', 'terms'));
