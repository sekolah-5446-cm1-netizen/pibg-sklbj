/* Skrin petugas (S-06 hingga S-13). Dalam versi sebenar, role disemak di server. */
const MENU = [
  ['dashboard', 'Dashboard', 'BENDAHARI'], ['semakResit', 'Semak Resit', 'BENDAHARI'], 
  ['murid', 'Keluarga', 'BENDAHARI'], ['kelas', 'Kelas', 'BENDAHARI GURU'], ['laporan', 'Laporan', 'BENDAHARI'],
  ['tetapan', 'Tetapan', 'BENDAHARI'], ['tukarKata', 'Kata Laluan', 'BENDAHARI GURU']
];

function rangka(semasa, html) {
  if (!S.petugas) return go('login');
  const menu = MENU.filter(m => m[2].includes(S.petugas.role));
  const btn = ([id, label], cls = '') => `<button class="${cls} ${id === semasa ? 'aktif' : ''}" data-menu="${id}">${label}</button>`;
  const utama = menu.slice(0, 4);
  app.innerHTML = `<div class="rangka">
    <nav class="menu">
      <div class="baris" style="justify-content:flex-start"><img class="logo kecil" src="assets/logo-sklbj.png" alt=""><b>PIBG SKLBJ</b></div>
      <p class="cap">${esc(S.petugas.nama)}</p>
      ${menu.map(m => btn(m, 'btn kecil')).join('')}
      <button class="btn kecil bahaya" data-menu="utama">Keluar</button>
    </nav>
    <section class="isi lajur">${html}</section>
    <nav class="bawah">${utama.map(m => btn(m)).join('')}<button data-menu="lagi">${menu.length > 4 ? 'Lagi' : 'Keluar'}</button></nav>
  </div>`;
  /* Ambil data terkini sebelum buka skrin lain */
  const buka = async id => {
    if (id !== 'utama' && LIVE) {
      try { await api('muat'); } catch (e) { toast(e.message); if (e.kod === 'SESI') go('utama'); return; }
    }
    go(id);
  };
  app.querySelectorAll('[data-menu]').forEach(b => b.onclick = () => {
    const id = b.dataset.menu;
    if (id !== 'lagi') return buka(id);
    if (menu.length <= 4) return go('utama');
    const d = document.getElementById('dlg');
    d.innerHTML = `<div class="lajur">${menu.slice(4).map(([i, l]) => `<button class="btn" data-i="${i}">${l}</button>`).join('')}
      <button class="btn bahaya" data-i="utama">Keluar</button><button class="pautan" data-i="">Tutup</button></div>`;
    d.querySelectorAll('[data-i]').forEach(x => x.onclick = () => { d.close(); if (x.dataset.i) buka(x.dataset.i); });
    d.showModal();
  });
}

const namaAnak = kid => anak(kid).map(m => esc(m.nama)).join('<br>');
const td = (label, isi) => `<td data-l="${label}"><span>${isi}</span></td>`;
const jadual = (kepala, baris, kosong = 'Tiada rekod') => baris.length
  ? `<table class="jadual"><thead><tr>${kepala.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${baris.join('')}</tbody></table>`
  : `<p class="cap">${kosong}</p>`;
const semuaKelas = () => [...new Set(DB.murid.map(m => m.kelas))].sort();

/* ---- S-06 ---- */
let kataSekarang = '';
function selepasMasuk(r) {
  S.petugas = r.petugas;
  if (r.wajib_tukar) return go('tukarKata', true);
  go(S.petugas.role === 'GURU' ? 'kelas' : 'dashboard');
}

