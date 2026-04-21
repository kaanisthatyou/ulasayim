# ulaşayım.com — Tasarım Dokümanı

**Tarih:** 2026-04-16  
**Durum:** Taslak — Kullanıcı onayı bekleniyor  
**Versiyon:** 1.0

---

## 1. Proje Özeti

ulaşayım.com, yeni geldiği bir şehirde toplu taşıma sistemini bilmeyen kullanıcıların doğal dille konum tarif ederek en uygun rota seçeneklerini bulabileceği bir web uygulamasıdır. Yapay zeka destekli konum çözme, GTFS tabanlı transit veri ve ücretsiz açık kaynak servisler (Nominatim + GraphHopper) birlikte çalışır.

**Hedef şehirler (MVP):** İstanbul, Ankara, İzmir, Bursa  
**Dil desteği:** Türkçe, İngilizce, Arapça, Rusça, Almanca, Fransızca, İspanyolca, İtalyanca

---

## 2. Genel Mimari

```
[React Frontend - Vercel]
        │
        │ REST API (JSON)
        ▼
[Node.js/Express Backend - Railway]
        │
        ├──► Groq API           (doğal dil → koordinat çözme)
        ├──► Nominatim (OSM)   (geocoding + adres doğrulama — ücretsiz)
        ├──► GraphHopper        (rota fallback — ücretsiz / self-host)
        ├──► GTFS Veri Katmanı  (İBB / EGO / ESHOT / BURULAŞ statik transit verisi)
        └──► PostgreSQL         (kullanıcı hesapları + favori rotalar)
```

**Mimari karar:** Monolitik Node.js backend (Yaklaşım A). MVP için en uygun seçim — tüm dış servis entegrasyonları tek noktada, API key'ler frontend'e hiç çıkmaz, ileride servis ayrımı yapılabilir.

---

## 3. Kullanıcı Akışı

```
1. Kullanıcı şehir seçer (İstanbul / Ankara / İzmir / Bursa)
2. Konumunu metin ile tarif eder (ve/veya GPS izni verir)
3. Varış noktasını girer (metin arama)
4. Backend:
   a. Groq API → metin → {lat, lng, confidence, resolved_address}
   b. GPS varsa → confidence'a göre koordinatlar birleştirilir
   c. Düşük confidence → kullanıcıya "Daha net tarif eder misiniz?" uyarısı
   d. GTFS üzerinde rota hesaplanır
   e. GTFS yetersizse → GraphHopper rota fallback devreye girer
5. 2-3 alternatif rota frontend'e döner
6. Kullanıcı isterse hesap açar ve rotayı kaydeder
```

---

## 4. Veri Katmanı

### 4.1 GTFS Verisi

| Şehir | Sağlayıcı | Güncelleme |
|-------|-----------|------------|
| İstanbul | İBB Açık Veri | Haftalık cron job |
| Ankara | EGO | Haftalık cron job |
| İzmir | ESHOT | Haftalık cron job |
| Bursa | BURULAŞ | Haftalık cron job |

- GTFS feed'leri backend'de indirilir ve işlenir
- Rota hesaplama: `node-gtfs` kütüphanesi
- Veri PostgreSQL'de veya bellekte (şehre göre) indekslenir

### 4.2 Ücretsiz Servis Katmanı

**Geocoding — Nominatim (OpenStreetMap)**
- Metin → koordinat ve koordinat → adres doğrulama
- Public API: 1 req/sn rate-limit (MVP için yeterli), self-host edilebilir
- Maliyet: sıfır

**Rota Fallback — GraphHopper**
- GTFS'de rota bulunamazsa veya confidence skoru eşiğin altındaysa devreye girer
- Ücretsiz tier (500 req/gün) veya self-host seçeneği
- OSM verisi ile çalışır, transit routing desteği mevcut

### 4.3 PostgreSQL Şeması

```sql
-- Kullanıcılar
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  lang          VARCHAR(5) DEFAULT 'tr',
  created_at    TIMESTAMP DEFAULT NOW()
);

-- Kayıtlı rotalar
CREATE TABLE saved_routes (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  origin      TEXT NOT NULL,          -- tarif metni veya adres
  destination TEXT NOT NULL,
  route_data  JSONB NOT NULL,         -- rota detayı (adımlar, süre, ulaşım tipi)
  city        VARCHAR(50) NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);
```

---

## 5. AI / NLP Katmanı

**Servis:** Groq API (model: llama3-70b-8192 veya benzeri hızlı model)

**Konum çözme akışı:**

