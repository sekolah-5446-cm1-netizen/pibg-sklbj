/* Asas + skrin ibu bapa (S-01 hingga S-05) */
const app = document.getElementById('app');
const S = { keluargaId: null, petugas: null };
const screens = {};

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rm = n => 'RM ' + Number(n).toFixed(2);
const tarikh = d => d ? new Date(d).toLocaleDateString('en-GB') : '-';
const $ = sel => app.querySelector(sel);

function go(name, arg) { screens[name](arg); window.scrollTo(0, 0); }
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600);
}
function sahkanDialog(html, onYes, yes = 'Ya, teruskan') {
  const d = document.getElementById('dlg');
  d.innerHTML = `<div class="lajur">${html}<div class="baris"><button class="btn" data-x>Batal</button><button class="btn utama" data-y>${yes}</button></div></div>`;
  d.querySelector('[data-x]').onclick = () => d.close();
  d.querySelector('[data-y]').onclick = e => jalan(e.currentTarget, async () => { if (await onYes(d) !== false) d.close(); });
  d.showModal();
}
/* Jalankan kerja butang: kunci butang, tunjuk ralat, kendali sesi tamat */
async function jalan(btn, kerja) {
  if (btn.disabled) return;
  const asal = btn.innerHTML;
  btn.disabled = true; if (LIVE) btn.textContent = 'Sila tunggu…';
  try { await kerja(); }
  catch (e) {
    toast(e.message);
    if (e.kod === 'SESI') { document.getElementById('dlg').close(); go('utama'); }
  } finally { btn.disabled = false; btn.innerHTML = asal; }
}

/* ---- peraturan data ---- */
const anak = kid => DB.murid.filter(m => m.keluarga_id === kid);
const keluarga = id => DB.keluarga.find(k => k.id === id);
const rekod = kid => DB.bayaran.filter(b => b.keluarga_id === kid && b.tahun === DB.tetapan.tahun);
const item = id => DB.item.find(i => i.id === id);
const jumlahBayaran = b => b.baris.reduce((a, x) => a + x.jumlah, b.sumbangan);
/* Semua bayaran yang berkenaan dengan satu keluarga: satu per keluarga, atau satu per anak */
function pilihan(kid) {
  return DB.item.filter(i => i.aktif).flatMap(i => {
    if (i.unit === 'KELUARGA') return [{ i, m: null }];
    return anak(kid).filter(m => !i.tahunMurid || m.kelas.trim().startsWith(i.tahunMurid)).map(m => ({ i, m }));
  });
}
function statusBaris(kid, itemId, muridId = '') {
  const ada = rekod(kid).filter(b => b.baris.some(x => x.item_id === itemId && x.murid_id === muridId));
  const a = ada.find(b => b.status !== 'DITOLAK');
  if (a) return a.status === 'DISAHKAN' ? 'SUDAH' : 'MENUNGGU';
  if (itemId === 'pibg' && keluarga(kid).dikecualikan) return 'KECUALI';
  return ada.length ? 'DITOLAK' : 'BELUM';
}
const bolehBayar = kid => pilihan(kid).filter(p => ['BELUM', 'DITOLAK'].includes(statusBaris(kid, p.i.id, p.m?.id || '')));
/* Status keluarga = status Yuran PIBG */
const status = kid => statusBaris(kid, 'pibg');

/* Senarai bertanda: dipakai pada skrin pilih bayaran (S-04) */
function senaraiPilih(kid) {
  return bolehBayar(kid).map((p, n) => `<label class="pilih">
    <input type="checkbox" data-n="${n}" ${p.i.wajib ? 'checked' : ''}>
    <span><b>${esc(p.i.nama)}</b><span class="cap">${p.m ? esc(p.m.nama) : 'Satu keluarga'}${p.i.wajib ? ' · Wajib' : ''}</span></span>
    <b>${rm(p.i.jumlah)}</b></label>`).join('');
}
function barisDipilih(kid, el) {
  const boleh = bolehBayar(kid);
  return [...el.querySelectorAll('[data-n]:checked')].map(c => boleh[c.dataset.n])
    .map(p => ({ item_id: p.i.id, murid_id: p.m?.id || '', nama: p.i.nama + (p.m ? ' - ' + p.m.nama : ''), jumlah: p.i.jumlah }));
}
const BADGE = {
  SUDAH: ['sudah', '✓ Sudah Bayar'], MENUNGGU: ['tunggu', '⏳ Menunggu Semakan'], DITOLAK: ['tolak', '✕ Ditolak'],
  BELUM: ['belum', '○ Belum Bayar'], KECUALI: ['kecuali', '★ Dikecualikan']
};
const badge = s => `<span class="badge ${BADGE[s][0]}">${BADGE[s][1]}</span>`;
const kepala = (tajuk, balik) => `<div class="baris" style="justify-content:flex-start">
  <button class="btn kecil" data-balik="${balik}">← Kembali</button><h2>${tajuk}</h2></div>`;
