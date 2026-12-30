import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, token } from '../api.js';

const name = 'Mahalle Garajı';
const field = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20';
const primary = 'rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:opacity-60';

export default function Auth({ onUser }) {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const r = await api(mode, 'POST', Object.fromEntries(new FormData(e.currentTarget)));
      token.set(r.token);
      onUser(r.user);
      navigate('/');
    } catch (err) { setError(err.message); }
  }
  const login = mode === 'login';
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4 text-slate-900">
      <form onSubmit={submit} className="grid w-full max-w-sm gap-4 rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">{name}</h1>
        <p className="text-slate-600">{login ? 'Hesabınıza giriş yapın.' : 'Yeni hesap oluşturun.'}</p>
        {!login && <label className="text-sm font-medium">Ad<input name="name" required autoComplete="name" className={field} /></label>}
        <label className="text-sm font-medium">E-posta<input name="email" type="email" required autoComplete="email" className={field} /></label>
        <label className="text-sm font-medium">Şifre<input name="password" type="password" minLength={8} required autoComplete={login ? 'current-password' : 'new-password'} className={field} /></label>
        <p role="alert" className="text-sm text-red-700">{error}</p>
        <button className={primary}>{login ? 'Giriş yap' : 'Kayıt ol'}</button>
        <button type="button" onClick={() => setMode(login ? 'register' : 'login')} className="text-sm text-blue-700 underline">{login ? 'Hesabım yok, kayıt ol' : 'Zaten hesabım var'}</button>
      </form>
    </main>
  );
}
