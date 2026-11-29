-- Skema Database Aplikasi Absensi Sekolah (Supabase / PostgreSQL)
-- Jalankan skrip ini di SQL Editor proyek Supabase kamu.

create extension if not exists "pgcrypto";

-- 1. Profil & Peran Pengguna (terhubung ke auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null,
  role text not null default 'petugas' check (role in ('admin', 'guru', 'petugas')),
  created_at timestamptz not null default now()
);

-- 2. Data Siswa & Kartu
create table if not exists public.siswa (
  id bigint generated always as identity primary key,
  nis text unique not null,
  kode_kartu text unique,
  nama_lengkap text not null,
  kelas text not null,
  jurusan text,
  foto_url text,
  status_kartu text not null default 'aktif' check (status_kartu in ('aktif', 'hilang', 'rusak', 'nonaktif')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Jadwal Pelajaran / Kehadiran
create table if not exists public.jadwal (
  id bigint generated always as identity primary key,
  hari text not null,
  kelas text not null,
  jurusan text,
  mata_pelajaran text not null,
  jam_mulai time not null,
  jam_selesai time not null,
  created_at timestamptz not null default now()
);

-- 4. Catatan Absensi Harian
create table if not exists public.absensi (
  id bigint generated always as identity primary key,
  siswa_id bigint not null references public.siswa(id) on delete cascade,
  jadwal_id bigint references public.jadwal(id) on delete set null,
  tanggal date not null default current_date,
  waktu_catat timestamptz not null default now(),
  status text not null check (status in ('Hadir', 'Izin', 'Sakit', 'Alpa', 'Terlambat')),
  keterangan text,
  dicatat_oleh uuid references auth.users(id),
  unique (siswa_id, tanggal)
);

-- Index untuk mempercepat pencarian
create index if not exists idx_siswa_kelas_jurusan on public.siswa(kelas, jurusan);
create index if not exists idx_absensi_tanggal on public.absensi(tanggal);
create index if not exists idx_absensi_siswa_tanggal on public.absensi(siswa_id, tanggal);

-- Trigger otomatis memperbarui updated_at pada tabel siswa
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_siswa_updated_at on public.siswa;
create trigger trg_siswa_updated_at
before update on public.siswa
for each row execute function public.set_updated_at();

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.siswa enable row level security;
alter table public.jadwal enable row level security;
alter table public.absensi enable row level security;

-- Helper fungsi cek role pengguna login
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'guru', 'petugas')
  );
$$;

-- Policy profiles
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
on public.profiles for select
to authenticated
using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Policy siswa
drop policy if exists "siswa_select_staff" on public.siswa;
create policy "siswa_select_staff"
on public.siswa for select
to authenticated
using (public.is_staff());

drop policy if exists "siswa_insert_staff" on public.siswa;
create policy "siswa_insert_staff"
on public.siswa for insert
to authenticated
with check (public.is_staff());

drop policy if exists "siswa_update_staff" on public.siswa;
create policy "siswa_update_staff"
on public.siswa for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "siswa_delete_staff" on public.siswa;
create policy "siswa_delete_staff"
on public.siswa for delete
to authenticated
using (public.is_staff());

-- Policy jadwal
drop policy if exists "jadwal_select_staff" on public.jadwal;
create policy "jadwal_select_staff"
on public.jadwal for select
to authenticated
using (public.is_staff());

drop policy if exists "jadwal_mutate_staff" on public.jadwal;
create policy "jadwal_mutate_staff"
on public.jadwal for all
to authenticated
using (public.is_staff())
with check (public.is_staff());

-- Policy absensi
drop policy if exists "absensi_select_staff" on public.absensi;
create policy "absensi_select_staff"
on public.absensi for select
to authenticated
using (public.is_staff());

drop policy if exists "absensi_insert_staff" on public.absensi;
create policy "absensi_insert_staff"
on public.absensi for insert
to authenticated
with check (public.is_staff());

drop policy if exists "absensi_update_staff" on public.absensi;
create policy "absensi_update_staff"
on public.absensi for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "absensi_delete_staff" on public.absensi;
create policy "absensi_delete_staff"
on public.absensi for delete
to authenticated
using (public.is_staff());
