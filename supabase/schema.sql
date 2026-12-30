-- ============================================================
-- Vault by Satyourday — Supabase PostgreSQL Schema
-- Run this in Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Enable UUID extension
create extension if not exists "pgcrypto";

-- 2. Boards table
create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text default '',
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. References table
create table if not exists public.references (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('photo', 'video', 'motion', 'graphic-design')),
  media_type text not null check (media_type in ('image', 'video', 'gif')),
  source_type text not null check (source_type in ('link', 'upload', 'seed')) default 'link',
  media_url text not null,
  thumbnail_url text,
  source_url text,
  source_domain text,
  board_id uuid references public.boards(id) on delete set null,
  tags text[] not null default '{}',
  notes text default '',
  aspect_ratio real,
  file_name text,
  mime_type text,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 4. Indexes for fast filtering & search
create index if not exists idx_references_category on public.references(category);
create index if not exists idx_references_board_id on public.references(board_id);
create index if not exists idx_references_created_at on public.references(created_at desc);
create index if not exists idx_references_tags on public.references using gin(tags);

-- 5. Row Level Security (RLS) — Public Read-Only + Owner Write
alter table public.boards enable row level security;
alter table public.references enable row level security;

-- Boards policies: anyone can view, only owner can insert/update/delete
drop policy if exists "Users manage own boards" on public.boards;
drop policy if exists "Public read boards" on public.boards;
drop policy if exists "Owner insert boards" on public.boards;
drop policy if exists "Owner update boards" on public.boards;
drop policy if exists "Owner delete boards" on public.boards;

create policy "Public read boards"
  on public.boards for select
  using (true);

create policy "Owner insert boards"
  on public.boards for insert
  with check (auth.uid() = user_id);

create policy "Owner update boards"
  on public.boards for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owner delete boards"
  on public.boards for delete
  using (auth.uid() = user_id);

-- References policies: anyone can view, only owner can insert/update/delete
drop policy if exists "Users manage own references" on public.references;
drop policy if exists "Public read references" on public.references;
drop policy if exists "Owner insert references" on public.references;
drop policy if exists "Owner update references" on public.references;
drop policy if exists "Owner delete references" on public.references;

create policy "Public read references"
  on public.references for select
  using (true);

create policy "Owner insert references"
  on public.references for insert
  with check (auth.uid() = user_id);

create policy "Owner update references"
  on public.references for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owner delete references"
  on public.references for delete
  using (auth.uid() = user_id);

-- 6. Storage Bucket for Local Uploads (Optional: create bucket 'vault-media' in Dashboard)
-- Set bucket to Public so media URLs render fast in the masonry grid,
-- while restricting INSERT/DELETE to authenticated owner via policies below:
insert into storage.buckets (id, name, public)
values ('vault-media', 'vault-media', true)
on conflict (id) do nothing;

drop policy if exists "Authenticated users upload vault media" on storage.objects;
create policy "Authenticated users upload vault media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'vault-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Authenticated users delete own vault media" on storage.objects;
create policy "Authenticated users delete own vault media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'vault-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Public read vault media" on storage.objects;
create policy "Public read vault media"
  on storage.objects
  for select
  using (bucket_id = 'vault-media');

-- 7. Portfolio table (separate from curated references)
create table if not exists public.portfolio (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('visual-direction', 'motion-video', 'graphic-design')),
  media_type text not null check (media_type in ('image', 'video', 'gif')),
  media_url text not null,
  thumbnail_url text,
  source_url text,
  notes text default '',
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_portfolio_category on public.portfolio(category);
create index if not exists idx_portfolio_created_at on public.portfolio(created_at desc);

alter table public.portfolio enable row level security;

drop policy if exists "Public read portfolio" on public.portfolio;
drop policy if exists "Owner insert portfolio" on public.portfolio;
drop policy if exists "Owner update portfolio" on public.portfolio;
drop policy if exists "Owner delete portfolio" on public.portfolio;

create policy "Public read portfolio"
  on public.portfolio for select
  using (true);

create policy "Owner insert portfolio"
  on public.portfolio for insert
  with check (auth.uid() = user_id);

create policy "Owner update portfolio"
  on public.portfolio for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owner delete portfolio"
  on public.portfolio for delete
  using (auth.uid() = user_id);
