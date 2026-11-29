/* =====================================================================
   KERANGKA PANEL KEDISIPLINAN (dipakai dashboard Admin/Kedisiplinan, Kesiswaan, Wali Kelas, Guru/Piket)
   Setiap fitur = 1 file HTML (shared/partials/panel/<id>.html) + 1 file JS (shared/js/panel/<id>.js).
   Halaman dashboard hanya memilih fitur mana yang dipakai: startPanel({ brand, features:[...] }).
   ===================================================================== */
let goNav = null, KES = false, PK = false, ADM = false, BEBAS = false, R = null, PRESET = {}, KELAS = [], TINGKAT = [5, 10, 15, 25, 50, 75, 100];
const LOAD = {}, FEATURES = {};

/* daftar fitur: dipanggil di akhir tiap file fitur */
function feature(id, meta, loader, init) { FEATURES[id] = { meta, init }; if (loader) LOAD[id] = loader; }

/* ---------- helper bersama ---------- */
const table = (head, rows) => `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${Array.isArray(rows) ? rows.join('') : rows}</table>`;
const fillKelas = (sel, first) => { sel.innerHTML = `<option value="">${first}</option>` + KELAS.map(k => `<option>${esc(k)}</option>`).join(''); };
const judulOpts = (j, sel) => (PRESET[j] || []).map(x => `<option${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('') + `<option value="__lain"${sel && !(PRESET[j] || []).includes(sel) ? ' selected' : ''}>Lainnya…</option>`;
/* ---------- pilihan poin: daftar tingkat (5,10,15,25,50,75,100) + angka bebas (Kesiswaan/Admin) ---------- */
const labelPoin = p => (p < 15 ? 'ringan' : p < 25 ? 'sedang' : p < 75 ? 'berat' : 'sangat berat');
const poinField = (cls, def) => `<span class="poinfld"><select class="${cls}" data-poin="1">${TINGKAT.map(p => `<option value="${p}"${p === def ? ' selected' : ''}>${p} poin · ${labelPoin(p)}</option>`).join('')}${def && !TINGKAT.includes(def) ? `<option value="${def}" selected>${def} poin</option>` : ''}${BEBAS ? '<option value="__lain">Angka lain…</option>' : ''}</select><input type="number" class="poin-n" min="1" max="1000" placeholder="Ketik poin (1-1000)" style="display:none;margin-top:6px"></span>`;
const poinVal = el => { const s = typeof el === 'string' ? $(el) : el; if (!s) return NaN; return s.value === '__lain' ? Number($('.poin-n', s.parentElement).value) : Number(s.value); };
const setPoin = (sel, v) => { // isi saran poin; bila angkanya tidak ada di daftar, pilih tingkat terdekat
  const s = typeof sel === 'string' ? $(sel) : sel; if (!s) return; const ops = [...s.options].filter(o => o.value !== '__lain' && !isNaN(Number(o.value)));
  if (!ops.length) return; const best = ops.reduce((a, b) => (Math.abs(Number(b.value) - v) < Math.abs(Number(a.value) - v) ? b : a)); s.value = best.value; };
const judulGroups = sel => `<optgroup label="Ringan">${(PRESET.RINGAN || []).map(x => `<option data-poin="5"${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('')}</optgroup><optgroup label="Berat">${(PRESET.BERAT || []).map(x => `<option data-poin="25"${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('')}</optgroup><option value="__lain"${sel && ![...(PRESET.RINGAN || []), ...(PRESET.BERAT || [])].includes(sel) ? ' selected' : ''}>Lainnya…</option>`;
document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('select[data-poin]'); if (s) { const n = $('.poin-n', s.parentElement); if (n) n.style.display = s.value === '__lain' ? '' : 'none'; } });
const editBtn = p => `<button class="btn alt sm" data-pedit="${esc(p.id)}" data-pp="${p.poin}" data-pj="${esc(p.judul)}">Ubah poin</button>`;
/* dialog ubah poin (Kesiswaan / Admin) */
function dialogUbahPoin(id, poin, judul) {
  let d = $('#pe'); if (!d) { d = document.createElement('dialog'); d.id = 'pe'; d.style.width = 'min(94vw,420px)'; document.body.appendChild(d); }
  d.innerHTML = `<h2 style="margin-top:0">Ubah Poin Pelanggaran</h2><p class="hint" style="margin-top:0"><b>${esc(judul)}</b> · saat ini +${poin} poin</p><label class="f">Poin baru${poinField('pe-poin', poin)}</label><div class="row" style="margin-top:14px"><button class="btn" id="peOk" type="button">Simpan</button><button class="btn alt" id="peX" type="button">Batal</button></div><div id="peMsg" class="msg"></div>`;
  d.showModal(); $('#peX').onclick = () => d.close();
  $('#peOk').onclick = async () => {
    const v = poinVal($('.pe-poin', d)); if (!(v >= 1 && v <= 1000)) { $('#peMsg').className = 'msg bad'; $('#peMsg').textContent = 'Isi poin 1-1000.'; return; }
    try { await api('/api/guru/pelanggaran/' + id, { method: 'PUT', body: { poin: v } }); toast(`Poin diubah menjadi +${v}.`, 'ok'); d.close(); if ($('#dh') && $('#dh').open) $('#dh').close(); if (typeof loadRiwayat === 'function') loadRiwayat(); if (typeof loadRekap === 'function') loadRekap(); }
    catch (er) { $('#peMsg').className = 'msg bad'; $('#peMsg').textContent = er.message; }
  };
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pedit]'); if (b) dialogUbahPoin(b.dataset.pedit, Number(b.dataset.pp), b.dataset.pj); });
const delBtn = id => `<button class="btn ghost sm" data-del="${esc(id)}">Hapus</button>`;
const pelRows = (L, del) => L.map(p => `<tr><td>${esc(fmtTgl(p.tanggal))}</td>${del === 'all' ? `<td><b>${esc(p.nama)}</b><div class="hint" style="margin:0">${esc(p.kelas)}</div></td>` : ''}<td>${esc(p.judul)}${p.catatan ? `<div class="hint" style="margin:0">${esc(p.catatan)}</div>` : ''}</td><td>${badge(p.jenis)}</td><td><b>+${p.poin}</b>${p.diubah ? `<div class="hint" style="margin:0">diubah dari ${p.diubah.dari}</div>` : ''}</td><td><small>${esc(p.oleh)}</small></td><td style="white-space:nowrap">${KES ? editBtn(p) + ' ' : ''}${delBtn(p.id)}</td></tr>`).join('');

/* hapus catatan pelanggaran (tombol Hapus di Rekap & Riwayat) */
document.addEventListener('click', async e => {
  const id = e.target.dataset && e.target.dataset.del; if (!id || !confirm('Hapus catatan pelanggaran ini? Poin siswa akan berkurang.')) return;
  try { await api('/api/guru/pelanggaran/' + id, { method: 'DELETE' }); toast('Dihapus.', 'ok'); if ($('#dh').open) $('#dh').close(); if (typeof loadRiwayat === 'function') loadRiwayat(); if (typeof loadRekap === 'function') loadRekap(); } catch (er) { toast(er.message, 'bad'); }
});

async function refreshCount() {
  R = { ...R, ...(await api('/api/guru/ringkas')) }; setBadge('izin', R.izinMenunggu); setBadge('laporan', R.laporanMenunggu); setBadge('sp', R.spBaru);
}

/* ---------- pemuat fitur ---------- */
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Gagal memuat ' + src)); document.body.appendChild(s); });
async function loadPartials(ids) {
  const parts = await Promise.all(ids.map(id => fetch('/shared/partials/panel/' + id + '.html').then(r => { if (!r.ok) throw new Error('Gagal memuat tampilan ' + id); return r.text(); })));
  $('#content').innerHTML = parts.join('\n');
}

/* ---------- mulai ---------- */
async function startPanel(opt) {
  await loadPartials(opt.features);
  for (const id of opt.features) await loadScript('/shared/js/panel/' + id + '.js');
  R = await api('/api/guru/ringkas'); PRESET = R.preset; KELAS = await api('/api/guru/kelas'); TINGKAT = R.tingkat || TINGKAT; BEBAS = !!R.bebas;
  KES = ['kesiswaan', 'admin'].includes(R.role); PK = ['piket', 'guru'].includes(R.role); ADM = R.role === 'admin';
  buildMenu(opt.features.map(id => ({ id, ...FEATURES[id].meta }))); $('#burger').innerHTML = ico('menu'); $('#out').innerHTML = ico('out') + ' Keluar';
  $('#brandT').textContent = typeof opt.brand === 'function' ? opt.brand(R) : opt.brand;
  $('#who').innerHTML = `<div class="avatar">${esc(initials(R.nama))}</div><div><b>${esc(R.nama)}</b><small>${esc(R.peran)}${R.kelas.length ? ' · ' + esc(R.kelas.join(', ')) : ''}</small></div>`;
  for (const id of opt.features) if (FEATURES[id].init) FEATURES[id].init();
  goNav = nav(id => { const f = LOAD[id]; if (f) Promise.resolve(f()).catch(e => toast(e.message, 'bad')); });
  if (!PK) setInterval(() => refreshCount().catch(() => { }), 30000);
}