screens.login = () => {
  S.petugas = null; TOKEN = '';
  app.innerHTML = `<div class="sempit lajur">
    ${kepala('Untuk Bendahari &amp; Guru', 'utama')}
    <form class="kad lajur" id="f">
      <img class="logo" style="align-self:center" src="assets/logo-sklbj.png" alt="Logo">
      ${LIVE ? `<label>ID<input id="id" autocomplete="username" autocapitalize="off" required></label>
      <label>Kata laluan<input id="kata" type="password" autocomplete="current-password" required></label>
      <button class="btn utama penuh" id="masuk">Log Masuk</button>`
      : `<p class="cap">Sistem sebenar meminta ID dan kata laluan. Untuk paparan contoh, pilih terus:</p>
      <button type="button" class="btn utama penuh" data-u="bendahari">Masuk sebagai Bendahari</button>
      <button type="button" class="btn penuh" data-u="guru">Masuk sebagai Guru Kelas</button>`}
      <button type="button" class="pautan" id="keDaftarGuru">Guru kelas baru? Daftar di sini</button>
    </form></div>`;
  $('#keDaftarGuru').onclick = () => go('daftarGuru');
  $('#f').onsubmit = e => {
    e.preventDefault();
    jalan($('#masuk'), async () => {
      kataSekarang = $('#kata').value;
      selepasMasuk(await api('logMasuk', { id: $('#id').value, kata: kataSekarang }));
    });
  };
  app.querySelectorAll('[data-u]').forEach(b => b.onclick = () => jalan(b, async () => selepasMasuk(await api('logMasuk', { id: b.dataset.u }))));
};

screens.tukarKata = wajib => {
  const borang = `<form class="kad lajur" id="f">
      ${wajib ? '<p>Ini kata laluan sementara. Sila cipta kata laluan anda sendiri.</p>' : '<label>Kata laluan lama<input id="lama" type="password" autocomplete="current-password" required></label>'}
      <label>Kata laluan baru (sekurang-kurangnya 8)<input id="baru" type="password" autocomplete="new-password" minlength="8" required></label>
      <label>Taip sekali lagi<input id="ulang" type="password" autocomplete="new-password" required></label>
      <button class="btn utama" id="simpan">Simpan</button></form>`;
  if (wajib) app.innerHTML = `<div class="sempit lajur">${kepala('Tukar kata laluan', 'utama')}${borang}</div>`;
  else rangka('tukarKata', `<h1>Kata Laluan</h1>${borang}`);
  $('#f').onsubmit = e => {
    e.preventDefault();
    if ($('#baru').value !== $('#ulang').value) return toast('Kata laluan tidak sama.');
    jalan($('#simpan'), async () => {
      const r = await api('tukarKataLaluan', { lama: wajib ? kataSekarang : $('#lama').value, baru: $('#baru').value });
      kataSekarang = ''; toast('Kata laluan ditukar');
      if (r.petugas) selepasMasuk(r);
    });
  };
};

/* ---- S-07 ---- */
screens.dashboard = () => {
  const tahun = DB.bayaran.filter(b => b.tahun === DB.tetapan.tahun);
  const sah = tahun.filter(b => b.status === 'DISAHKAN');
  const kira = s => DB.keluarga.filter(k => status(k.id) === s).length;
  const jumlah = sah.reduce((a, b) => a + jumlahBayaran(b), 0);
  const ikut = DB.item.map(i => [i.nama, sah.flatMap(b => b.baris).filter(x => x.item_id === i.id).reduce((a, x) => a + x.jumlah, 0)]);
  ikut.push(['Sumbangan ikhlas', sah.reduce((a, b) => a + b.sumbangan, 0)]);
  const mohon = DB.petugas.filter(p => p.menunggu).length;
  rangka('dashboard', `<h1>Dashboard ${DB.tetapan.tahun}</h1>
    ${mohon ? `<button class="btn penuh" id="mohon">${mohon} guru menunggu kelulusan ›</button>` : ''}
    <div class="grid">
      <div class="kad stat"><span class="cap">Jumlah kutipan</span><b>${rm(jumlah)}</b></div>
      <div class="kad stat"><span class="cap">Keluarga sudah bayar PIBG</span><b>${kira('SUDAH')} / ${DB.keluarga.length}</b></div>
      <button class="kad stat" id="tunggu"><span class="cap">Menunggu semakan ›</span><b>${tahun.filter(b => b.status === 'MENUNGGU').length}</b></button>
      <div class="kad stat"><span class="cap">Belum bayar PIBG</span><b>${kira('BELUM') + kira('DITOLAK')}</b></div>
    </div>
    <div class="kad lajur"><h3>Kutipan mengikut jenis</h3>
      ${ikut.map(([n, v]) => `<div class="baris"><span>${esc(n)}</span><b>${rm(v)}</b></div>`).join('')}</div>
    <div class="kad lajur"><h3>Sudah bayar PIBG mengikut kelas</h3>
      ${semuaKelas().map(kl => {
        const m = DB.murid.filter(x => x.kelas === kl), s = m.filter(x => status(x.keluarga_id) === 'SUDAH').length;
        return `<div><div class="baris"><b>${esc(kl)}</b><span class="cap">${s} / ${m.length} murid</span></div>
          <div class="bar"><i style="width:${s / m.length * 100}%"></i></div></div>`;
      }).join('')}
    </div>`);
  if ($('#mohon')) $('#mohon').onclick = () => go('tetapan');
  $('#tunggu').onclick = () => go('semakResit');
};