app.addEventListener('click', e => {
  const b = e.target.closest('[data-balik]');
  if (b) go(b.dataset.balik);
});

/* Pilihan kelas untuk pendaftaran: Tahun 1-6 x nama kelas yang ditetapkan bendahari */
const senaraiKelas = () => {
  const nama = String(DB.tetapan.nama_kelas || '').split(',').map(s => s.trim()).filter(Boolean);
  return ['Prasekolah', ...[1, 2, 3, 4, 5, 6].flatMap(t => nama.map(n => `${t} ${n}`))];
};
const medanAnak = () => `<div class="tenggelam lajur rapat anak">
  <label>Nama penuh anak<input data-nama maxlength="120" required></label>
  <label>Tahun / kelas<select data-kelas required><option value="">Pilih…</option>${senaraiKelas().map(k => `<option>${esc(k)}</option>`).join('')}</select></label>
</div>`;
const bacaAnak = el => ({ nama: el.querySelector('[data-nama]').value.trim(), kelas: el.querySelector('[data-kelas]').value });

/* ---- S-01 ---- */
screens.utama = async () => {
  S.keluargaId = null; S.petugas = null; TOKEN = '';
  if (LIVE) {
    app.innerHTML = '<div class="sempit lajur tengah"><p class="kad">Memuatkan…</p></div>';
    try { await api('infoAwam'); }
    catch (e) {
      app.innerHTML = `<div class="sempit lajur tengah"><div class="kad lajur"><p>${esc(e.message)}</p><button class="btn utama" id="lagi">Cuba lagi</button></div></div>`;
      $('#lagi').onclick = () => go('utama');
      return;
    }
  }
  const dibuka = DB.tetapan.bayaran_dibuka;
  app.innerHTML = `<div class="sempit lajur tengah">
    <div class="hero lajur tengah" style="align-self:stretch">
    <img class="logo" src="assets/logo-sklbj.png" alt="Logo SK LB Johnson">
    <h1>Bayaran PIBG<br>SK LB Johnson</h1>
    <p class="cap">Bandar Enstek, Negeri Sembilan · Sesi ${esc(DB.tetapan.tahun)}</p>
    </div>
    <div class="kad lajur" style="align-self:stretch">
      <p class="cap">Yuran PIBG, satu keluarga setahun</p>
      <div class="jumlah">${rm(item('pibg').jumlah)}</div>
      <button class="btn utama penuh" id="mula">${dibuka ? 'Pilih &amp; Bayar' : 'Semak Status Bayaran'}</button>
      <p class="cap">${dibuka ? 'Pilih bayaran, buat pindahan, muat naik resit.' : 'Bayaran belum dibuka.'}</p>
      ${DB.tetapan.daftar_dibuka ? '<button class="btn penuh" id="daftar">Kali pertama? Daftar keluarga</button>' : ''}
    </div>
    <button class="pautan" id="staf">Untuk Bendahari &amp; Guru</button>
  </div>`;
  $('#mula').onclick = () => go('semak');
  if ($('#daftar')) $('#daftar').onclick = () => go('daftar');
  $('#staf').onclick = () => go('login');
};

