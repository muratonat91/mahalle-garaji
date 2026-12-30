# Mahalle Garajı Proje Planı

## Amaç
Bireysel satıcıların ve mahalle esnafının ikinci el eşyalarını kolayca satabileceği, güvenli ve mobil uyumlu bir pazar yeri platformu.

## Ekranlar
1. **Ana Sayfa**: İlan listeleme, kategori filtreleme, arama çubuğu.
2. **İlan Detay**: Ürün görselleri, detaylar, satıcı iletişim formu.
3. **İlan Oluştur/Düzenle**: Form ile ürün ekleme/güncelleme.
4. **İlanlarım**: Kullanıcının kendi ilanlarını yönettiği dashboard.
5. **Giriş/Kayıt**: Güvenli kimlik doğrulama.

## Veri Tabloları (PostgreSQL)
- **profiles**: id, email, name, created_at
- **listings**: id, user_id, title, description, price, category, status, image_url, created_at
- **messages**: id, listing_id, sender_id, content, created_at

## API Uçları (REST/Supabase)
- GET /api/listings (filtreleme ile)
- POST /api/listings (sadece yetkili)
- PATCH /api/listings/:id (sadece yetkili)
- POST /api/messages

## Dosya Düzeni
- /src/components: Paylaşılan UI bileşenleri.
- /src/pages: Rota bileşenleri.
- /src/lib: Supabase ve yardımcı fonksiyonlar.
- /src/hooks: Veri çekme ve state yönetimi.

## Tasarım Kararları
- **Renk Paleti**: Güven veren, temiz bir görünüm için pastel tonlar (Sage Green ana renk, soft gray arka plan).
- **Tipografi**: Okunabilir, modern bir sans-serif (Inter).
- **Düzen**: Mobile-first yaklaşım, kart yapılı listeleme, net CTA butonları.
