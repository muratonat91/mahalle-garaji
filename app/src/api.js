// Onizleme cercevesinde localStorage kapali olabilir; bellekte tutmaya duser.
let memory = '';
export const token = {
  get() { try { return localStorage.getItem('token') || memory; } catch { return memory; } },
  set(v) { memory = v; try { v ? localStorage.setItem('token', v) : localStorage.removeItem('token'); } catch { /* bellek yeterli */ } },
};
export async function api(path, method = 'GET', body) {
  const r = await fetch(new URL(`api/${path}`, document.baseURI).toString(), {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token.get()}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'İstek başarısız'), { status: r.status });
  return data;
}
export const fiyatYaz = (v) => {
  const n = Number(v);
  return (Number.isFinite(n) ? n : 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
};
