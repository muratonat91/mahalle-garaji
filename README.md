# Mahalle Garajı

Kullanılmayan eşyaların ilanla satıldığı ikinci el pazar yeri.

![İlanlar](ekran.png)

| | |
| --- | --- |
| Canlı adres | https://mahalle-garaji.87-192-37-55.sslip.io/ |
| Tür | Uygulama (üyelik ve veritabanı var) |
| Kod | PRJ-005 |

## Neler var

- İlan arama ve kategoriye göre süzme
- İlan ekleme, düzenleme ve yayından kaldırma
- Üyenin kendi ilanlarını yönettiği "İlanlarım" sayfası
- İlan üzerinden satıcıya mesaj gönderme
- Yönetim paneli

## Klasörler

- `app/src/pages`: ekranlar (React, Tailwind)
- `app/server`: sunucu (Express)
- `app/server/yonetim`: yönetim paneli
- `docs`: ilk istek ve proje planı

## Bilgisayarda çalıştırma

```
cd app
npm install
npm run build
npm start
```

PostgreSQL adresi (`DATABASE_URL`) verilmezse kendi küçük SQLite dosyasıyla açılır (Node 22 veya üstü gerekir). Adres: http://localhost:5100

## Notlar

- İlanlara henüz fotoğraf eklenemiyor.
- Yayındaki ilanlar deneme kayıtlarıdır.
