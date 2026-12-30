// Ilan ve mesaj uclari. Sahiplik: her kayit sadece sahibinin user_id'si ile okunur/degisir.
import { randomUUID } from 'node:crypto';
import { query } from './db.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KOLON = 'id, title, description, price, category, status, image_url, created_at';
const GUNCELLENEBILIR = ['title', 'description', 'price', 'category'];

function metin(v, enCok) { return typeof v === 'string' ? v.trim().slice(0, enCok) : ''; }
function fiyatDeger(v) {
  if (typeof v === 'number') v = String(v);
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(',', '.');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= 1000000000 ? n : null;
}

// Alanlari tur/uzunluk/aralik olarak dogrular; { alanlar } ya da { hata } dondurur.
function alanlariOku(body, kismi = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { hata: 'Geçersiz istek.' };
  const a = {};
  if (!kismi || body.title !== undefined) {
    const title = metin(body.title, 120);
    if (title.length < 3) return { hata: 'Başlık en az 3 karakter olmalı.' };
    a.title = title;
  }
  if (!kismi || body.description !== undefined) {
    if (typeof body.description !== 'string') return { hata: 'Açıklama metin olmalı.' };
    const description = body.description.trim().slice(0, 2000);
    if (!description) return { hata: 'Açıklama gerekli.' };
    a.description = description;
  }
  if (!kismi || body.price !== undefined) {
    const price = fiyatDeger(body.price);
    if (price === null) return { hata: 'Fiyat 0 ile 1.000.000.000 arasında bir sayı olmalı.' };
    a.price = price;
  }
  if (!kismi || body.category !== undefined) {
    const category = metin(body.category, 60);
    if (!category) return { hata: 'Kategori gerekli.' };
    a.category = category;
  }
  return { alanlar: a };
}

export default function ilanlar(app, auth) {
  // Herkese acik liste; ?mine=true ise yalnizca kullanicinin kendi ilanlari.
  app.get('/api/listings', (req, res, next) => (req.query.mine === 'true' ? auth(req, res, next) : next()), async (req, res) => {
    const kosul = []; const p = [];
    if (req.query.mine === 'true') {
      kosul.push(`user_id = $${p.push(req.user.id)}`);
    } else {
      kosul.push(`status = 'active'`);
      const kategori = metin(req.query.category, 60);
      if (kategori) kosul.push(`category = $${p.push(kategori)}`);
      const q = metin(req.query.q, 80).replace(/[%_\\]/g, '');
      if (q) kosul.push(`LOWER(title) LIKE $${p.push('%' + q.toLowerCase() + '%')}`);
    }
    const rows = await query(`SELECT ${KOLON} FROM listings WHERE ${kosul.join(' AND ')} ORDER BY created_at DESC LIMIT 200`, p);
    res.json(rows);
  });

  app.post('/api/listings', auth, async (req, res) => {
    const { alanlar, hata } = alanlariOku(req.body);
    if (hata) return res.status(400).json({ error: hata });
    const id = randomUUID();
    const rows = await query(
      `INSERT INTO listings (id, user_id, title, description, price, category, status, image_url, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,'active',NULL,$7) RETURNING ${KOLON}`,
      [id, req.user.id, alanlar.title, alanlar.description, alanlar.price, alanlar.category, new Date().toISOString()],
    );
    res.status(201).json(rows[0]);
  });

  // Herkese acik ilan detayi (yalnizca yayindaki ilan, sahibe ait gizli alan yok).
  app.get('/api/listings/:id/public', async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'İlan bulunamadı.' });
    const rows = await query(`SELECT ${KOLON} FROM listings WHERE id = $1 AND status = 'active'`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'İlan bulunamadı.' });
    res.json(rows[0]);
  });

  // Kayit sahibi disindaki her oturum icin 404 (varlik sizdirilmaz).
  app.get('/api/listings/:id', auth, async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'İlan bulunamadı.' });
    const rows = await query(`SELECT ${KOLON} FROM listings WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'İlan bulunamadı.' });
    res.json(rows[0]);
  });

  app.patch('/api/listings/:id', auth, async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'İlan bulunamadı.' });
    const { alanlar, hata } = alanlariOku(req.body, true);
    if (hata) return res.status(400).json({ error: hata });
    const anahtarlar = GUNCELLENEBILIR.filter((k) => alanlar[k] !== undefined);
    if (!anahtarlar.length) return res.status(400).json({ error: 'Güncellenecek alan yok.' });
    const p = anahtarlar.map((k) => alanlar[k]);
    const set = anahtarlar.map((k, i) => `${k} = $${i + 1}`).join(', ');
    p.push(req.params.id, req.user.id);
    const rows = await query(
      `UPDATE listings SET ${set} WHERE id = $${p.length - 1} AND user_id = $${p.length} RETURNING ${KOLON}`, p,
    );
    if (!rows.length) return res.status(404).json({ error: 'İlan bulunamadı.' });
    res.json(rows[0]);
  });

  app.delete('/api/listings/:id', auth, async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'İlan bulunamadı.' });
    const rows = await query('DELETE FROM listings WHERE id = $1 AND user_id = $2 RETURNING id', [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'İlan bulunamadı.' });
    await query('DELETE FROM messages WHERE listing_id = $1', [req.params.id]);
    res.json({ ok: true });
  });

  app.post('/api/messages', auth, async (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const listingId = typeof b.listing_id === 'string' ? b.listing_id : '';
    const content = metin(b.content, 1000);
    if (!UUID.test(listingId) || content.length < 1) return res.status(400).json({ error: 'Geçersiz mesaj.' });
    const [ilan] = await query('SELECT user_id FROM listings WHERE id = $1 AND status = $2', [listingId, 'active']);
    if (!ilan) return res.status(404).json({ error: 'İlan bulunamadı.' });
    if (ilan.user_id === req.user.id) return res.status(400).json({ error: 'Kendi ilanınıza mesaj gönderemezsiniz.' });
    await query('INSERT INTO messages (id, listing_id, sender_id, content, created_at) VALUES ($1,$2,$3,$4,$5)',
      [randomUUID(), listingId, req.user.id, content, new Date().toISOString()]);
    res.status(201).json({ ok: true });
  });
}
