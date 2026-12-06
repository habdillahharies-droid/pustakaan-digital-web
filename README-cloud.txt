SETUP SUPABASE (fitur Cloud)
1. supabase.com > New project.
2. SQL Editor > tempel isi supabase-schema.sql > Run (membuat tabel, bucket "books" & "covers", dan policy).
3. Project Settings > API: salin Project URL & anon public key ke config.js.
4. Deploy ke Vercel seperti biasa (situs statis). Buka /cloud.html.
KEAMANAN: policy bawaan membuka tulis untuk semua pemegang anon key (tanpa login). Aktifkan Supabase Auth
dan ubah policy insert/delete menjadi (auth.role()='authenticated') sebelum dipakai publik.
