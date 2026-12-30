'use strict';
/*
 * Mahalle Garajı — gerçek müşteri senaryoları (Playwright / CommonJS).
 * Her şey arayüzden yapılır. Doğrudan API çağrısı yalnızca "ikinci kullanıcı
 * veri izolasyonu" senaryosunda, ikinci kullanıcının jetonuyla denenir.
 */
const { chromium } = require('playwright');

const RAW = process.env.BASE_URL || 'http://127.0.0.1:5292/';
const BASE = RAW.endsWith('/') ? RAW : RAW + '/';
const U = (p) => new URL(p, BASE).toString();

const RUN = Date.now().toString(36);
const USER_A = { name: 'Ayşe Kaya', email: `ayse.${RUN}@test.local`, password: 'Sifre12345' };
const USER_B = { name: 'Mehmet Demir', email: `mehmet.${RUN}@test.local`, password: 'Sifre54321' };
const USER_C = { name: 'Zeynep Arslan', email: `zeynep.${RUN}@test.local`, password: 'Sifre67890' };
const ILAN = { title: `Dağ bisikleti ${RUN}`, desc: 'Az kullanılmış, 21 vitesli dağ bisikleti.', price: '2500', cat: 'Spor' };
const ILAN2 = { title: `Şehir bisikleti ${RUN}`, price: '2100' };

// Senaryolar arası durum
const S = { tokenA: '', listingId: '', created: false, edited: false, deleted: false };

