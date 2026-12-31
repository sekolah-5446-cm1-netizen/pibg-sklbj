/* Sambungan ke Supabase (atau kepada data contoh jika SUPABASE_URL kosong) */
const LIVE = !!SUPABASE_URL;
let TOKEN = '';

function terapkan(db) {
  if (!db) return;
  Object.assign(DB, db);
  DB.bayaran.forEach(b => { b.dihantar_pada = new Date(b.dihantar_pada); });
}

async function api(action, data = {}) {
  let r;
  if (LIVE) {
    const headers = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY };
    if (SUPABASE_KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SUPABASE_KEY;
    let res;
    try {
      res = await fetch(SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/api', { method: 'POST', headers, body: JSON.stringify({ p_action: action, p_token: TOKEN, p_data: data }) });
      r = await res.json();
    } catch (e) {
      throw new Error('Tiada sambungan. Semak internet dan cuba lagi.');
    }
    if (!res.ok) throw new Error('Sistem tidak dapat dihubungi. Sila hubungi bendahari.');
    if (!r.ok) throw Object.assign(new Error(r.ralat), { kod: r.kod });
  } else {
    r = await demoApi(action, data);
  }
  if (r.token) TOKEN = r.token;
  terapkan(r.db);
  return r;
}

/* Baca fail; gambar dikecilkan dahulu supaya cepat dihantar */
async function bacaFail(file, maks = 1200, jenis = 'image/jpeg') {
  const keData = blob => new Promise((ok, gagal) => {
    const r = new FileReader();
    r.onload = () => ok(r.result); r.onerror = gagal; r.readAsDataURL(blob);
  });
  let url;
  if (file.type === 'application/pdf') url = await keData(file);
  else {
    const img = await createImageBitmap(file).catch(() => { throw new Error('Gambar tidak dapat dibaca.'); });
    const s = Math.min(1, maks / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    url = c.toDataURL(jenis, 0.75);
  }
  return { url, data: url.slice(url.indexOf(',') + 1) };
}
