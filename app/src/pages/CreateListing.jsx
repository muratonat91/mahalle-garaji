import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export const ilanAlani = 'w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20';
const etiket = 'block text-sm font-medium text-slate-700';

export default function CreateListing() {
  const [formData, setFormData] = useState({ title: '', description: '', price: '', category: '' });
  const [error, setError] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const navigate = useNavigate();
  const degis = (k) => (e) => setFormData({ ...formData, [k]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setYukleniyor(true);
    try {
      await api('listings', 'POST', formData);
      navigate('/my-listings');
    } catch (err) {
      setError(err.message);
    } finally {
      setYukleniyor(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold text-slate-900">İlan Oluştur</h1>
      <form onSubmit={handleSubmit} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className={etiket}>Başlık
          <input type="text" placeholder="Başlık" value={formData.title} onChange={degis('title')} required minLength={3} maxLength={120} className={`mt-1 ${ilanAlani}`} />
        </label>
        <label className={etiket}>Açıklama
          <textarea placeholder="Açıklama" value={formData.description} onChange={degis('description')} required maxLength={2000} rows={4} className={`mt-1 ${ilanAlani}`} />
        </label>
        <label className={etiket}>Fiyat (TL)
          <input type="number" placeholder="Fiyat" value={formData.price} onChange={degis('price')} required min={0} max={1000000000} step="0.01" className={`mt-1 ${ilanAlani}`} />
        </label>
        <label className={etiket}>Kategori
          <input type="text" placeholder="Kategori" value={formData.category} onChange={degis('category')} required maxLength={60} className={`mt-1 ${ilanAlani}`} />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div>
          <button type="submit" disabled={yukleniyor} className="rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:opacity-60">İlanı Yayınla</button>
        </div>
      </form>
    </main>
  );
}
