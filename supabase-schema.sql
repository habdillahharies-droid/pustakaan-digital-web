-- Jalankan di Supabase: SQL Editor > New query > Run
create extension if not exists pgcrypto;

create table if not exists public.catalogs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  catalog_id uuid not null references public.catalogs(id) on delete restrict,
  title text not null check (char_length(title) between 1 and 200),
  author text not null default '',
  file_path text not null,      -- path PDF di bucket "books"
  cover_path text not null,     -- path sampul di bucket "covers"
  file_name text not null,      -- nama file asli (untuk unduh ulang)
  file_size bigint,
  pages int,
  created_at timestamptz not null default now()
);
create index if not exists books_catalog_idx on public.books(catalog_id);

alter table public.catalogs enable row level security;
alter table public.books enable row level security;
-- PERINGATAN: tanpa login, siapa pun yang memegang anon key bisa menambah/menghapus.
-- Untuk produksi, ganti "true" dengan (auth.role() = 'authenticated') dan aktifkan Supabase Auth.
create policy "catalogs_select" on public.catalogs for select using (true);
create policy "catalogs_insert" on public.catalogs for insert with check (true);
create policy "books_select" on public.books for select using (true);
create policy "books_insert" on public.books for insert with check (true);
create policy "books_delete" on public.books for delete using (true);

-- Bucket penyimpanan (publik untuk baca/unduh, batas 50 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('books','books',true,52428800,array['application/pdf']),
 ('covers','covers',true,5242880,array['image/jpeg'])
on conflict (id) do nothing;

create policy "storage_select" on storage.objects for select using (bucket_id in ('books','covers'));
create policy "storage_insert" on storage.objects for insert with check (bucket_id in ('books','covers'));
create policy "storage_delete" on storage.objects for delete using (bucket_id in ('books','covers'));
