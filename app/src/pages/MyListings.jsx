import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ListingCard from '../components/ListingCard.jsx';

const btn = 'rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50';

export default function MyListings() {
  const [listings, setListings] = useState([]);
  const [error, setError] = useState('');
  const [hazir, setHazir] = useState(false);

  useEffect(() => {
    api('listings?mine=true')
      .then((r) => setListings(Array.isArray(r) ? r : []))
      .catch((e) => setError(e.message))
      .finally(() => setHazir(true));
  }, []);

  async function sil(id) {
    setError('');
    try {
      await api(`listings/${encodeURIComponent(id)}`, 'DELETE');
      setListings((l) => l.filter((x) => x.id !== id));
    } catch (e) { setError(e.message); }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="text-2xl font-bold text-slate-900">İlanlarım</h1>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {hazir && listings.length === 0 && (
        <p className="mt-6 text-slate-600">Henüz ilanınız yok. <Link to="/create" className="text-blue-700 underline">Yeni ilan oluşturun.</Link></p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {listings.map((l) => (
          <ListingCard key={l.id} listing={l}>
            <Link to={`/edit?id=${encodeURIComponent(l.id)}`} className={btn}>Düzenle</Link>
            <button type="button" onClick={() => sil(l.id)} className={`${btn} text-red-700`}>Sil</button>
          </ListingCard>
        ))}
      </div>
    </main>
  );
}