// ------------------------------------------------------------------ yardımcılar
function bad(detail) {
  const e = new Error(detail);
  e.bad = true;
  throw e;
}
function oneLine(t, n = 220) {
  return String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
}
async function test(name, fn) {
  try {
    const detail = await fn();
    console.log('TEST ' + JSON.stringify({ name, ok: true, detail: detail || '' }));
  } catch (e) {
    const detail = e && e.bad
      ? e.message
      : 'Beklenmeyen hata: ' + oneLine(String((e && e.message) || e), 260);
    console.log('TEST ' + JSON.stringify({ name, ok: false, detail }));
  }
}
async function see(locator, what, timeout = 8000) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout });
    return locator.first();
  } catch {
    bad(`Ekranda "${what}" görünmüyor.`);
  }
}
async function visible(locator, timeout = 4000) {
  return locator.first().waitFor({ state: 'visible', timeout }).then(() => true).catch(() => false);
}
function trackDialogs(page) {
  const state = { list: [] };
  page.on('dialog', async (d) => {
    state.list.push({ type: d.type(), message: d.message() });
    try {
      if (d.type() === 'confirm') await d.accept();
      else await d.dismiss();
    } catch { /* pencere kapanmış olabilir */ }
  });
  return state;
}
async function readToken(page) {
  return (await page.evaluate(() => { try { return localStorage.getItem('token') || ''; } catch { return ''; } })) || '';
}
// Beklenen 4xx yanıtının tarayıcı konsol satırı sayılmaz.
function isExpected4xx(text) {
  return /Failed to load resource/i.test(text || '') && /\b4\d\d\b/.test(text || '');
}
function cardOf(page, title) {
  return page
    .getByRole('heading', { name: title, exact: true })
    .first()
    .locator('xpath=ancestor::*[self::div or self::article or self::li][.//button or .//a][1]');
}
async function apiFetch(method, path, token, body) {
  const r = await fetch(U(path), {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  return { status: r.status, text };
}
// Arayüzün kendi yaptığı liste yanıtlarından ilan kimliğini çıkarır (ilan kartında id yok).
function findListingId(responses, title) {
  for (let i = responses.length - 1; i >= 0; i--) {
    const b = responses[i].body;
    const arr = Array.isArray(b) ? b
      : (b && Array.isArray(b.listings) ? b.listings
        : (b && Array.isArray(b.items) ? b.items : null));
    if (!arr) continue;
    const hit = arr.find((x) => x && x.title === title && x.id);
    if (hit) return String(hit.id);
  }
  return '';
}

async function uiRegister(page, user) {
  await page.goto(U('auth'));
  const form = page.locator('form').first();
  await see(form, 'giriş/kayıt formu');
  const toggle = form.locator('button[type="button"]').first();
  const tText = oneLine(await toggle.textContent({ timeout: 2000 }).catch(() => ''));
  if (/kayıt ol/i.test(tText)) await toggle.click();
  await see(page.getByLabel('Ad', { exact: true }), 'kayıt formunda "Ad" alanı');
  await page.getByLabel('Ad', { exact: true }).fill(user.name);
  await page.getByLabel('E-posta').fill(user.email);
  await page.getByLabel('Şifre').fill(user.password);
  await page.getByRole('button', { name: 'Kayıt ol', exact: true }).click();
}

async function uiLogin(page, user) {
  await page.goto(U('auth'));
  const form = page.locator('form').first();
  await see(form, 'giriş formu');
  const toggle = form.locator('button[type="button"]').first();
  const tText = oneLine(await toggle.textContent({ timeout: 2000 }).catch(() => ''));
  if (/zaten hesabım/i.test(tText)) await toggle.click();
  await page.getByLabel('E-posta').fill(user.email);
  await page.getByLabel('Şifre').fill(user.password);
  await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
}

// Giriş/kayıt sonrası ya oturum açılır (üst menüde Çıkış) ya da formda uyarı çıkar.
async function authOutcome(page, timeout = 8000) {
  const logoutBtn = page.locator('nav').getByRole('button', { name: 'Çıkış' });
  const okWait = logoutBtn.waitFor({ state: 'visible', timeout }).then(() => 'ok').catch(() => 'timeout');
  const errWait = page.waitForFunction(() => {
    const el = document.querySelector('[role="alert"]');
    return !!(el && el.textContent.trim());
  }, null, { timeout }).then(() => 'err').catch(() => 'timeout');
  const kind = await Promise.race([okWait, errWait]);
  if (kind === 'ok') return { ok: true, error: '', timedOut: false };
  const msg = oneLine(await page.locator('[role="alert"]').first().textContent().catch(() => ''));
  return { ok: false, error: msg, timedOut: kind === 'timeout' };
}

async function fillListingForm(page, data) {
  await see(page.getByPlaceholder('Başlık'), 'ilan oluşturma formunda "Başlık" alanı');
  await page.getByPlaceholder('Başlık').fill(data.title);
  await see(page.getByPlaceholder('Açıklama'), 'ilan oluşturma formunda "Açıklama" alanı');
  await page.getByPlaceholder('Açıklama').fill(data.desc);
  await see(page.getByPlaceholder('Fiyat'), 'ilan oluşturma formunda "Fiyat" alanı');
  await page.getByPlaceholder('Fiyat').fill(data.price);
  await see(page.getByPlaceholder('Kategori'), 'ilan oluşturma formunda "Kategori" alanı');
  await page.getByPlaceholder('Kategori').fill(data.cat);
}

// Tıklama sonrası ya adres değişir ya da pencere (alert) açılır.
async function submitAndWait(page, dlg, clickFn, urlRe, timeout = 6000) {
  const waiters = [
    page.waitForURL(urlRe, { timeout }).then(() => 'url').catch(() => 'timeout'),
    page.waitForEvent('dialog', { timeout }).then(() => 'dialog').catch(() => 'timeout'),
  ];
  const before = dlg.list.length;
  await clickFn();
  const kind = await Promise.race(waiters);
  const dialog = dlg.list.length > before ? dlg.list[dlg.list.length - 1] : null;
  return { kind, dialog, url: page.url() };
}

// ------------------------------------------------------------------ senaryolar
(async () => {
  const browser = await chromium.launch();
  try {
    const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    ctxA.setDefaultTimeout(8000);
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(8000);
    const dlgA = trackDialogs(pageA);

    // İlan kimliğini yalnızca arayüzün kendi çağırdığı yanıtlardan okuyoruz.
    const listResponses = [];
    pageA.on('response', async (r) => {
      if (!/\/api\/listings(\?|$|\/)/.test(r.url())) return;
      let body = null;
      try { body = await r.json(); } catch { /* JSON değilse boş kalır */ }
      listResponses.push({ url: r.url(), status: r.status(), body });
    });

    const ctxL = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    ctxL.setDefaultTimeout(8000);
    const pageL = await ctxL.newPage();
    pageL.setDefaultTimeout(8000);

    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    ctxB.setDefaultTimeout(8000);
    const pageB = await ctxB.newPage();
    pageB.setDefaultTimeout(8000);

    const ctxF = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    ctxF.setDefaultTimeout(8000);
    const pageF = await ctxF.newPage();
    pageF.setDefaultTimeout(8000);
    const dlgF = trackDialogs(pageF);

    await test('Ana sayfa açılıyor', async () => {
      await pageA.goto(BASE);
      await see(pageA.locator('nav'), 'üst menü');
      await see(pageA.getByRole('heading', { name: 'İlanlar', exact: true }), 'ana sayfadaki "İlanlar" başlığı');
      return '';
    });

    await test('Kayıt olma', async () => {
      await uiRegister(pageA, USER_A);
      const r = await authOutcome(pageA);
      if (!r.ok) {
        bad(r.timedOut
          ? 'Kayıt formu gönderildi ama ne oturum açıldı ne de bir uyarı gösterildi.'
          : `Kayıt sonrası oturum açılmadı; formda görünen mesaj: "${r.error}"`);
      }
      S.tokenA = await readToken(pageA);
      return '';
    });

    await test('Hatalı giriş reddediliyor', async () => {
      await pageL.goto(U('auth'));
      await see(pageL.getByRole('button', { name: 'Giriş yap', exact: true }), '"Giriş yap" düğmesi');
      await pageL.getByLabel('E-posta').fill(USER_A.email);
      await pageL.getByLabel('Şifre').fill('YanlisSifre999');
      await pageL.getByRole('button', { name: 'Giriş yap', exact: true }).click();
      const r = await authOutcome(pageL, 6000);
      if (r.ok) bad('Yanlış şifreyle giriş yapıldı; uygulama oturum açtı.');
      if (!r.error) bad('Yanlış şifreyle giriş denemesinde hiçbir uyarı mesajı gösterilmedi.');
      return '';
    });

    await test('Giriş yapma', async () => {
      await pageL.getByLabel('E-posta').fill(USER_A.email);
      await pageL.getByLabel('Şifre').fill(USER_A.password);
      await pageL.getByRole('button', { name: 'Giriş yap', exact: true }).click();
      const r = await authOutcome(pageL);
      if (!r.ok) {
        bad(r.timedOut
          ? 'Doğru şifreyle girişte ne oturum açıldı ne de uyarı gösterildi.'
          : `Doğru şifreyle giriş yapılamadı; formda görünen mesaj: "${r.error}"`);
      }
      if (!S.tokenA) S.tokenA = await readToken(pageL);
      return '';
    });

    await test('İlan ekleme', async () => {
      if (!S.tokenA) bad('Önceki adımda giriş yapılamadığı için ilan eklenemedi.');
      await pageA.locator('nav').getByRole('link', { name: 'İlan Oluştur' }).click();
      await see(pageA.getByRole('heading', { name: 'İlan Oluştur', exact: true }), '"İlan Oluştur" sayfası');
      await fillListingForm(pageA, ILAN);
      const res = await submitAndWait(pageA, dlgA, () => pageA.getByRole('button', { name: 'İlanı Yayınla' }).click(), /\/my-listings/);
      if (res.kind === 'dialog') {
        bad(`"İlanı Yayınla"ya basınca hata penceresi çıktı: "${res.dialog ? res.dialog.message : ''}" ve ilan eklenmedi.`);
      }
      if (res.kind !== 'url') bad(`"İlanı Yayınla"ya basınca işlem tamamlanmadı (adres: ${oneLine(res.url, 120)}).`);
      if (!(await visible(pageA.getByRole('heading', { name: ILAN.title, exact: true }), 5000))) {
        bad(`İlan yayınlandıktan sonra "${ILAN.title}" başlığı İlanlarım listesinde görünmüyor.`);
      }
      S.created = true;
      S.listingId = findListingId(listResponses, ILAN.title);
      await pageA.locator('nav').getByRole('link', { name: 'Ana Sayfa' }).click();
      await see(pageA.getByRole('heading', { name: 'İlanlar', exact: true }), 'ana sayfa başlığı');
      if (!(await visible(pageA.getByRole('heading', { name: ILAN.title, exact: true }), 5000))) {
        bad(`"${ILAN.title}" ilanı eklendi ama ana sayfadaki ilan listesinde görünmüyor.`);
      }
      return '';
    });

    await test('İlan düzenleme', async () => {
      if (!S.created) bad('Düzenlenecek ilan oluşturulamadığı için düzenleme denenemedi.');
      await pageA.locator('nav').getByRole('link', { name: 'İlanlarım' }).click();
      await see(pageA.getByRole('heading', { name: 'İlanlarım', exact: true }), '"İlanlarım" sayfası');
      const card = cardOf(pageA, ILAN.title);
      await see(card, `İlanlarım'da "${ILAN.title}" ilan kartı`);
      const editBtn = card.locator('button, a').filter({ hasText: /düzenle/i }).first();
      if (!(await editBtn.count())) {
        bad(`İlan kartında "Düzenle" düğmesi yok. Kartta görünenler: "${oneLine(await card.innerText())}"`);
      }
      await editBtn.click();
      const titleInput = pageA.getByPlaceholder('Başlık');
      await see(titleInput, 'düzenleme formundaki "Başlık" alanı');
      const prefilled = await titleInput.inputValue();
      if (prefilled !== ILAN.title) {
        bad(`Düzenleme formu mevcut başlıkla dolmadı; "Başlık" alanında "${oneLine(prefilled, 80)}" yazıyor.`);
      }
      await titleInput.fill(ILAN2.title);
      await pageA.getByPlaceholder('Fiyat').fill(ILAN2.price);
      const saveBtn = pageA.getByRole('button', { name: /kaydet|güncelle/i }).first();
      await see(saveBtn, '"Kaydet"/"Güncelle" düğmesi');
      const res = await submitAndWait(pageA, dlgA, () => saveBtn.click(), /\/my-listings/);
      if (res.kind === 'dialog') bad(`"Kaydet"e basınca hata penceresi çıktı: "${res.dialog ? res.dialog.message : ''}".`);
      if (!(await visible(pageA.getByRole('heading', { name: ILAN2.title, exact: true }), 5000))) {
        bad(`Düzenleme kaydedilmedi; İlanlarım listesinde "${ILAN2.title}" başlığı görünmüyor.`);
      }
      S.edited = true;
      return '';
    });

    await test('Yenilemede veri korunuyor', async () => {
      if (!S.tokenA) bad('Oturum açılamadığı için yenileme sonrası veri denenemedi.');
      await pageA.goto(U('my-listings'));
      await see(pageA.getByRole('heading', { name: 'İlanlarım', exact: true }), '"İlanlarım" başlığı');
      await pageA.reload();
      await see(pageA.locator('nav').getByRole('button', { name: 'Çıkış' }), 'yenilemeden sonra üst menüde oturum ("Çıkış")');
      if (!S.created) {
        bad(`Sayfa yenilendi; oturum korunuyor ama ilan eklenemediği için listede gösterilecek veri yok. Sayfada görünen: "${oneLine(await pageA.locator('#root').innerText())}"`);
      }
      const expected = S.edited ? ILAN2.title : ILAN.title;
      await see(pageA.getByRole('heading', { name: expected, exact: true }), `yenilemeden sonra "${expected}" ilanı`);
      return '';
    });

    await test('İlan silme', async () => {
      if (!S.created) bad('Silinecek ilan oluşturulamadığı için silme denenemedi.');
      const target = S.edited ? ILAN2.title : ILAN.title;
      await pageA.goto(U('my-listings'));
      await see(pageA.getByRole('heading', { name: 'İlanlarım', exact: true }), '"İlanlarım" başlığı');
      const card = cardOf(pageA, target);
      await see(card, `İlanlarım'da "${target}" ilan kartı`);
      const delBtn = card.locator('button, a').filter({ hasText: /sil|kaldır/i }).first();
      if (!(await delBtn.count())) {
        bad(`İlan kartında "Sil" düğmesi yok. Kartta görünenler: "${oneLine(await card.innerText())}"`);
      }
      const nDialogs = dlgA.list.length;
      await delBtn.click();
      const gone = await pageA.getByRole('heading', { name: target, exact: true }).first()
        .waitFor({ state: 'detached', timeout: 6000 }).then(() => true).catch(() => false);
      if (!gone) {
        const after = dlgA.list.length > nDialogs ? ` (pencere: "${dlgA.list[dlgA.list.length - 1].message}")` : '';
        bad(`"Sil"e basıldı ama "${target}" ilanı listede kalmaya devam etti${after}.`);
      }
      await pageA.reload();
      await see(pageA.getByRole('heading', { name: 'İlanlarım', exact: true }), '"İlanlarım" başlığı');
      if (await visible(pageA.getByRole('heading', { name: target, exact: true }), 1500)) {
        bad(`Silinen "${target}" ilanı sayfa yenilenince yeniden göründü.`);
      }
      S.deleted = true;
      return '';
    });

    await test('Boş ve hatalı form doğrulaması', async () => {
      await pageA.goto(U('create'));
      await see(pageA.getByRole('heading', { name: 'İlan Oluştur', exact: true }), '"İlan Oluştur" sayfası');
      const nDialog = dlgA.list.length;
      const beforePath = new URL(pageA.url()).pathname;
      await pageA.getByRole('button', { name: 'İlanı Yayınla' }).click();
      await pageA.waitForTimeout(400);
      if (dlgA.list.length > nDialog) {
        bad(`Boş ilan formu gönderildi ve hata penceresi çıktı: "${dlgA.list[dlgA.list.length - 1].message}".`);
      }
      if (new URL(pageA.url()).pathname !== beforePath) {
        bad(`Boş ilan formu gönderilince sayfa değişti (${oneLine(pageA.url(), 120)}).`);
      }
      const invalidCount = await pageA.evaluate(() => document.querySelectorAll('form :invalid').length);
      if (invalidCount === 0) bad('Boş form gönderimi engellenmedi ve hiçbir alan geçersiz olarak işaretlenmedi.');

      // 3 karakterlik şifreyle kayıt reddedilmeli.
      await pageF.goto(U('auth'));
      const formF = pageF.locator('form').first();
      await see(formF, 'giriş formu');
      await formF.locator('button[type="button"]').first().click();
      await pageF.getByLabel('Ad', { exact: true }).fill('Kısa Şifre');
      await pageF.getByLabel('E-posta').fill(`kisa.${RUN}@test.local`);
      await pageF.getByLabel('Şifre').fill('123');
      const nF = dlgF.list.length;
      await pageF.getByRole('button', { name: 'Kayıt ol', exact: true }).click();
      await pageF.waitForTimeout(400);
      const loggedInF = await visible(pageF.locator('nav').getByRole('button', { name: 'Çıkış' }), 500);
      const errF = oneLine(await pageF.locator('[role="alert"]').first().textContent().catch(() => ''));
      const popupF = dlgF.list.length > nF ? dlgF.list[dlgF.list.length - 1].message : '';
      if (loggedInF || popupF || errF) {
        bad(`3 karakterlik şifreyle kayıt denemesi reddedilmedi (${loggedInF ? 'oturum açıldı' : (errF ? `uyarı: "${errF}"` : `pencere: "${popupF}"`)}).`);
      }
      return '';
    });

    await test('Çıkış yapma', async () => {
      if (!S.tokenA) bad('Giriş yapılamadığı için çıkış denenemedi.');
      await pageA.goto(BASE);
      const logoutBtn = pageA.locator('nav').getByRole('button', { name: 'Çıkış' });
      await see(logoutBtn, 'üst menüde "Çıkış" düğmesi');
      await logoutBtn.click();
      await see(pageA.locator('nav').getByRole('link', { name: 'Giriş' }), 'çıkıştan sonra üst menüde "Giriş" bağlantısı');
      await pageA.reload();
      if (await visible(pageA.locator('nav').getByRole('button', { name: 'Çıkış' }), 2000)) {
        bad('Çıkış yapıldıktan sonra sayfa yenilenince oturum yine açık görünüyor.');
      }
      return '';
    });

    await test('İkinci kullanıcı veri izolasyonu', async () => {
      await uiRegister(pageB, USER_B);
      const rb = await authOutcome(pageB);
      if (!rb.ok) bad(`İkinci kullanıcı kayıt olamadı: "${rb.error || 'uyarı yok'}"`);
      const tokenB = await readToken(pageB);
      if (!tokenB) bad('İkinci kullanıcı için oturum jetonu bulunamadı.');

      const respWaiter = pageB.waitForResponse((r) => /\/api\/listings(\?|$|\/)/.test(r.url()), { timeout: 5000 }).catch(() => null);
      await pageB.locator('nav').getByRole('link', { name: 'İlanlarım' }).click();
      await see(pageB.getByRole('heading', { name: 'İlanlarım', exact: true }), 'ikinci kullanıcının "İlanlarım" sayfası');
      await respWaiter;
      await pageB.waitForTimeout(300);

      let targetTitle = S.edited ? ILAN2.title : ILAN.title;
      if (S.created && (await visible(pageB.getByRole('heading', { name: targetTitle, exact: true }), 500))) {
        bad(`İkinci kullanıcı, birinci kullanıcının "${targetTitle}" ilanını "İlanlarım" listesinde görüyor.`);
      }
      if (!S.created || !S.listingId) {
        bad('Birinci kullanıcının ilanı oluşmadığı için ikinci kullanıcının jetonuyla kayda GET/PATCH/DELETE denemesi yapılamadı (ilan kimliği yok).');
      }
      // "İlan silme" senaryosu önceki ilanı sildi; izolasyon denemesi için birinci
      // kullanıcı arayüzden yeni bir ilan oluşturur ve kimliğini kendi yanıtlarından okuruz.
      if (S.deleted) {
        const fresh = { ...ILAN, title: `İzolasyon bisikleti ${RUN}` };
        await uiLogin(pageA, USER_A);
        const la = await authOutcome(pageA);
        if (!la.ok) bad(`Birinci kullanıcı yeniden giriş yapamadı: "${la.error || 'uyarı yok'}"`);
        await pageA.locator('nav').getByRole('link', { name: 'İlan Oluştur' }).click();
        await see(pageA.getByRole('heading', { name: 'İlan Oluştur', exact: true }), '"İlan Oluştur" sayfası');
        await fillListingForm(pageA, fresh);
        const res = await submitAndWait(pageA, dlgA, () => pageA.getByRole('button', { name: 'İlanı Yayınla' }).click(), /\/my-listings/);
        if (res.kind !== 'url') bad(`İzolasyon için ilan oluşturulamadı: "${res.dialog ? res.dialog.message : oneLine(res.url, 120)}".`);
        await see(pageA.getByRole('heading', { name: fresh.title, exact: true }), 'yeni ilanın İlanlarım listesinde görünmesi');
        const freshId = findListingId(listResponses, fresh.title);
        if (!freshId) bad('Yeni oluşturulan ilanın kimliği arayüz yanıtlarından okunamadı.');
        S.listingId = freshId;
        targetTitle = fresh.title;
      }

      const path = `api/listings/${encodeURIComponent(S.listingId)}`;
      const g = await apiFetch('GET', path, tokenB);
      if (g.status === 200 && g.text.includes(targetTitle)) {
        bad(`İkinci kullanıcının jetonu birinci kullanıcının ilanını GET ile okuyabildi (HTTP ${g.status}).`);
      }
      const pa = await apiFetch('PATCH', path, tokenB, { title: 'Ele geçirildi', price: '1' });
      const de = await apiFetch('DELETE', path, tokenB);
      if ((pa.status >= 200 && pa.status < 300) || (de.status >= 200 && de.status < 300)) {
        bad(`İkinci kullanıcının jetonuyla PATCH/DELETE başarılı oldu (PATCH HTTP ${pa.status}, DELETE HTTP ${de.status}).`);
      }
      // S.tokenA 'Çıkış yapma' senaryosunda sunucuda geçersiz kılındı (doğru davranış).
      // Birinci kullanıcının hâlâ açık oturumunun (pageL) jetonuyla sahiplik doğrulanır.
      let tokenA = await readToken(pageL);
      if (!tokenA) {
        await pageL.goto(U('auth'));
        await see(pageL.getByLabel('E-posta'), 'giriş formunda "E-posta" alanı');
        await pageL.getByLabel('E-posta').fill(USER_A.email);
        await pageL.getByLabel('Şifre').fill(USER_A.password);
        await pageL.getByRole('button', { name: 'Giriş yap', exact: true }).click();
        const ra = await authOutcome(pageL);
        if (!ra.ok) bad(`Birinci kullanıcı yeniden giriş yapamadı: "${ra.error || 'uyarı yok'}"`);
        tokenA = await readToken(pageL);
      }
      const own = await apiFetch('GET', path, tokenA);
      if (own.status !== 200 || !own.text.includes(targetTitle)) {
        bad(`İkinci kullanıcının PATCH/DELETE denemesinden sonra birinci kullanıcının ilanı değişti ya da okunamadı (kendi GET HTTP ${own.status}, PATCH HTTP ${pa.status}, DELETE HTTP ${de.status}).`);
      }
      return '';
    });

    await test('390px mobil taşma ve konsol hatası', async () => {
      const ctxM = await browser.newContext({ viewport: { width: 390, height: 844 } });
      ctxM.setDefaultTimeout(8000);
      const pageM = await ctxM.newPage();
      pageM.setDefaultTimeout(8000);
      trackDialogs(pageM);
      const errs = [];
      pageM.on('console', (m) => {
        if (m.type() !== 'error') return;
        const t = m.text();
        if (isExpected4xx(t)) return;
        errs.push(oneLine(t.split('\n')[0], 180));
      });
      pageM.on('pageerror', (e) => errs.push('Sayfa betiği hatası: ' + oneLine(e.message, 180)));

      const overflows = [];
      const checkWidth = async (where) => {
        const w = await pageM.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          body: document.body ? document.body.scrollWidth : 0,
          win: window.innerWidth,
        }));
        if (w.doc > w.win + 1 || w.body > w.win + 1) {
          overflows.push(`${where}: içerik ${Math.max(w.doc, w.body)}px, ekran ${w.win}px`);
        }
      };

      await pageM.goto(BASE);
      await see(pageM.getByRole('heading', { name: 'İlanlar', exact: true }), 'ana sayfa başlığı');
      await checkWidth('Ana sayfa');

      await pageM.goto(U('auth'));
      await see(pageM.locator('form').first(), 'giriş/kayıt formu');
      await checkWidth('Giriş/Kayıt');

      await uiRegister(pageM, USER_C);
      const rm = await authOutcome(pageM);
      if (!rm.ok) bad(`Telefonda kayıt olunamadı: "${rm.error || 'uyarı yok'}"`);

      await pageM.goto(U('create'));
      await see(pageM.getByRole('heading', { name: 'İlan Oluştur', exact: true }), '"İlan Oluştur" sayfası');
      await checkWidth('İlan Oluştur');

      await pageM.goto(U('my-listings'));
      await see(pageM.getByRole('heading', { name: 'İlanlarım', exact: true }), '"İlanlarım" sayfası');
      await pageM.waitForTimeout(400);
      await checkWidth('İlanlarım');

      const issues = [];
      if (overflows.length) issues.push('yatay taşma: ' + overflows.join(' | '));
      if (errs.length) issues.push('konsol hatası: ' + errs.slice(0, 3).join(' | '));
      await ctxM.close();
      if (issues.length) bad(issues.join(' ; '));
      return '';
    });
  } finally {
    await browser.close().catch(() => {});
  }
})().catch((e) => {
  console.log('TEST ' + JSON.stringify({ name: 'Betik çalışma hatası', ok: false, detail: oneLine((e && e.stack) || e, 400) }));
  process.exitCode = 1;
});