/* ---- S-02 ---- */
screens.semak = (guna = 'tel') => {
  const kod = guna === 'kod';
  app.innerHTML = `<div class="sempit lajur">
    ${kepala('Cari keluarga saya', 'utama')}
    <form class="kad lajur" id="f">
      ${kod ? '<label>Kod Keluarga (8 aksara)<input id="kod" maxlength="8" autocapitalize="characters" required></label>'
        : `<label>No. telefon penjaga<input id="tel" inputmode="tel" autocomplete="tel" placeholder="cth. 012-345 6789" required></label>
      <label>4 digit akhir MyKid salah seorang anak<input id="mk" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="cth. 1234" required></label>`}
      <p class="ralat" id="err" role="alert"></p>
      <button class="btn utama penuh" id="semak">Semak</button>
      <button type="button" class="pautan" id="tukar">${kod ? 'Guna no. telefon' : 'Guna Kod Keluarga'}</button>
      ${DB.tetapan.daftar_dibuka ? '<button type="button" class="btn penuh" id="keDaftar">Belum daftar? Daftar keluarga</button>' : ''}
      <p class="cap">Maklumat ini digunakan untuk urusan bayaran PIBG sahaja.</p>
    </form>
    ${LIVE || kod ? '' : `<div class="tenggelam cap">Untuk cuba: telefon <b>012-345 6789</b>, digit <b>1234</b>.
      <button class="pautan" id="contoh">Isi contoh</button></div>`}
  </div>`;
  $('#tukar').onclick = () => go('semak', kod ? 'tel' : 'kod');
  if ($('#keDaftar')) $('#keDaftar').onclick = () => go('daftar');
  if ($('#contoh')) $('#contoh').onclick = () => { $('#tel').value = '012-345 6789'; $('#mk').value = '1234'; };
  $('#f').onsubmit = e => {
    e.preventDefault();
    $('#err').textContent = '';
    jalan($('#semak'), async () => {
      try {
        const r = await api('semakKeluarga', kod ? { kod: $('#kod').value.trim() } : { telefon: $('#tel').value, mykid: $('#mk').value });
        S.keluargaId = r.keluarga_id; go('keluarga');
      } catch (er) { $('#err').textContent = er.message; }
    });
  };
};

/* ---- S-14: daftar keluarga sendiri ---- */
screens.daftar = () => {
  app.innerHTML = `<div class="sempit lajur">
    ${kepala('Daftar keluarga', 'utama')}
    <form class="kad lajur" id="f">
      <p class="cap">Sekali sahaja bagi setiap keluarga. Daftarkan semua anak yang bersekolah di sini.</p>
      <label>Nama penjaga<input id="penjaga" autocomplete="name" maxlength="120" required></label>
      <label>No. telefon penjaga<input id="tel" inputmode="tel" autocomplete="tel" placeholder="cth. 012-345 6789" required></label>
      <div id="anak" class="lajur">${medanAnak()}</div>
      <button type="button" class="btn" id="tambah">+ Tambah anak</button>
      <label>4 digit akhir MyKid anak pertama<input id="mk" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="cth. 1234" required></label>
      <p class="cap">Digit ini bersama no. telefon anda digunakan untuk masuk semula.</p>
      <p class="ralat" id="err" role="alert"></p>
      <button class="btn utama penuh" id="hantar">Daftar</button>
      <p class="cap">Maklumat ini disimpan untuk urusan PIBG sahaja. Bendahari boleh melihatnya; guru kelas melihat nama anak dan status yuran.</p>
    </form></div>`;
  $('#tambah').onclick = () => {
    if (app.querySelectorAll('.anak').length >= 10) return toast('Maksimum 10 anak');
    $('#anak').insertAdjacentHTML('beforeend', medanAnak());
  };
  $('#f').onsubmit = e => {
    e.preventDefault();
    $('#err').textContent = '';
    jalan($('#hantar'), async () => {
      try {
        const r = await api('daftarKeluarga', { nama_penjaga: $('#penjaga').value.trim(), telefon: $('#tel').value, mykid: $('#mk').value,
          murid: [...app.querySelectorAll('.anak')].map(bacaAnak) });
        S.keluargaId = r.keluarga_id; go('keluarga'); toast('Pendaftaran berjaya');
      } catch (er) { $('#err').textContent = er.message; }
    });
  };
};

