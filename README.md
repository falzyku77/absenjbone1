# Absensi Sekolah (Supabase - Tanpa Node.js)

Paket ini menggantikan alur server Node.js lokal dengan koneksi langsung ke **Supabase** (Auth + PostgreSQL + RLS).

## Langkah Pakai
1. Buka **Supabase Dashboard** -> **SQL Editor**, lalu jalankan isi `schema.sql`.
2. Buat akun petugas/guru/admin di **Authentication -> Users**, lalu tambahkan baris peran (`admin`, `guru`, atau `petugas`) ke tabel `public.profiles` dengan `id` yang sama dengan `auth.users.id`.
3. Buka `supabase-config.js` dan isi `SUPABASE_URL` serta `SUPABASE_ANON_KEY`.
4. Jalankan folder ini lewat *static server* (misalnya VS Code Live Server, Nginx, Apache, atau *host* statis) lalu buka `index.html`.
