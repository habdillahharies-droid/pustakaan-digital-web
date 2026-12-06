-- JALANKAN SETELAH supabase-schema.sql (migrasi: identitas pengguna, operator, log aktivitas, chat)
-- Prasyarat: Authentication > Providers > aktifkan "Anonymous sign-ins".

alter table public.catalogs add column if not exists owner_id uuid default auth.uid();
alter table public.books    add column if not exists owner_id uuid default auth.uid();

create table if not exists public.profiles (
  id uuid primary key, name text not null default 'Pengguna',
  created_at timestamptz not null default now(), last_seen timestamptz not null default now());
create table if not exists public.operators (user_id uuid primary key);
create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid, actor_name text not null default 'Pengguna',
  action text not null, target text not null default '', detail text not null default '',
  created_at timestamptz not null default now());
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,  -- pemilik percakapan
  from_operator boolean not null default false,
  body text not null check (char_length(body) between 1 and 1000),
  read boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists messages_user_idx on public.messages(user_id, created_at);

create or replace function public.is_operator() returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from public.operators where user_id = auth.uid()) $$;

-- Log otomatis (tidak bisa dipalsukan klien)
create or replace function public.trg_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare who text; cn text;
begin
  if TG_TABLE_NAME = 'catalogs' then
    select name into who from profiles where id = NEW.owner_id;
    insert into activity_log(actor_id,actor_name,action,target) values (NEW.owner_id, coalesce(who,'Pengguna'),'buat_katalog',NEW.name);
  elsif TG_OP = 'INSERT' then
    select name into who from profiles where id = NEW.owner_id; select name into cn from catalogs where id = NEW.catalog_id;
    insert into activity_log(actor_id,actor_name,action,target,detail) values (NEW.owner_id, coalesce(who,'Pengguna'),'unggah_buku',NEW.title,coalesce(cn,''));
  else
    select name into who from profiles where id = OLD.owner_id; select name into cn from catalogs where id = OLD.catalog_id;
    insert into activity_log(actor_id,actor_name,action,target,detail) values (OLD.owner_id, coalesce(who,'Pengguna'),'hapus_buku',OLD.title,coalesce(cn,''));
  end if; return null; end $$;
drop trigger if exists log_cat on public.catalogs; drop trigger if exists log_book_i on public.books; drop trigger if exists log_book_d on public.books;
create trigger log_cat    after insert on public.catalogs for each row execute function public.trg_log();
create trigger log_book_i after insert on public.books    for each row execute function public.trg_log();
create trigger log_book_d after delete on public.books    for each row execute function public.trg_log();

-- RLS: ganti policy terbuka lama
alter table public.profiles enable row level security;  alter table public.operators enable row level security;
alter table public.activity_log enable row level security;  alter table public.messages enable row level security;
drop policy if exists "catalogs_insert" on public.catalogs; drop policy if exists "books_insert" on public.books; drop policy if exists "books_delete" on public.books;
drop policy if exists "storage_insert" on storage.objects;  drop policy if exists "storage_delete" on storage.objects;

create policy "catalogs_insert" on public.catalogs for insert to authenticated with check (owner_id = auth.uid());
-- KATALOG: tidak ada policy DELETE untuk operator. Hanya pembuat yang boleh hapus katalog miliknya (dan hanya jika kosong, via FK).
create policy "catalogs_delete_owner" on public.catalogs for delete to authenticated using (owner_id = auth.uid());
create policy "books_insert" on public.books for insert to authenticated with check (owner_id = auth.uid());
create policy "books_delete_owner" on public.books for delete to authenticated using (owner_id = auth.uid());
create policy "storage_insert" on storage.objects for insert to authenticated with check (bucket_id in ('books','covers'));
create policy "storage_delete_owner" on storage.objects for delete to authenticated using (bucket_id in ('books','covers') and owner_id = auth.uid()::text);

create policy "profiles_select" on public.profiles for select using (id = auth.uid() or public.is_operator());
create policy "profiles_insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "operators_self" on public.operators for select to authenticated using (user_id = auth.uid());
create policy "activity_select_op" on public.activity_log for select using (public.is_operator());
create policy "activity_insert_user" on public.activity_log for insert to authenticated
  with check (actor_id = auth.uid() and action in ('baca_buku','unduh_buku'));
create policy "msg_select" on public.messages for select to authenticated using (user_id = auth.uid() or public.is_operator());
create policy "msg_insert" on public.messages for insert to authenticated
  with check ((user_id = auth.uid() and not from_operator) or (public.is_operator() and from_operator));
create policy "msg_update" on public.messages for update to authenticated using (user_id = auth.uid() or public.is_operator());

-- Realtime
do $$ declare t text; begin
  foreach t in array array['activity_log','messages','catalogs','books','profiles'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; end;
  end loop; end $$;

-- Jadikan operator: buat user di Authentication > Users (email+password), lalu:
-- insert into public.operators(user_id) values ('UUID_USER_OPERATOR');
