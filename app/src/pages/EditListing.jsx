import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { ilanAlani } from './CreateListing.jsx';

const etiket = 'block text-sm font-medium text-slate-700';

export default function EditListing() {
  const [params] = useSearchParams();
  const id = params.get('id') || '';
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ title: '', description: '', price: '', category: '' });
  const [error, setError] = useState('');
  const [hazir, setHazir] = useState(false);
  const degis = (k) => (e) => setFormData({ ...formData, [k]: e.target.value });

  useEffect(() => {
    if (!id) { navigate('/my-listings', { replace: true }); return; }
    api(`listings/${encodeURIComponent(id)}`)
      .then((l) => setFormData({ title: l.title || '', description: l.description || '', price: l.price ?? '', category: l.category || '' }))
      .catch((e) => setError(e.message))
      .finally(() => setHazir(true));
  }, [id, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api(`listings/${encodeURIComponent(id)}`, 'PATCH', formData);
      navigate('/my-listings');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold text-slate-900">İlanı Düzenle</h1>
      {!hazir ? <p className="text-slate-600">Yükleniyor...</p> : (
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
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white hover:bg-blue-800">Kaydet</button>
            <button type="button" onClick={() => navigate('/my-listings')} className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50">Vazgeç</button>
          </div>
        </form>
      )}
    </main>
  );
}
