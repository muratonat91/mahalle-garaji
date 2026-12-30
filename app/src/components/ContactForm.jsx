import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, token } from '../api.js';

export default function ContactForm({ listingId }) {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const girisli = !!token.get();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!message.trim()) return;
    setStatus('');
    try {
      await api('messages', 'POST', { listing_id: listingId, content: message });
      setStatus('Mesajınız satıcıya iletildi.');
      setMessage('');
    } catch (err) {
      setStatus(err.message || 'Bir hata oluştu, lütfen tekrar deneyin.');
    }
  }

  if (!girisli) {
    return (
      <p className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
        Satıcıya mesaj göndermek için <Link to="/auth" className="text-blue-700 underline">giriş yapın</Link>.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 border-t border-slate-200 pt-4">
      <h2 className="mb-2 text-lg font-semibold text-slate-900">Satıcıya Mesaj Gönder</h2>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="w-full rounded-md border border-slate-300 p-2 text-sm"
        rows="4"
        maxLength={1000}
        required
        placeholder="Ürün hakkında merak ettiklerinizi sorun..."
      />
      <button type="submit" className="mt-2 rounded-md bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700">Gönder</button>
      {status && <p className="mt-2 text-sm text-slate-700" role="status">{status}</p>}
    </form>
  );
}
