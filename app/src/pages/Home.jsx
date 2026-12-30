import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ListingCard from '../components/ListingCard.jsx';

const KATEGORILER = ['', 'Elektronik', 'Mobilya', 'Giyim', 'Spor', 'Kitap', 'Ev', 'Bisiklet', 'Diğer'];
const alan = 'w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-700';

export default function Home() {
  const [listings, setListings] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let iptal = false;
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (category) p.set('category', category);
    const qs = p.toString();
    setYukleniyor(true);
    api('listings' + (qs ? `?${qs}` : ''))
      .then((r) => { if (!iptal) setListings(Array.isArray(r) ? r : []); })
      .catch(() => { if (!iptal) setListings([]); })
      .finally(() => { if (!iptal) setYukleniyor(false); });
    return () => { iptal = true; };
  }, [q, category]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="text-2xl font-bold text-slate-900">İlanlar</h1>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="İlan ara" className={alan} aria-label="İlan ara" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${alan} sm:w-48`} aria-label="Kategori">
          {KATEGORILER.map((k) => <option key={k} value={k}>{k || 'Tüm kategoriler'}</option>)}
        </select>
      </div>
      {yukleniyor ? (
        <p className="mt-6 text-slate-600">Yükleniyor...</p>
      ) : listings.length === 0 ? (
        <p className="mt-6 text-slate-600">Henüz ilan yok.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => <ListingCard key={l.id} listing={l} linkTo={`/ilan?id=${encodeURIComponent(l.id)}`} />)}
        </div>
      )}
    </main>
  );
}
