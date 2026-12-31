/* DATA REKAAN untuk paparan contoh sahaja (bila API_URL kosong). Disimpan dalam memori.
   Dalam sistem sebenar semua ini diurus oleh supabase/setup.sql. */
const DB = {
  tetapan: {
    nama_sekolah: 'SK LB Johnson', tahun: 2027,
    nama_akaun: 'Persatuan Ibu Bapa dan Guru SK LB Johnson', nama_bank: 'Bank Rakyat', no_akaun: '1102133373',
    qr: '', telefon_bendahari: '', bayaran_dibuka: true, daftar_dibuka: true, nama_kelas: 'Amanah, Bestari, Cerdik'
  },
  /* Hanya RM 80 Yuran PIBG disahkan. Jumlah lain ialah CONTOH; bendahari ubah di Tetapan. */
  item: [
    { id: 'pibg', nama: 'Yuran PIBG', jumlah: 80, unit: 'KELUARGA', tahunMurid: '', wajib: true, aktif: true },
    { id: 't6', nama: 'Kecemerlangan Tahun 6', jumlah: 50, unit: 'MURID', tahunMurid: '6', wajib: false, aktif: true },
    { id: 'kafa', nama: 'Yuran KAFA', jumlah: 30, unit: 'MURID', tahunMurid: '', wajib: false, aktif: true },
    { id: 'pel', nama: 'Pelbagai', jumlah: 20, unit: 'MURID', tahunMurid: '', wajib: false, aktif: true }
  ],
  keluarga: [], murid: [], bayaran: [],
  petugas: [
    { id: 'bendahari', nama: 'Bendahari Contoh', role: 'BENDAHARI', kelas: '', aktif: true },
    { id: 'guru', nama: 'Cikgu Contoh', role: 'GURU', kelas: '3 Bestari', aktif: true }
  ],
  resitSeterusnya: 1
};

(function seed() {
  if (SUPABASE_URL) { Object.assign(DB, { tetapan: {}, item: [], petugas: [] }); return; }
  const data = [
    ['Ahmad bin Contoh', '60123456789', [['Aisyah binti Ahmad', '3 Bestari', '1234'], ['Amir bin Ahmad', '6 Cerdik', '5678']], null],
    ['Siti binti Contoh', '60112223333', [['Harith bin Zaki', '3 Bestari', '1111']], 'MENUNGGU'],
    ['Raju a/l Contoh', '60134445555', [['Kavitha a/p Raju', '3 Bestari', '2222']], 'DISAHKAN'],
    ['Tan Contoh', '60145556666', [['Tan Wei Jie', '1 Amanah', '3333'], ['Tan Mei Ling', '4 Bestari', '4444']], 'DISAHKAN'],
    ['Faizal bin Contoh', '60156667777', [['Nur Iman binti Faizal', '1 Amanah', '5555']], null],
    ['Rohana binti Contoh', '60167778888', [['Danish bin Halim', '5 Cerdik', '6666']], 'MENUNGGU'],
    ['Lim Contoh', '60178889999', [['Lim Jia Hui', '3 Bestari', '7777']], null]
  ];
  let m = 1;
  data.forEach(([penjaga, telefon, anak, status], i) => {
    const id = 'KEL-' + String(i + 1).padStart(4, '0');
    DB.keluarga.push({ id, nama_penjaga: penjaga, telefon, kod_keluarga: 'CONTOH0' + (i + 1), dikecualikan: false });
    anak.forEach(([nama, kelas, mykid]) =>
      DB.murid.push({ id: 'MRD-' + String(m++).padStart(4, '0'), keluarga_id: id, nama, kelas, mykid_akhir4: mykid }));
    if (status) DB.bayaran.push({
      id: 'B' + i, keluarga_id: id, tahun: 2027, baris: [{ item_id: 'pibg', murid_id: '', nama: 'Yuran PIBG', jumlah: 80 }], sumbangan: i === 3 ? 20 : 0, kaedah: 'QR', status,
      resit_imej: '', dihantar_pada: new Date(2027, 0, 2 + i, 10, 15),
      no_resit: status === 'DISAHKAN' ? 'PIBG-2027-' + String(DB.resitSeterusnya++).padStart(4, '0') : ''
    });
  });
})();

