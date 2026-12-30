import { Link } from 'react-router-dom';
import { fiyatYaz } from '../api.js';

export default function ListingCard({ listing, children, linkTo }) {
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      {listing.image_url && (
        <img src={listing.image_url} alt={listing.title} className="h-48 w-full rounded-t-xl object-cover" />
      )}
      <div className="min-w-0 p-4">
        <h3 className="break-words font-semibold text-slate-900">{listing.title}</h3>
        <p className="mt-1 break-words text-sm text-slate-600">{listing.description}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-blue-700">{fiyatYaz(listing.price)}</span>
          {listing.category && (
            <span className="max-w-full truncate rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{listing.category}</span>
          )}
        </div>
        {linkTo && (
          <Link to={linkTo} className="mt-3 inline-block text-sm font-medium text-blue-700 underline">Detayı gör</Link>
        )}
        {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
      </div>
    </article>
  );
}
