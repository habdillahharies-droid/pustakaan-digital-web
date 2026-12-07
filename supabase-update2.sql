-- JALANKAN SEKALI di SQL Editor: izinkan semua jenis file (foto, dokumen, dll), bukan hanya PDF
alter table public.books add column if not exists mime_type text not null default 'application/pdf';
alter table public.books add column if not exists kind text not null default 'pdf';  -- pdf | image | file
update storage.buckets set allowed_mime_types = null, file_size_limit = 52428800 where id = 'books';
