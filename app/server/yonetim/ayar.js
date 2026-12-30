// Yonetim panelinin projeye ozel ayarlari. Tablolar veritabanindan kendiliginden bulunur; burada yalnizca adlandirma ve ek kart/rapor/islem yazilir.
export default {
  kullaniciTablosu: 'users',
  gizli: [],                    // panelde hic gorunmeyecek tablolar
  saltOkunur: ['sessions'],     // yalnizca izlenen tablolar
  baglar: { sender_id: 'users' }, // adi <tekil>_id kuralina uymayan baglar
  tablolar: { users: 'Kullanıcılar', sessions: 'Oturumlar', tasks: 'Görevler', messages: 'Mesajlar', customers: 'Müşteriler', appointments: 'Randevular', products: 'Ürünler', orders: 'Siparişler', payments: 'Ödemeler', subscriptions: 'Abonelikler', plans: 'Planlar', categories: 'Kategoriler', listings: 'İlanlar', favorites: 'Favoriler', reviews: 'Yorumlar', posts: 'Yazılar', comments: 'Yorumlar', invoices: 'Faturalar', settings: 'Ayarlar', notifications: 'Bildirimler', teams: 'Ekipler', members: 'Üyeler', projects: 'Projeler', files: 'Dosyalar', images: 'Görseller', bookings: 'Rezervasyonlar', services: 'Hizmetler' },
  sutunlar: { id: 'No', content: 'Mesaj', listing_id: 'İlan', sender_id: 'Gönderen', user_id: 'Kullanıcı', email: 'E-posta', name: 'Ad', full_name: 'Ad soyad', title: 'Başlık', phone: 'Telefon', message: 'Mesaj', note: 'Not', status: 'Durum', role: 'Rol', done: 'Tamamlandı', active: 'Etkin', price: 'Fiyat', amount: 'Tutar', total: 'Toplam', quantity: 'Adet', stock: 'Stok', description: 'Açıklama', category: 'Kategori', category_id: 'Kategori', type: 'Tür', city: 'Şehir', address: 'Adres', plan: 'Plan', plan_id: 'Plan', customer_id: 'Müşteri', product_id: 'Ürün', order_id: 'Sipariş', service: 'Hizmet', service_id: 'Hizmet', appt_date: 'Tarih', appt_time: 'Saat', date: 'Tarih', time: 'Saat', starts_at: 'Başlangıç', ends_at: 'Bitiş', paid_at: 'Ödeme zamanı', created_at: 'Eklenme', updated_at: 'Güncelleme', expires_at: 'Bitiş', company: 'Firma', image: 'Görsel', image_url: 'Görsel', url: 'Adres', slug: 'Kısa ad', method: 'Yöntem', currency: 'Para birimi' },
  degerler: { inactive: 'Kapalı', sold: 'Satıldı', pending: 'Bekliyor', active: 'Etkin', cancelled: 'İptal', canceled: 'İptal', completed: 'Tamamlandı', paid: 'Ödendi', failed: 'Başarısız', approved: 'Onaylı', rejected: 'Reddedildi', draft: 'Taslak', published: 'Yayında', admin: 'Yönetici', user: 'Kullanıcı', tamamlandi: 'Tamamlandı', bekliyor: 'Bekliyor', iptal: 'İptal' },
  // Ozet kartlari: tek sayi donduren sorgu. birim: 'kurus' yazilirsa TL gosterilir.
  kartlar: [
    { ad: 'Yayındaki ilan', sql: "SELECT count(*) FROM listings WHERE status = 'active'" },
    { ad: 'İlan veren üye', sql: 'SELECT count(DISTINCT user_id) FROM listings' },
    // { ad: 'Bekleyen sipariş', sql: "SELECT count(*) FROM orders WHERE status = 'pending'" },
  ],
  // Raporlar sayfasi: sutun adlari sorgudaki AS adlaridir.
  raporlar: [
    { ad: 'Kategorilere göre ilan', sql: `SELECT category AS "Kategori", count(*) AS "İlan", round(avg(price), 2) AS "Ortalama fiyat (TL)" FROM listings GROUP BY 1 ORDER BY 2 DESC LIMIT 50` },
    { ad: 'En çok mesaj alan ilanlar', sql: `SELECT l.title AS "İlan", count(*) AS "Mesaj" FROM messages m JOIN listings l ON l.id = m.listing_id GROUP BY l.id, l.title ORDER BY 2 DESC LIMIT 50` },
    { ad: 'En çok ilan veren üyeler', sql: `SELECT coalesce(nullif(u.name, ''), u.email) AS "Üye", count(*) AS "İlan" FROM listings l JOIN users u ON u.id = l.user_id GROUP BY 1 ORDER BY 2 DESC LIMIT 50` },
    // { ad: 'En çok randevu alanlar', sql: 'SELECT c.name AS "Müşteri", count(*) AS "Randevu" FROM ... GROUP BY 1 ORDER BY 2 DESC LIMIT 50' },
  ],
  // Secilen kayitlara tek dokunusla uygulanan islemler.
  islemler: {
    listings: [{ ad: 'Yayından kaldır', degerler: { status: 'inactive' } }, { ad: 'Yayına al', degerler: { status: 'active' } }],
    // orders: [{ ad: 'Tamamlandı yap', degerler: { inactive: 'Kapalı', sold: 'Satıldı', status: 'completed' } }],
  },
};
