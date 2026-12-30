import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { api, token } from './api.js';
import Auth from './pages/Auth.jsx';
import Home from './pages/Home.jsx';
import CreateListing from './pages/CreateListing.jsx';
import EditListing from './pages/EditListing.jsx';
import ListingDetail from './pages/ListingDetail.jsx';
import MyListings from './pages/MyListings.jsx';

const navLink = 'shrink-0 text-sm font-medium text-slate-700 hover:text-blue-700';

export default function App() {
  const [user, setUser] = useState(undefined);
  useEffect(() => { token.get() ? api('me').then((r) => setUser(r.user)).catch(() => setUser(null)) : setUser(null); }, []);
  async function logout() { await api('logout', 'POST').catch(() => {}); token.set(''); setUser(null); }
  if (user === undefined) return null;
  const koru = (el) => (user ? el : <Navigate to="/auth" replace />);

  return (
    <BrowserRouter>
      <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-3">
        <Link to="/" className={navLink}>Ana Sayfa</Link>
        {user ? (
          <>
            <Link to="/create" className={navLink}>İlan Oluştur</Link>
            <Link to="/my-listings" className={navLink}>İlanlarım</Link>
            <button type="button" onClick={logout} className="shrink-0 text-sm font-medium text-slate-700 underline hover:text-blue-700">Çıkış</button>
          </>
        ) : (
          <Link to="/auth" className={navLink}>Giriş</Link>
        )}
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/auth" element={<Auth onUser={setUser} />} />
        <Route path="/create" element={koru(<CreateListing />)} />
        <Route path="/edit" element={koru(<EditListing />)} />
        <Route path="/ilan" element={<ListingDetail />} />
        <Route path="/my-listings" element={koru(<MyListings />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
