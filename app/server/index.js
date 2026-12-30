import express from 'express';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { kind, query } from './db.js';
import { adres, asildi, guvenlik, sifrele, sifreDogru, sifreEski } from './guvenlik/index.js';
import { engelli, yonetim } from './yonetim/index.js';
import ilanlar from './ilanlar.js';

const { PORT = 5100, FACTORY_ANALYTICS_URL, PROJECT_CODE } = process.env;
const app = express();
guvenlik(app); // rotalardan once kalmali

await query('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, pass TEXT NOT NULL, created_at TEXT)');
await query('CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at TEXT NOT NULL)');
await query("CREATE TABLE IF NOT EXISTS listings (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, description TEXT, price DECIMAL(10, 2), category TEXT, status TEXT DEFAULT 'active', image_url TEXT, created_at TEXT)");
await query('CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, listing_id TEXT NOT NULL, sender_id TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT)');
// await query('CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, created_at TEXT)');

const sha = (s) => createHash('sha256').update(s).digest('hex');

app.use(await yonetim({ query, kind, hashPass: sifrele })); // admin.<site> ve /yonetim/

function limit(req, res, next) {
  const cok = asildi(`giris-ip:${adres(req)}`, 20, 15) || asildi(`giris-hesap:${String(req.body?.email || '').trim().toLowerCase().slice(0, 200)}`, 10, 15);
  return cok ? res.status(429).json({ error: 'Çok fazla deneme, biraz bekleyin.' }) : next();
}
async function session(user) {
  const token = randomBytes(32).toString('hex');
  await query('INSERT INTO sessions VALUES ($1,$2,$3)', [sha(token), user.id, new Date(Date.now() + 7 * 864e5).toISOString()]);
  return { token, user: { email: user.email, name: user.name } };
}
async function auth(req, res, next) {
  const token = (req.get('authorization') || '').replace(/^Bearer /, '');
  const [user] = await query('SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > $2', [sha(token), new Date().toISOString()]);
  if (!user) return res.status(401).json({ error: 'Oturum gerekli' });
  req.user = user; req.tokenHash = sha(token); next();
}

app.get('/api/health', async (_req, res) => {
  try { await query('SELECT 1'); res.json({ ok: true, db: kind }); }
  catch { res.status(503).json({ ok: false, db: kind }); }
});
app.post('/api/register', limit, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').slice(0, 120);
  const pass = String(req.body?.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email) || pass.length < 8 || pass.length > 200 || email.length > 200) return res.status(400).json({ error: 'Geçerli e-posta ve en az 8 karakterli şifre girin.' });
  if ((await query('SELECT id FROM users WHERE email = $1', [email])).length) return res.status(409).json({ error: 'Bu e-posta zaten kayıtlı.' });
  const user = { id: randomUUID(), email, name };
  await query('INSERT INTO users VALUES ($1,$2,$3,$4,$5)', [user.id, email, name, await sifrele(pass), new Date().toISOString()]);
  res.json(await session(user));
});
app.post('/api/login', limit, async (req, res) => {
  const [user] = await query('SELECT * FROM users WHERE email = $1', [String(req.body?.email || '').trim().toLowerCase()]);
  if (!await sifreDogru(req.body?.password, user?.pass)) return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
  if (await engelli(user.id)) return res.status(403).json({ error: 'Hesabınız kapatıldı. Site yönetimiyle görüşün.' });
  if (sifreEski(user.pass)) await query('UPDATE users SET pass = $1 WHERE id = $2', [await sifrele(String(req.body.password)), user.id]);
  res.json(await session(user));
});
app.post('/api/logout', auth, async (req, res) => { await query('DELETE FROM sessions WHERE token_hash = $1', [req.tokenHash]); res.json({ ok: true }); });
app.get('/api/me', auth, (req, res) => res.json({ user: { email: req.user.email, name: req.user.name } }));

ilanlar(app, auth);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Bulunamadı' }));
app.use((req, _res, next) => {
  if (FACTORY_ANALYTICS_URL && req.method === 'GET' && req.path === '/' && !/HealthCheck|HeadlessChrome/.test(req.get('user-agent') || ''))
    fetch(FACTORY_ANALYTICS_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Real-IP': adres(req), 'User-Agent': req.get('user-agent') || '' }, body: JSON.stringify({ project_code: PROJECT_CODE }) }).catch(() => {});
  next();
});
app.use(express.static('dist'));
app.use((_req, res) => res.sendFile('index.html', { root: 'dist' }));
app.use((err, _req, res, _next) => { console.error(err); res.status(err.status || 500).json({ error: 'Sunucu hatası' }); });
app.listen(Number(PORT), '127.0.0.1', () => console.log(`dinleniyor 127.0.0.1:${PORT} (${kind})`));
