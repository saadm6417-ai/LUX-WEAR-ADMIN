-- LUX WEAR website analytics
-- Run once in Supabase Dashboard > SQL Editor.
-- Anonymous visitors can INSERT page views only. Only authenticated LUX WEAR admins can SELECT.
create table if not exists public.website_page_views (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  session_id uuid not null,
  page_path text not null check (char_length(page_path) between 1 and 512 and left(page_path, 1) = '/'),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 255),
  created_at timestamptz not null default now()
);

create index if not exists website_page_views_created_at_idx
  on public.website_page_views (created_at desc);
create index if not exists website_page_views_visitor_created_idx
  on public.website_page_views (visitor_id, created_at desc);
create index if not exists website_page_views_session_created_idx
  on public.website_page_views (session_id, created_at desc);

alter table public.website_page_views enable row level security;

drop policy if exists "Public can record website page views" on public.website_page_views;
create policy "Public can record website page views"
  on public.website_page_views
  for insert
  to anon, authenticated
  with check (
    visitor_id is not null
    and session_id is not null
    and char_length(page_path) between 1 and 512
    and left(page_path, 1) = '/'
    and position('?' in page_path) = 0
    and position('#' in page_path) = 0
    and (referrer_host is null or char_length(referrer_host) <= 255)
    and created_at >= now() - interval '5 minutes'
    and created_at <= now() + interval '1 minute'
  );

drop policy if exists "LUX WEAR admins can read website page views" on public.website_page_views;
create policy "LUX WEAR admins can read website page views"
  on public.website_page_views
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users as admins
      where admins.user_id = (select auth.uid())
    )
  );

revoke all on public.website_page_views from anon, authenticated;
grant insert (visitor_id, session_id, page_path, referrer_host)
  on public.website_page_views to anon, authenticated;
grant select on public.website_page_views to authenticated;