/* ---- S-08 ---- */
screens.semakResit = () => {
  const giliran = DB.bayaran.filter(b => b.status === 'MENUNGGU').sort((a, b) => a.dihantar_pada - b.dihantar_pada);
  const b = giliran[0];
  if (!b) return rangka('semakResit', '<h1>Semak Resit</h1><div class="kad">Tiada resit menunggu 🎉</div>');
  const k = keluarga(b.keluarga_id);
  const gambar = `<div class="tenggelam cap" id="gambar" style="text-align:center;padding:32px 16px">${b.resit_imej ? 'Memuatkan resit…' : '🧾 Tiada gambar (data contoh)'}</div>`;
  rangka('semakResit', `<h1>Semak Resit <span class="cap">(${giliran.length} menunggu)</span></h1>
    <div class="grid" style="align-items:start">
      <div class="kad">${gambar}</div>
      <div class="kad lajur">
        <h3>${esc(k.nama_penjaga)}</h3><p>${namaAnak(k.id)}</p>
        ${b.baris.map(x => `<div class="baris"><span>${esc(x.nama)}</span><b>${rm(x.jumlah)}</b></div>`).join('')}
        ${b.sumbangan ? `<div class="baris"><span>Sumbangan ikhlas</span><b>${rm(b.sumbangan)}</b></div>` : ''}
        <div class="jumlah">${rm(jumlahBayaran(b))}</div>
        <p class="cap">Dihantar ${tarikh(b.dihantar_pada)} · Rujukan ${esc(k.id.replace('-', ''))}-${b.tahun}</p>
        <p class="tenggelam cap">Padankan dengan penyata bank sebelum tekan Sahkan.</p>
        <button class="btn utama" id="ya">✓ Sahkan</button>
        <button class="btn bahaya" id="tak">✕ Tolak</button>
      </div></div>`);
  $('#ya').onclick = () => jalan($('#ya'), async () => {
    const r = await api('sahkan', { id: b.id });
    toast('Disahkan. Resit ' + r.no_resit); go('semakResit');
  });
  $('#tak').onclick = () => sahkanDialog('<h3>Tolak bayaran</h3><label>Sebab<textarea id="sebab" placeholder="cth. Jumlah tidak cukup"></textarea></label>', async d => {
    const sebab = d.querySelector('#sebab').value.trim();
    if (!sebab) { toast('Sila tulis sebab'); return false; }
    await api('tolak', { id: b.id, sebab }); go('semakResit');
  }, 'Tolak');
  if (b.resit_imej) paparResit(b.id, $('#gambar'));
};

async function paparResit(id, el) {
  try {
    const { url } = await api('lihatFailResit', { id });
    if (url.startsWith('data:application/pdf')) {
      const blob = await (await fetch(url)).blob();
      el.innerHTML = `<a class="btn" target="_blank" rel="noopener" href="${URL.createObjectURL(blob)}">📄 Buka resit PDF</a>`;
    } else el.innerHTML = `<img class="pratonton" style="max-height:70vh" src="${esc(url)}" alt="Resit bank">`;
  } catch (e) { el.textContent = e.message; }
}