```
INPUT:  { city: "istanbul", text: "Kadıköy'de büyük caminin yanındaki durağın önündeyim", gps: {lat?, lng?} }

PROMPT: Şehir bağlamı + kullanıcı metni → JSON formatında koordinat

OUTPUT: { lat: 40.9903, lng: 29.0232, confidence: 0.87, resolved_address: "Kadıköy Meydan, İstanbul" }
```

**Confidence eşikleri:**
- `>= 0.75` → kabul, devam
- `0.50 - 0.74` → kullanıcıya adres göster, onay iste
- `< 0.50` → "Konumunuzu daha net tarif edebilir misiniz?" uyarısı

**GPS birleştirme:** GPS varsa ve confidence yüksekse GPS koordinatı önceliklidir; GPS yoksa veya zayıfsa Groq çıktısı kullanılır.

---

## 6. Backend API Endpoint'leri

```
POST /api/resolve-location
  Body: { city, text, gps?: { lat, lng } }
  Returns: { lat, lng, confidence, resolved_address }

POST /api/route
  Body: { origin: { lat, lng }, destination: string, city }
  Returns: { routes: [ { steps, duration, transfers, mode, summary } ] }  // 2-3 alternatif

POST /api/auth/register
  Body: { email, password, lang? }
  Returns: { token, user }

POST /api/auth/login
  Body: { email, password }
  Returns: { token, user }

GET  /api/routes/saved          (auth gerekli)
  Returns: { routes: [...] }

POST /api/routes/save           (auth gerekli)
  Body: { origin, destination, route_data, city }
  Returns: { id }
```

**Auth:** JWT token, httpOnly cookie veya Authorization header ile taşınır.

---

## 7. Frontend Yapısı

**Teknoloji:** React + Tailwind CSS + Reactbits/Uiverse bileşenleri  
**Deployment:** Vercel

### 7.1 Sayfalar

```
/              → Ana sayfa: şehir seç, konum gir, varış noktası gir
/route         → Rota sonuçları: 2-3 alternatif RouteCard
/account       → Giriş / kayıt / favori rotalar
/about         → Proje hakkında
```

### 7.2 Ana Bileşenler

| Bileşen | Açıklama |
|---------|----------|
| `CitySelector` | İstanbul / Ankara / İzmir / Bursa seçimi |
| `LocationInput` | Metin tarifi + GPS butonu |
| `DestinationInput` | Varış noktası metin arama |
| `RouteCard` | Tek rota: süre, aktarma sayısı, ulaşım tipi (metro/otobüs/tramvay), adımlar |
| `RouteList` | 2-3 RouteCard listesi |
| `ConfidenceWarning` | Düşük AI confidence'da kullanıcı uyarısı |
| `LanguageSwitcher` | TR / EN toggle |
| `SaveRouteButton` | Giriş yapmış kullanıcılar için rota kaydetme |

### 7.3 i18n

- Kütüphane: `react-i18next`
- Desteklenen diller: TR, EN, AR, RU, DE, FR, ES, IT
- Tarayıcı diline göre otomatik seçim, yoksa TR
- Kullanıcı manuel olarak değiştirebilir, tercih localStorage'da saklanır

---

## 8. Deployment

| Katman | Platform | Notlar |
|--------|----------|--------|
| Frontend | Vercel | Otomatik CI/CD, GitHub entegrasyonu |
| Backend | Railway | Node.js servisi, PostgreSQL add-on |
| Veritabanı | Railway PostgreSQL | Backend ile aynı platformda |

**Environment variables (backend):**
```
GROQ_API_KEY
GRAPHHOPPER_API_KEY   # ücretsiz tier için, self-host edilirse kaldırılır
DATABASE_URL
JWT_SECRET
```

---

## 9. Kapsam Dışı (MVP)

Aşağıdakiler MVP'ye dahil değil, ileride değerlendirilebilir:

- Gerçek zamanlı GTFS-RT (canlı araç konumu, gecikme)
- Diğer şehirler (Antalya, Konya vb.)
- Mobil uygulama
- SMS / push bildirim
- Araç paylaşımı / taksi entegrasyonu
- Admin paneli (GTFS güncelleme yönetimi)

---

## 10. Açık Sorular

- GTFS feed URL'leri düzenli mi yayımlanıyor? (İBB, EGO, ESHOT, BURULAŞ açık veri portalları kontrol edilecek)
- Groq model seçimi: hız vs. doğruluk dengesi için hangi model? (llama3-70b vs. mixtral-8x7b)
- Nominatim public API rate-limit (1 req/sn) yeterliyse self-host gerekmez; trafik artarsa self-host değerlendirilecek
- GraphHopper ücretsiz tier (500 req/gün) MVP için yeterli mi? Aşılırsa self-host seçeneği
