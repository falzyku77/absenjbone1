import { signInWithEmail, signOut, getCurrentSession, getMyProfile } from './auth.js';
import {
  fetchSiswa,
  upsertSiswa,
  uploadFotoSiswa,
  fetchAbsensiByTanggal,
  catatAbsensi,
  exportAbsensiCsv
} from './absensi.js';

const loginCard = document.getElementById('loginCard');
const appSection = document.getElementById('appSection');
const loginForm = document.getElementById('loginForm');
const loginStatus = document.getElementById('loginStatus');
const btnLogout = document.getElementById('btnLogout');
const siswaForm = document.getElementById('siswaForm');
const tanggalInput = document.getElementById('tanggalInput');
const filterKelas = document.getElementById('filterKelas');
const searchInput = document.getElementById('searchInput');
const btnRefresh = document.getElementById('btnRefresh');
const btnExportCsv = document.getElementById('btnExportCsv');
const appStatus = document.getElementById('appStatus');
const siswaTableBody = document.getElementById('siswaTableBody');

tanggalInput.valueAsDate = new Date();

function setStatus(el, msg, isError = false) {
  el.textContent = msg;
  el.style.color = isError ? '#dc2626' : '#2563eb';
}

async function renderTable() {
  try {
    setStatus(appStatus, 'Memuat data siswa dan absensi...');
    const tanggal = tanggalInput.value || new Date().toISOString().slice(0, 10);
    const [siswaList, absensiList] = await Promise.all([
      fetchSiswa({
        kelas: filterKelas.value.trim(),
        search: searchInput.value.trim()
      }),
      fetchAbsensiByTanggal(tanggal)
    ]);

    const absensiMap = new Map(absensiList.map((item) => [item.siswa?.id, item]));
    siswaTableBody.innerHTML = '';

    if (!siswaList.length) {
      siswaTableBody.innerHTML = '<tr><td colspan="6">Belum ada data siswa di tabel Supabase.</td></tr>';
      setStatus(appStatus, 'Data kosong.');
      return;
    }

    for (const s of siswaList) {
      const rec = absensiMap.get(s.id);
      const avatarHtml = s.foto_url
        ? `<img src="${s.foto_url}" alt="${s.nama_lengkap}" class="avatar" />`
        : `<div class="avatar-placeholder">N/A</div>`;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${avatarHtml}</td>
        <td><strong>${s.nis}</strong><br><small>${s.kode_kartu || '-'}</small></td>
        <td>${s.nama_lengkap}</td>
        <td>${s.kelas} ${s.jurusan || ''}</td>
        <td><strong>${rec ? rec.status : 'Belum Dicatat'}</strong></td>
        <td>
          ${['Hadir', 'Izin', 'Sakit', 'Alpa'].map((st) =>
            `<button class="btn btn-secondary btn-sm" data-siswa="${s.id}" data-status="${st}">${st}</button>`
          ).join(' ')}
        </td>
      `;
      siswaTableBody.appendChild(tr);
    }

    siswaTableBody.querySelectorAll('button[data-siswa]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const siswaId = Number(btn.dataset.siswa);
        const status = btn.dataset.status;
        await catatAbsensi({ siswaId, tanggal, status });
        await renderTable();
      });
    });

    setStatus(appStatus, `Menampilkan ${siswaList.length} siswa untuk tanggal ${tanggal}.`);
  } catch (err) {
    setStatus(appStatus, err.message || 'Gagal memuat data.', true);
  }
}

async function syncAuthUI() {
  const session = await getCurrentSession();
  if (session?.user) {
    loginCard.classList.add('hidden');
    appSection.classList.remove('hidden');
    btnLogout.classList.remove('hidden');
    try {
      const profile = await getMyProfile();
      setStatus(appStatus, `Masuk sebagai ${profile?.full_name || session.user.email} (${profile?.role || 'staff'})`);
    } catch {
      setStatus(appStatus, `Masuk sebagai ${session.user.email}`);
    }
    await renderTable();
  } else {
    loginCard.classList.remove('hidden');
    appSection.classList.add('hidden');
    btnLogout.classList.add('hidden');
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    setStatus(loginStatus, 'Sedang masuk...');
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    await signInWithEmail(email, password);
    setStatus(loginStatus, '');
    await syncAuthUI();
  } catch (err) {
    setStatus(loginStatus, err.message || 'Login gagal.', true);
  }
});

if (siswaForm) {
  siswaForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const nis = document.getElementById('siswaNis').value.trim();
      const kode_kartu = document.getElementById('siswaKodeKartu').value.trim() || null;
      const nama_lengkap = document.getElementById('siswaNama').value.trim();
      const kelas = document.getElementById('siswaKelas').value.trim();
      const jurusan = document.getElementById('siswaJurusan').value.trim() || null;
      const fileFoto = document.getElementById('fotoInput')?.files?.[0];

      setStatus(appStatus, 'Menyimpan data siswa...');
      await upsertSiswa({ nis, kode_kartu, nama_lengkap, kelas, jurusan });

      if (fileFoto) {
        setStatus(appStatus, 'Mengunggah foto siswa ke Supabase Storage...');
        await uploadFotoSiswa(nis, fileFoto);
      }

      siswaForm.reset();
      setStatus(appStatus, `Data siswa ${nama_lengkap} (${nis}) berhasil disimpan.`);
      await renderTable();
    } catch (err) {
      setStatus(appStatus, err.message || 'Gagal menyimpan data siswa.', true);
    }
  });
}

btnLogout.addEventListener('click', async () => {
  await signOut();
  await syncAuthUI();
});

btnRefresh.addEventListener('click', renderTable);
tanggalInput.addEventListener('change', renderTable);
filterKelas.addEventListener('change', renderTable);
searchInput.addEventListener('input', () => {
  clearTimeout(window.__searchTimer);
  window.__searchTimer = setTimeout(renderTable, 250);
});

btnExportCsv.addEventListener('click', async () => {
  const tanggal = tanggalInput.value || new Date().toISOString().slice(0, 10);
  const csv = await exportAbsensiCsv(tanggal);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `absensi-${tanggal}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

syncAuthUI();