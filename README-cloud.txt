SETUP SUPABASE (fitur Cloud)
1. supabase.com > New project.
2. SQL Editor > tempel isi supabase-schema.sql > Run (membuat tabel, bucket "books" & "covers", dan policy).
3. Project Settings > API: salin Project URL & anon public key ke config.js.
4. Deploy ke Vercel seperti biasa (situs statis). Buka /cloud.html.
KEAMANAN: policy bawaan membuka tulis untuk semua pemegang anon key (tanpa login). Aktifkan Supabase Auth
dan ubah policy insert/delete menjadi (auth.role()='authenticated') sebelum dipakai publik.

OPERATOR (operator.html)
1. Supabase > Authentication > Providers: aktifkan "Anonymous sign-ins" (identitas pengguna biasa).
2. Jalankan supabase-operator.sql SETELAH supabase-schema.sql.
3. Authentication > Users > Add user (email + sandi) untuk operator, salin UUID-nya, lalu jalankan:
   insert into public.operators(user_id) values ('UUID_OPERATOR');
4. Buka /operator.html dan masuk. Gunakan browser/profil berbeda dari pengguna biasa untuk pengujian.
Operator melihat: aktivitas realtime, isi tiap katalog, chat dua arah. Operator TIDAK punya hak hapus katalog/buku (tidak ada policy DELETE untuk operator).

UPDATE 2 (semua jenis file + status online)
1. Jalankan supabase-update2.sql di SQL Editor (sekali).
2. Timpa file lain dari ZIP, TAPI JANGAN menimpa config.js milik Anda (ZIP ini sengaja tidak menyertakannya).
