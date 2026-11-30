import { supabase } from './supabase-config.js';

export async function fetchSiswa({ kelas = '', jurusan = '', search = '' } = {}) {
  let query = supabase
    .from('siswa')
    .select('*')
    .order('nama_lengkap', { ascending: true });

  if (kelas) query = query.eq('kelas', kelas);
  if (jurusan) query = query.eq('jurusan', jurusan);
  if (search) {
    const cleanSearch = search.replace(/[%_,]/g, ' ').trim();
    if (cleanSearch) {
      query = query.or(
        `nama_lengkap.ilike.%${cleanSearch}%,nis.ilike.%${cleanSearch}%,kode_kartu.ilike.%${cleanSearch}%`
      );
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function upsertSiswa(payload) {
  const { data, error } = await supabase
    .from('siswa')
    .upsert(payload, { onConflict: 'nis' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function fetchJadwal(hari = '') {
  let query = supabase
    .from('jadwal')
    .select('*')
    .order('jam_mulai', { ascending: true });

  if (hari) query = query.eq('hari', hari);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function fetchAbsensiByTanggal(tanggal) {
  const { data, error } = await supabase
    .from('absensi')
    .select(`
      id,
      tanggal,
      waktu_catat,
      status,
      keterangan,
      siswa:siswa_id (
        id,
        nis,
        kode_kartu,
        nama_lengkap,
        kelas,
        jurusan
      )
    `)
    .eq('tanggal', tanggal)
    .order('waktu_catat', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function catatAbsensi({ siswaId, tanggal, status, keterangan = '', jadwalId = null }) {
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('absensi')
    .upsert(
      {
        siswa_id: siswaId,
        jadwal_id: jadwalId,
        tanggal,
        status,
        keterangan,
        dicatat_oleh: user ? user.id : null,
        waktu_catat: new Date().toISOString()
      },
      { onConflict: 'siswa_id,tanggal' }
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function exportAbsensiCsv(tanggal) {
  const rows = await fetchAbsensiByTanggal(tanggal);
  const headers = ['Tanggal', 'NIS', 'Kode Kartu', 'Nama Lengkap', 'Kelas', 'Jurusan', 'Status', 'Keterangan', 'Waktu Catat'];
  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => [
      r.tanggal,
      r.siswa?.nis,
      r.siswa?.kode_kartu,
      r.siswa?.nama_lengkap,
      r.siswa?.kelas,
      r.siswa?.jurusan,
      r.status,
      r.keterangan,
      r.waktu_catat
    ].map(escapeCsv).join(','))
  ];

  return lines.join('\n');
}