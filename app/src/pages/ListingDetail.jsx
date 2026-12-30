import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, fiyatYaz } from '../api.js';
import ContactForm from '../components/ContactForm.jsx';

export default function ListingDetail() {
  const [params] = useSearchParams();
  const id = params.get('id') || '';
  const [listing, setListing] = useState(null);
  const [bulunamadi, setBulunamadi] = useState(false);

  useEffect(() => {
    if (!id) { setBulunamadi(true); return; }
    api(`listings/${encodeURIComponent(id)}/public`)
      .then(setListing)
      .catch(() => setBulunamadi(true));
  }, [id]);

  if (bulunamadi) {
    return (
      <main className="mx-auto max-w-xl px-4 py-6">
        <p className="text-slate-700">İlan bulunamadı. <Link to="/" className="text-blue-700 underline">Ana sayfaya dön</Link></p>
      </main>
    );
  }
  if (!listing) return <main className="mx-auto max-w-xl px-4 py-6 text-slate-600">Yükleniyor...</main>;

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      {listing.image_url && <img src={listing.image_url} alt={listing.title} className="mb-4 h-64 w-full rounded-xl object-cover" />}
      <h1 className="break-words text-2xl font-bold text-slate-900">{listing.title}</h1>
      <p className="my-2 break-words text-slate-600">{listing.description}</p>
      <p className="text-xl font-semibold text-blue-700">{fiyatYaz(listing.price)}</p>
      {listing.category && <p className="mt-1 text-sm text-slate-500">{listing.category}</p>}
      <ContactForm listingId={id} />
    </main>
  );
}