/* ---- S-03 ---- */
screens.keluarga = () => {
  const k = keluarga(S.keluargaId), semua = rekod(k.id);
  const tolak = semua.filter(b => b.status === 'DITOLAK').at(-1);
  app.innerHTML = `<div class="sempit lajur">
    ${kepala('Keluarga saya', 'utama')}
    <div class="kad lajur">
      <h3>${esc(k.nama_penjaga)}</h3>
      ${anak(k.id).map(m => `<div class="tenggelam"><b>${esc(m.nama)}</b><div class="cap">${esc(m.kelas)}</div></div>`).join('')}
      ${k.kod_keluarga ? `<p class="cap">Kod Keluarga anda: <b>${esc(k.kod_keluarga)}</b> (simpan, boleh digunakan untuk masuk)</p>` : ''}
      ${DB.tetapan.daftar_dibuka ? '<button class="btn kecil" id="tambahAnak">+ Tambah anak</button>' : ''}
    </div>
    <div class="kad lajur"><h3>Bayaran ${DB.tetapan.tahun}</h3>
      ${pilihan(k.id).map(p => `<div class="baris item"><span><b>${esc(p.i.nama)}</b><span class="cap">${p.m ? esc(p.m.nama) + ' · ' : ''}${rm(p.i.jumlah)}</span></span>${badge(statusBaris(k.id, p.i.id, p.m?.id || ''))}</div>`).join('')}
      ${tolak && bolehBayar(k.id).length ? `<p class="ralat">Resit terdahulu ditolak: ${esc(tolak.sebab_tolak)}</p>` : ''}
      ${DB.tetapan.bayaran_dibuka ? `<button class="btn utama penuh" id="bayar">${bolehBayar(k.id).length ? 'Pilih Bayaran' : 'Beri Sumbangan'}</button>` : '<p class="cap">Bayaran belum dibuka.</p>'}
    </div>
    ${semua.some(b => b.status === 'DISAHKAN') ? `<div class="kad lajur"><h3>Resit rasmi</h3>
      ${semua.filter(b => b.status === 'DISAHKAN').map(b => `<button class="btn penuh" data-r="${b.id}">${esc(b.no_resit)} · ${rm(jumlahBayaran(b))}</button>`).join('')}</div>` : ''}
  </div>`;
  if ($('#bayar')) $('#bayar').onclick = () => go('pilih');
  if ($('#tambahAnak')) $('#tambahAnak').onclick = () => sahkanDialog(`<h3>Tambah anak</h3>${medanAnak()}`, async d => {
    const a = bacaAnak(d);
    if (!a.nama || !a.kelas) { toast('Isi nama dan kelas'); return false; }
    await api('tambahAnak', a); go('keluarga');
  }, 'Tambah');
  app.querySelectorAll('[data-r]').forEach(x => x.onclick = () => go('resit', { id: x.dataset.r, balik: 'keluarga' }));
};

/* ---- S-04 langkah 1: pilih bayaran ---- */
screens.pilih = () => {
  app.innerHTML = `<div class="sempit lajur">
    ${kepala('Pilih bayaran', 'keluarga')}
    <p class="cap">Tandakan bayaran yang mahu dijelaskan sekarang.</p>
    <div class="kad lajur" id="senarai">${senaraiPilih(S.keluargaId) || '<p>Tiada bayaran tertunggak.</p>'}
      <label>Sumbangan ikhlas (pilihan)<input id="sum" type="number" min="0" max="10000" inputmode="numeric" placeholder="0"></label>
    </div>
    <div class="kad lajur tengah">
      <span class="cap">Jumlah dipilih</span><div class="jumlah" id="jum"></div>
      <button class="btn utama penuh" id="terus">Teruskan Bayar</button>
    </div></div>`;
  const sumbangan = () => Math.min(10000, Math.max(0, Number($('#sum').value) || 0));
  const kira = () => {
    const n = barisDipilih(S.keluargaId, $('#senarai')).reduce((a, x) => a + x.jumlah, sumbangan());
    $('#jum').textContent = rm(n); $('#terus').disabled = n <= 0;
  };
  $('#senarai').oninput = kira; kira();
  $('#terus').onclick = () => go('bayar', { baris: barisDipilih(S.keluargaId, $('#senarai')), sumbangan: sumbangan() });
};