/* ---- tiruan tindakan pangkalan data untuk paparan contoh ---- */
async function demoApi(action, d) {
  const nombor = b => { b.status = 'DISAHKAN'; b.no_resit = `PIBG-${b.tahun}-${String(DB.resitSeterusnya++).padStart(4, '0')}`; };
  const cari = id => DB.bayaran.find(b => b.id === id);
  const baris = (kid, pilih) => pilih.map(p => {
    const i = item(p.item_id), m = DB.murid.find(x => x.id === p.murid_id);
    return { item_id: i.id, murid_id: m ? m.id : '', nama: i.nama + (m ? ' - ' + m.nama : ''), jumlah: i.jumlah };
  });
  const telefon = s => { let t = String(s || '').replace(/\D/g, ''); if (t[0] === '0') t = '6' + t; else if (t[0] === '1') t = '60' + t; return t; };
  const baru = (kid, b) => Object.assign({ id: 'B' + Date.now(), keluarga_id: kid, tahun: DB.tetapan.tahun, sumbangan: 0, resit_imej: '', no_resit: '', dihantar_pada: new Date() }, b);
  switch (action) {
    case 'semakKeluarga': {
      const tel = telefon(d.telefon);
      const k = DB.keluarga.find(k => d.kod ? k.kod_keluarga === d.kod.toUpperCase() : k.telefon === tel && anak(k.id).some(m => m.mykid_akhir4 === d.mykid));
      if (!k) throw new Error('Maklumat tidak sepadan. Sila semak atau hubungi bendahari.');
      return { keluarga_id: k.id };
    }
    case 'logMasuk': return { petugas: DB.petugas.find(p => p.id === d.id), wajib_tukar: false };
    case 'hantarBayaran':
      DB.bayaran.push(baru(S.keluargaId, { baris: baris(S.keluargaId, d.pilihan), sumbangan: d.sumbangan, kaedah: 'QR', status: 'MENUNGGU', resit_imej: d.fail.url }));
      return {};
    case 'lihatFailResit': return { url: cari(d.id).resit_imej };
    case 'sahkan': { const b = cari(d.id); nombor(b); return { no_resit: b.no_resit }; }
    case 'tolak': Object.assign(cari(d.id), { status: 'DITOLAK', sebab_tolak: d.sebab }); return {};
    case 'daftarKeluarga': {
      const tel = telefon(d.telefon);
      if (DB.keluarga.some(k => k.telefon === tel)) throw new Error('Nombor ini sudah didaftarkan.');
      const n = Date.now(), id = 'KEL-' + n;
      DB.keluarga.push({ id, nama_penjaga: d.nama_penjaga, telefon: tel, kod_keluarga: 'CONTOH' + String(n).slice(-2), dikecualikan: false });
      d.murid.forEach((a, i) => DB.murid.push({ id: 'MRD-' + n + i, keluarga_id: id, nama: a.nama, kelas: a.kelas, mykid_akhir4: d.mykid }));
      return { keluarga_id: id };
    }
    case 'tambahAnak': DB.murid.push({ id: 'MRD-' + Date.now(), keluarga_id: S.keluargaId, nama: d.nama, kelas: d.kelas, mykid_akhir4: '' }); return {};
    case 'buangKeluarga':
      DB.murid = DB.murid.filter(m => m.keluarga_id !== d.keluarga_id);
      DB.keluarga = DB.keluarga.filter(k => k.id !== d.keluarga_id); return {};
    case 'kecualikan': keluarga(d.keluarga_id).dikecualikan = d.nilai; return {};
    case 'gabung':
      [...DB.murid, ...DB.bayaran].forEach(o => { if (o.keluarga_id === d.dari) o.keluarga_id = d.ke; });
      DB.keluarga = DB.keluarga.filter(k => k.id !== d.dari); return {};
    case 'importMurid': {
      let tambah = 0;
      d.rows.forEach(r => {
        const tel = telefon(r.telefon);
        let k = tel && DB.keluarga.find(k => k.telefon === tel);
        if (!k) { const n = DB.keluarga.length + 1; DB.keluarga.push(k = { id: 'KEL-9' + String(n).padStart(3, '0'), nama_penjaga: r.penjaga, telefon: tel, kod_keluarga: 'CONTOH' + n, dikecualikan: false }); }
        if (anak(k.id).some(m => m.nama.toLowerCase() === r.nama.toLowerCase())) return;
        DB.murid.push({ id: 'MRD-9' + DB.murid.length, keluarga_id: k.id, nama: r.nama, kelas: r.kelas, mykid_akhir4: r.mykid });
        tambah++;
      });
      return { tambah, kemas: 0 };
    }
    case 'simpanTetapan': Object.assign(DB.tetapan, d.tetapan); if (d.qr) DB.tetapan.qr = d.qr.url; return {};
    case 'simpanItem':
      if (d.id) { const i = item(d.id); if (d.jumlah !== undefined) i.jumlah = d.jumlah; if (d.aktif !== undefined) i.aktif = d.aktif; }
      else DB.item.push({ id: 'i' + Date.now(), nama: d.nama, jumlah: d.jumlah, unit: d.unit, tahunMurid: d.tahunMurid, wajib: false, aktif: true });
      return {};
    case 'tambahPetugas': DB.petugas.push({ id: d.id, nama: d.nama, role: 'GURU', kelas: d.kelas, aktif: true }); return { kata_sementara: 'contoh1234' };
    case 'setSemulaPetugas': return { kata_sementara: 'contoh1234' };
    case 'daftarGuru':
      if (DB.petugas.some(p => p.id === d.id)) throw new Error('ID ini sudah digunakan.');
      DB.petugas.push({ id: d.id, nama: d.nama, role: 'GURU', kelas: d.kelas, aktif: false, menunggu: true }); return {};
    case 'luluskanGuru': Object.assign(DB.petugas.find(p => p.id === d.id), { aktif: true, menunggu: false }); return {};
    case 'tolakGuru': DB.petugas = DB.petugas.filter(p => p.id !== d.id); return {};
    case 'statusPetugas': DB.petugas.find(p => p.id === d.id).aktif = d.aktif; return {};
    default: return {};
  }
}