/* ---- S-09 ---- */
/* ---- S-10 ---- */
screens.murid = () => {
  rangka('murid', `<h1>Keluarga &amp; Murid</h1>
    <div class="kad lajur"><h3>Import senarai murid</h3>
      <p class="cap">Fail CSV (Excel: Save As › CSV). Lajur: nama_murid, kelas, nama_penjaga, telefon_penjaga, mykid_akhir4</p>
      <input type="file" id="csv" accept=".csv,text/csv"></div>
    <div class="kad lajur"><label>Cari<input id="cari" placeholder="Nama atau telefon"></label><div id="hasil"></div></div>`);
  const lukis = () => {
    const q = $('#cari').value.toLowerCase().trim();
    const senarai = DB.keluarga.filter(k => !q || (k.nama_penjaga + k.telefon + k.kod_keluarga).toLowerCase().includes(q) || anak(k.id).some(m => m.nama.toLowerCase().includes(q)));
    $('#hasil').innerHTML = jadual(['Murid', 'Penjaga', 'Status', 'Tindakan'], senarai.slice(0, 25).map(k => {
      const st = status(k.id);
      const wa = `https://wa.me/${encodeURIComponent(k.telefon)}?text=${encodeURIComponent(`Assalamualaikum dan salam sejahtera. Peringatan mesra: yuran PIBG SK LB Johnson ${DB.tetapan.tahun} (${rm(item('pibg').jumlah)}) belum dijelaskan. Terima kasih.`)}`;
      return `<tr>${td('Murid', namaAnak(k.id))}${td('Penjaga', `${esc(k.nama_penjaga)}<br><span class="cap">${esc(k.telefon || 'Tiada telefon')}<br>Kod: ${esc(k.kod_keluarga)}</span>`)}${td('Status', badge(st))}
        ${td('Tindakan', `${st === 'BELUM' || st === 'DITOLAK' ? `<a class="btn kecil" target="_blank" rel="noopener" href="${wa}">WhatsApp</a> ` : ''}${st !== 'SUDAH' && st !== 'MENUNGGU' ? `<button class="btn kecil" data-e="${k.id}">${k.dikecualikan ? 'Batal kecuali' : 'Kecualikan'}</button>` : ''} <button class="btn kecil" data-g="${k.id}">Gabung</button>${rekod(k.id).length ? '' : ` <button class="btn kecil bahaya" data-x="${k.id}">Buang</button>`}`)}</tr>`;
    }));
    app.querySelectorAll('[data-e]').forEach(x => x.onclick = () => jalan(x, async () => {
      await api('kecualikan', { keluarga_id: x.dataset.e, nilai: !keluarga(x.dataset.e).dikecualikan }); lukis();
    }));
    app.querySelectorAll('[data-x]').forEach(x => x.onclick = () => sahkanDialog(`<h3>Buang keluarga ini?</h3><p>${namaAnak(x.dataset.x)}</p><p class="cap">Untuk pendaftaran salah atau berganda. Tidak boleh diundur.</p>`, async () => {
      await api('buangKeluarga', { keluarga_id: x.dataset.x }); toast('Dibuang'); lukis();
    }, 'Buang'));
    app.querySelectorAll('[data-g]').forEach(x => x.onclick = () => {
      const dari = x.dataset.g;
      const lain = DB.keluarga.filter(k => k.id !== dari)
        .map(k => `<option value="${k.id}">${esc(anak(k.id).map(m => m.nama).join(', '))} (${esc(k.nama_penjaga)})</option>`).join('');
      sahkanDialog(`<h3>Gabung adik-beradik</h3><p>${namaAnak(dari)}</p><label>Masukkan ke dalam keluarga<select id="ke"><option value="">Pilih…</option>${lain}</select></label><p class="cap">Tidak boleh diundur.</p>`, async d => {
        const ke = d.querySelector('#ke').value;
        if (!ke) { toast('Pilih keluarga'); return false; }
        await api('gabung', { dari, ke }); toast('Digabungkan'); lukis();
      }, 'Gabung');
    });
  };
  $('#cari').oninput = lukis; lukis();
  $('#csv').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const rows = (await f.text()).replace(/^\uFEFF/, '').split(/\r?\n/).filter(r => r.trim()).slice(1)
      .map(r => (r.match(/("([^"]|"")*"|[^,;]*)([,;]|$)/g) || []).map(c => c.replace(/[,;]$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim()))
      /* hanya 4 digit akhir MyKid dihantar */
      .map(r => ({ nama: r[0] || '', kelas: r[1] || '', penjaga: r[2] || '', telefon: r[3] || '', mykid: (r[4] || '').replace(/\D/g, '').slice(-4) }));
    const baik = rows.filter(r => r.nama && r.kelas);
    const tiadaTel = baik.filter(r => !r.telefon).length;
    e.target.value = '';
    sahkanDialog(`<h3>Pratonton import</h3><p>${baik.length} baris baik, ${rows.length - baik.length} baris bermasalah (tiada nama atau kelas).</p><p class="cap">${tiadaTel} murid tiada telefon: mereka guna Kod Keluarga.</p>`, async () => {
      let tambah = 0, kemas = 0;
      for (let i = 0; i < baik.length; i += 200) {
        const r = await api('importMurid', { rows: baik.slice(i, i + 200) });
        tambah += r.tambah; kemas += r.kemas;
        toast(`Mengimport… ${Math.min(i + 200, baik.length)} / ${baik.length}`);
      }
      toast(`${tambah} murid ditambah, ${kemas} dikemas kini`); go('murid');
    }, 'Import');
  };
};

/* ---- S-11 ---- */
screens.kelas = () => {
  const guru = S.petugas && S.petugas.role === 'GURU';
  const pilihan = guru ? [S.petugas.kelas] : semuaKelas();
  rangka('kelas', `<h1>${guru ? 'Kelas Saya' : 'Status Kelas'}</h1>
    <div class="kad lajur">
      <div class="grid"><label>Kelas<select id="kl">${pilihan.map(k => `<option>${esc(k)}</option>`).join('')}</select></label>
      <label>Status<select id="st"><option value="">Semua</option><option value="BELUM">Belum Bayar</option><option value="MENUNGGU">Menunggu</option><option value="SUDAH">Sudah Bayar</option></select></label></div>
      <div id="hasil"></div></div>
    ${guru ? '<button class="btn" data-balik="utama">Keluar</button>' : ''}`);
  if (!S.petugas) return;
  const lukis = () => {
    const senarai = DB.murid.filter(m => m.kelas === $('#kl').value && (!$('#st').value || status(m.keluarga_id) === $('#st').value));
    $('#hasil').innerHTML = jadual(['Murid', 'Status'], senarai.map(m => `<tr>${td('Murid', esc(m.nama))}${td('Status', badge(status(m.keluarga_id)))}</tr>`));
  };
  $('#kl').onchange = $('#st').onchange = lukis; lukis();
};

/* ---- S-12 ---- */
screens.laporan = () => {
  /* satu baris bagi setiap bayaran yang disahkan */
  const baris = DB.bayaran.filter(b => b.tahun === DB.tetapan.tahun && b.status === 'DISAHKAN').flatMap(b => {
    const k = keluarga(b.keluarga_id);
    const x = [...b.baris.map(x => [x.nama, x.jumlah]), ...(b.sumbangan ? [['Sumbangan ikhlas', b.sumbangan]] : [])];
    return x.map(([nama, jumlah]) => [k.id, k.nama_penjaga, nama, b.no_resit, b.kaedah, jumlah, b.id]);
  });
  rangka('laporan', `<h1>Laporan ${DB.tetapan.tahun}</h1>
    <div class="kad lajur">
      <button class="btn utama" id="csv">Muat turun (buka di Excel)</button>
      ${jadual(['Penjaga', 'Bayaran', 'No. resit', 'Jumlah'], baris.map(r =>
        `<tr>${td('Penjaga', esc(r[1]))}${td('Bayaran', esc(r[2]))}${td('No. resit', `<button class="btn kecil" data-r="${r[6]}">${esc(r[3])}</button>`)}${td('Jumlah', rm(r[5]))}</tr>`))}
    </div>`);
  app.querySelectorAll('[data-r]').forEach(x => x.onclick = () => go('resit', { id: x.dataset.r, balik: 'laporan' }));
  $('#csv').onclick = () => {
    const selamat = v => { const s = String(v); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
    const csv = [['Kod', 'Penjaga', 'Bayaran', 'No Resit', 'Kaedah', 'Jumlah'], ...baris.map(r => r.slice(0, 6))].map(r => r.map(selamat).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv' }));
    a.download = `laporan-pibg-${DB.tetapan.tahun}.csv`; a.click();
  };
};

/* ---- S-15: guru daftar sendiri, bendahari luluskan ---- */
screens.daftarGuru = () => {
  const kelas = senaraiKelas();
  app.innerHTML = `<div class="sempit lajur">
    ${kepala('Daftar Guru Kelas', 'login')}
    <form class="kad lajur" id="f">
      <p class="cap">Akaun boleh digunakan selepas bendahari meluluskannya.</p>
      <label>Nama penuh<input id="gn" autocomplete="name" maxlength="80" required></label>
      <label>Kelas anda<select id="gk" required><option value="">Pilih…</option>${kelas.map(k => `<option>${esc(k)}</option>`).join('')}</select></label>
      <label>ID pilihan anda<input id="gi" autocomplete="username" autocapitalize="off" maxlength="20" placeholder="cth. cikgu.ali" required></label>
      <label>Kata laluan (sekurang-kurangnya 8 aksara)<input id="gp" type="password" autocomplete="new-password" minlength="8" required></label>
      <label>Ulang kata laluan<input id="gp2" type="password" autocomplete="new-password" minlength="8" required></label>
      <p class="ralat" id="err" role="alert"></p>
      <button class="btn utama penuh" id="hantar">Hantar Permohonan</button>
    </form></div>`;
  $('#f').onsubmit = e => {
    e.preventDefault();
    $('#err').textContent = '';
    if ($('#gp').value !== $('#gp2').value) return $('#err').textContent = 'Kata laluan tidak sama.';
    jalan($('#hantar'), async () => {
      try {
        await api('daftarGuru', { nama: $('#gn').value.trim(), kelas: $('#gk').value, id: $('#gi').value.trim().toLowerCase(), kata: $('#gp').value });
        go('login'); toast('Permohonan dihantar. Tunggu kelulusan bendahari.');
      } catch (er) { $('#err').textContent = er.message; }
    });
  };
};

/* ---- S-13 ---- */
function paparKata(id, kata) {
  const d = document.getElementById('dlg');
  d.innerHTML = `<div class="lajur"><h3>Kata laluan sementara</h3><p>ID: <b>${esc(id)}</b></p><p>Kata laluan: <b>${esc(kata)}</b></p>
    <p class="cap">Salin sekarang. Ia tidak akan dipaparkan lagi.</p><button class="btn utama">Sudah salin</button></div>`;
  d.querySelector('button').onclick = () => d.close();
  setTimeout(() => d.showModal(), 0);
}

const kemasKelas = s => [...new Set(String(s).split(',').map(n => n.trim().replace(/^[1-6]\s+/, '').trim()).filter(Boolean))].join(', ');

screens.tetapan = () => {
  const t = DB.tetapan;
  const medan = (k, label, type = 'text') => `<label>${label}<input name="${k}" type="${type}" value="${esc(t[k])}" ${type === 'number' ? 'min="2025" required' : ''}></label>`;
  rangka('tetapan', `<h1>Tetapan</h1>
    <div class="kad lajur"><h3>Bayaran ${t.bayaran_dibuka ? 'DIBUKA' : 'DITUTUP'}</h3>
      <p class="cap">${t.bayaran_dibuka ? 'Ibu bapa boleh menghantar bayaran.' : 'Buka selepas akaun bank dan senarai bayaran sudah betul.'}</p>
      <button class="btn ${t.bayaran_dibuka ? 'bahaya' : 'utama'}" id="buka">${t.bayaran_dibuka ? 'Tutup bayaran' : 'Buka bayaran'}</button></div>
    <div class="kad lajur"><h3>Pendaftaran ibu bapa ${t.daftar_dibuka ? 'DIBUKA' : 'DITUTUP'}</h3>
      <p class="cap">${t.daftar_dibuka ? 'Sesiapa yang ada pautan boleh mendaftar. Tutup selepas tempoh pendaftaran.' : 'Isi "Nama kelas" di bawah (nama sahaja, tanpa tahun), kemudian tekan Buka.'}</p>
      <button class="btn ${t.daftar_dibuka ? 'bahaya' : 'utama'}" id="bukaDaftar">${t.daftar_dibuka ? 'Tutup pendaftaran' : 'Buka pendaftaran'}</button></div>
    <form class="kad lajur" id="f">
      <label>Nama kelas (pisahkan dengan koma)<input name="nama_kelas" maxlength="200" value="${esc(t.nama_kelas)}" placeholder="cth. Amanah, Bestari, Cerdik"></label>
      <div class="grid">${medan('tahun', 'Sesi / tahun', 'number')}
      ${medan('nama_akaun', 'Nama akaun')}${medan('nama_bank', 'Bank')}${medan('no_akaun', 'No. akaun')}${medan('telefon_bendahari', 'Telefon bendahari')}</div>
      <label>Gambar DuitNow QR<input type="file" id="qr" accept="image/png,image/jpeg"></label>
      ${t.qr ? `<img class="qr" src="${esc(t.qr)}" alt="QR semasa">` : ''}
      <button class="btn utama" id="simpan">Simpan</button>
    </form>
    <div class="kad lajur"><h3>Senarai bayaran</h3>
      <p class="cap">Ubah jumlah (RM) atau tutup bayaran yang tidak digunakan.</p>
      ${DB.item.map(i => `<div class="item lajur rapat"><b>${esc(i.nama)}${i.aktif ? '' : ' (ditutup)'}</b>
        <span class="cap">${i.unit === 'MURID' ? 'Setiap murid' : 'Satu keluarga'}${i.tahunMurid ? ' Tahun ' + esc(i.tahunMurid) : ''}${i.wajib ? ' · Wajib' : ''}</span>
        <div class="baris"><input type="number" min="1" style="width:130px" data-j="${i.id}" value="${i.jumlah}" aria-label="Jumlah ${esc(i.nama)}">
        ${i.wajib ? '' : `<button class="btn kecil" data-t="${i.id}">${i.aktif ? 'Tutup' : 'Buka'}</button>`}</div></div>`).join('')}
      <button class="btn" id="baru">+ Tambah bayaran</button></div>
    <div class="kad lajur"><h3>Petugas</h3>
      ${jadual(['Nama', 'Peranan', 'Kelas', ''], DB.petugas.map(p => `<tr>${td('Nama', `${esc(p.nama)}<br><span class="cap">ID: ${esc(p.id)}</span>`)}${td('Peranan', p.role === 'GURU' ? 'Guru kelas' : 'Bendahari')}${td('Kelas', esc(p.kelas || '-'))}
        ${td('', p.menunggu ? `<b>Menunggu kelulusan</b><br><button class="btn kecil utama" data-l="${esc(p.id)}">Luluskan</button> <button class="btn kecil bahaya" data-n="${esc(p.id)}">Tolak</button>` : p.role === 'GURU' ? `<button class="btn kecil" data-s="${esc(p.id)}">Kata laluan baru</button> <button class="btn kecil" data-a="${esc(p.id)}">${p.aktif ? 'Nyahaktif' : 'Aktifkan'}</button>` : '')}</tr>`))}
      <button class="btn" id="tambah">+ Tambah guru</button></div>`);
  if (!S.petugas) return;
  $('#buka').onclick = () => jalan($('#buka'), async () => {
    await api('simpanTetapan', { tetapan: { bayaran_dibuka: !t.bayaran_dibuka } }); go('tetapan');
  });
  $('#bukaDaftar').onclick = () => jalan($('#bukaDaftar'), async () => {
    const baru = { daftar_dibuka: !t.daftar_dibuka };
    if (baru.daftar_dibuka) baru.nama_kelas = kemasKelas(app.querySelector('[name=nama_kelas]').value);
    await api('simpanTetapan', { tetapan: baru }); go('tetapan');
  });
  $('#f').onsubmit = e => {
    e.preventDefault();
    jalan($('#simpan'), async () => {
      const baru = {};
      new FormData(e.target).forEach((v, k) => { if (typeof v === 'string') baru[k] = k === 'tahun' ? Number(v) : v.trim(); });
      baru.nama_kelas = kemasKelas(baru.nama_kelas);
      const f = $('#qr').files[0];
      await api('simpanTetapan', { tetapan: baru, qr: f ? await bacaFail(f, 900, 'image/png') : null });
      toast('Tetapan disimpan'); go('tetapan');
    });
  };
  app.querySelectorAll('[data-j]').forEach(x => x.onchange = async () => {
    try { await api('simpanItem', { id: x.dataset.j, jumlah: Number(x.value) }); toast('Jumlah disimpan'); }
    catch (e) { toast(e.message); x.value = item(x.dataset.j).jumlah; }
  });
  app.querySelectorAll('[data-t]').forEach(x => x.onclick = () => jalan(x, async () => {
    await api('simpanItem', { id: x.dataset.t, aktif: !item(x.dataset.t).aktif }); go('tetapan');
  }));
  app.querySelectorAll('td [data-l]').forEach(x => x.onclick = () => jalan(x, async () => {
    await api('luluskanGuru', { id: x.dataset.l }); toast('Diluluskan'); go('tetapan');
  }));
  app.querySelectorAll('[data-n]').forEach(x => x.onclick = () => jalan(x, async () => {
    await api('tolakGuru', { id: x.dataset.n }); toast('Permohonan ditolak'); go('tetapan');
  }));
  app.querySelectorAll('[data-s]').forEach(x => x.onclick = () => jalan(x, async () => {
    const r = await api('setSemulaPetugas', { id: x.dataset.s }); paparKata(x.dataset.s, r.kata_sementara);
  }));
  app.querySelectorAll('[data-a]').forEach(x => x.onclick = () => jalan(x, async () => {
    await api('statusPetugas', { id: x.dataset.a, aktif: !DB.petugas.find(p => p.id === x.dataset.a).aktif }); go('tetapan');
  }));
  $('#baru').onclick = () => sahkanDialog(`<h3>Tambah bayaran</h3><label>Nama<input id="n" placeholder="cth. Lawatan"></label>
    <label>Jumlah (RM)<input id="j" type="number" min="1"></label>
    <label>Dikira<select id="u"><option value="MURID">Setiap murid</option><option value="KELUARGA">Satu keluarga</option></select></label>
    <label>Tahun tertentu sahaja (pilihan)<select id="th"><option value="">Semua tahun</option>${[1,2,3,4,5,6].map(n => `<option>${n}</option>`).join('')}</select></label>`, async d => {
    const nama = d.querySelector('#n').value.trim(), jumlah = Number(d.querySelector('#j').value), unit = d.querySelector('#u').value;
    if (!nama || !(jumlah > 0)) { toast('Isi nama dan jumlah'); return false; }
    await api('simpanItem', { nama, jumlah, unit, tahunMurid: unit === 'MURID' ? d.querySelector('#th').value : '' });
    go('tetapan');
  }, 'Tambah');
  $('#tambah').onclick = () => sahkanDialog('<h3>Tambah guru</h3><label>ID log masuk<input id="i" autocapitalize="off" placeholder="cth. cikgu.ali"></label><label>Nama<input id="n"></label><label>Kelas (sama seperti dalam senarai murid)<input id="k" placeholder="cth. 1 Amanah"></label>', async d => {
    const id = d.querySelector('#i').value.trim().toLowerCase(), nama = d.querySelector('#n').value.trim(), kelas = d.querySelector('#k').value.trim();
    if (!id || !nama || !kelas) { toast('Isi semua ruangan'); return false; }
    const r = await api('tambahPetugas', { id, nama, kelas });
    go('tetapan'); paparKata(id, r.kata_sementara);
  }, 'Tambah');
};

document.getElementById('pita').hidden = LIVE;
go('utama');