/* ---- S-04 langkah 2: QR dan resit ---- */
screens.bayar = ({ baris, sumbangan }) => {
  const t = DB.tetapan, ruj = `${S.keluargaId.replace('-', '')}-${t.tahun}`;
  const jumlah = baris.reduce((a, x) => a + x.jumlah, sumbangan);
  let fail = null;
  app.innerHTML = `<div class="sempit lajur">
    ${kepala('Bayar', 'pilih')}
    <div class="kad lajur">
      ${baris.map(x => `<div class="baris"><span>${esc(x.nama)}</span><b>${rm(x.jumlah)}</b></div>`).join('')}
      ${sumbangan ? `<div class="baris"><span>Sumbangan ikhlas</span><b>${rm(sumbangan)}</b></div>` : ''}
      <div class="baris"><b>Jumlah perlu dibayar</b><div class="jumlah">${rm(jumlah)}</div></div>
    </div>
    <div class="kad lajur tengah">
      <p class="cap">Langkah 1 · ${t.qr ? 'Imbas DuitNow QR atau pindahkan ke akaun ini' : 'Pindahkan wang ke akaun ini melalui app bank anda'}</p>
      ${t.qr ? `<img class="qr" src="${esc(t.qr)}" alt="DuitNow QR PIBG">` : ''}
      <div class="tenggelam" style="align-self:stretch"><span class="cap">${esc(t.nama_bank)}</span><div class="jumlah">${esc(t.no_akaun)}</div><b>${esc(t.nama_akaun)}</b></div>
      <button type="button" class="btn" id="salin">Salin no. akaun</button>
      <div class="tenggelam" style="align-self:stretch"><span class="cap">Rujukan bayaran</span><h3>${esc(ruj)}</h3></div>
    </div>
    <div class="kad lajur">
      <p class="cap">Langkah 2 · Muat naik resit bank</p>
      <label>Gambar atau PDF resit<input id="fail" type="file" accept="image/jpeg,image/png,application/pdf"></label>
      <div id="pv"></div>
      <p class="ralat" id="err" role="alert"></p>
      <button class="btn utama penuh" id="hantar" disabled>Hantar Resit</button>
    </div></div>`;
  $('#salin').onclick = () => navigator.clipboard.writeText(t.no_akaun).then(() => toast('No. akaun disalin'), () => toast('Sila salin secara manual'));
  $('#fail').onchange = async e => {
    const f = e.target.files[0];
    fail = null; $('#pv').innerHTML = ''; $('#err').textContent = ''; $('#hantar').disabled = true;
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(f.type)) return $('#err').textContent = 'Hanya JPG, PNG atau PDF.';
    if (f.size > (f.type === 'application/pdf' ? 1 : 20) * 1024 * 1024) return $('#err').textContent = f.type === 'application/pdf' ? 'PDF terlalu besar (maksimum 1 MB). Hantar tangkapan skrin sahaja.' : 'Gambar terlalu besar.';
    try { fail = await bacaFail(f); } catch (er) { return $('#err').textContent = er.message; }
    if (f.type === 'application/pdf') $('#pv').textContent = '📄 ' + f.name;
    else $('#pv').innerHTML = `<img class="pratonton" src="${fail.url}" alt="Resit dipilih">`;
    $('#hantar').disabled = false;
  };
  $('#hantar').onclick = () => jalan($('#hantar'), async () => {
    await api('hantarBayaran', { pilihan: baris.map(x => ({ item_id: x.item_id, murid_id: x.murid_id })), sumbangan, fail });
    toast('Resit dihantar. Terima kasih!'); go('keluarga');
  });
};

/* ---- S-05 ---- */
screens.resit = ({ id, balik }) => {
  const b = DB.bayaran.find(x => x.id === id), k = keluarga(b.keluarga_id);
  app.innerHTML = `<div class="sempit lajur" style="max-width:600px">
    <div class="takcetak baris"><button class="btn kecil" data-balik="${balik}">← Kembali</button>
      <button class="btn kecil utama" id="cetak">Cetak / Simpan PDF</button></div>
    <div class="resit">
      <img src="assets/logo-sklbj.png" alt="">
      <div style="text-align:center"><h3>PIBG SK LB JOHNSON</h3><div>71760 Bandar Enstek, N.S.D.K.</div>
        <h2 style="margin:14px 0">RESIT RASMI${LIVE ? '' : ' (CONTOH)'}</h2></div>
      <table><tbody>
        <tr><td>No. resit</td><td><b>${esc(b.no_resit)}</b></td></tr>
        <tr><td>Tarikh bayaran</td><td>${tarikh(b.dihantar_pada)}</td></tr>
        <tr><td>Diterima daripada</td><td>${esc(k.nama_penjaga)}</td></tr>
        <tr><td>Murid</td><td>${anak(k.id).map(m => `${esc(m.nama)} (${esc(m.kelas)})`).join('<br>')}</td></tr>
        ${b.baris.map(x => `<tr><td>${esc(x.nama)} ${b.tahun}</td><td>${rm(x.jumlah)}</td></tr>`).join('')}
        ${b.sumbangan ? `<tr><td>Sumbangan ikhlas</td><td>${rm(b.sumbangan)}</td></tr>` : ''}
        <tr><td><b>Jumlah</b></td><td><b>${rm(jumlahBayaran(b))}</b></td></tr>
        <tr><td>Kaedah</td><td>${b.kaedah === 'QR' ? 'Pindahan bank / DuitNow' : 'Tunai'}</td></tr>
      </tbody></table>
      <p style="margin-top:20px;font-size:13px;text-align:center">Cetakan komputer. Tandatangan tidak diperlukan.</p>
    </div></div>`;
  $('#cetak').onclick = () => window.print();
};
