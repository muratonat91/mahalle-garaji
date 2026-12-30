-- profiles: id, email, name, created_at
-- listings: id, user_id, title, description, price, category, status, image_url, created_at
-- messages: id, listing_id, sender_id, content, created_at

-- Not: App zaten users tablosunu kullanıyor, biz profiles diyelim ona veya users'ı kullanmaya devam edelim.
-- Plan'a göre profiles tablosu var, ancak server/index.js'de users var.
-- users zaten profiles ile aynı işi görüyor (id, email, name, pass, created_at).
-- Mevcut users tablosunu koruyalım ve listings, messages tablolarını ekleyelim.

CREATE TABLE IF NOT EXISTS listings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10, 2),
    category TEXT,
    status TEXT DEFAULT 'active',
    image_url TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    listing_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT
);
