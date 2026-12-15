# Antikor Cafe 06 — Ankara Kafeler Botu & OSM / Ankara Cepte API

Ankara'nın 25 ilçesindeki kafeleri **aylık otomatik olarak** Google Haritalar'dan ilçe ilçe toplayan Playwright botu ve **Vercel** üzerinde çalışan JSON API + OpenStreetMap uyumlu web backend projesi.

---

## Mimari Özet

- **Veri Kaynağı & Bot (`scraper/`):**
  - Veritabanı yoktur; tüm veriler GitHub deposundaki `data/` klasöründe JSON olarak tutulur.
  - `.github/workflows/monthly-scrape.yml` her ayın 1'inde çalışır (veya manuel olarak tek bir ilçe için tetiklenebilir).
  - Ankara'nın **25 ilçesi** GitHub Actions `matrix` stratejisiyle ve aynı anda en fazla **3 paralel iş (`max-parallel: 3`)** olacak şekilde taranır; böylece yoğunluk/IP engeli riski azalır.
  - Her ilçe kendi artifact çıktısını üretir (`data/districts/<slug>.json`), son adım olan `merge-and-commit` tüm ilçeleri tekilleştirip `data/cafes.json` ve `data/meta.json` dosyalarını günceller ve GitHub'a commit atar. Push sonrasında Vercel otomatik yeniden deploy olur.
- **Backend & API (`src/app/api/`):**
  - Next.js App Router (TypeScript) üzerinde çalışır.
  - `scraper/` klasörü ayrı `package.json`'a sahip olduğu için Vercel build sırasında Playwright/Chromium indirilmez.

---

## Beyza (Frontend & OSM Tasarımı) İçin Notlar

### 1. Tema & Renk Paleti
Belirlediğiniz buton/tema paleti iki yerde hazır tanımlıdır:
- TypeScript sabitleri: `src/theme/tokens.ts` (`themeTokens.buttons`)
- CSS değişkenleri ve hazır `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger` sınıfları: `src/app/globals.css`

### 2. Başlangıç Sayfası
`src/app/page.tsx` şu an backend durumunu gösteren minimal bir başlangıç sayfasıdır. Tasarım ve OpenStreetMap (Leaflet / MapLibre GL JS) harita bileşenlerini `src/components/` ve `src/app/page.tsx` içine dilediğiniz gibi kurabilirsiniz.

### 3. OSM Harita Gösterimi İçin Veri Alanları
Her kafe kaydında OSM için doğrudan kullanıma hazır koordinatlar ve detaylar vardır:
- `lat` (enlem), `lng` (boylam)
- `name` (kafe adı)
- `imageUrl` (kafe görseli veya `null`)
- `phone` (telefon veya `null`)
- `address`, `districtName`, `districtSlug`
- `rating`, `reviewCount`, `category`, `googleMapsUrl`, `website`

Harita üzerinde tüm pinleri hızlı yüklemek için `?fields=minimal&limit=all` parametresi kullanılabilir.

---

## API Endpointleri (Web, Ankara Cepte & Adıyaman)

Varsayılan olarak tüm endpointler `province=ankara` ile çalışır; mevcut Ankara bağlantıları değişmez. Adıyaman verileri için `?province=adiyaman` (veya `?city=adiyaman`) parametresi kullanılır.

| Endpoint | Açıklama | Önemli Parametreler |
|---|---|---|
| `GET /api/health` | Servis durumu ve il bazlı özet sayılar | — |
| `GET /api/provinces` | Desteklenen iller (`ankara`, `adiyaman`), plaka kodları ve toplamları | — |
| `GET /api/meta` | Son güncelleme tarihi, versiyon ve ilçe özeti | `province=ankara\|adiyaman` |
| `GET /api/districts` | İlçelerin merkez koordinatları ve işletme sayıları | `province=ankara\|adiyaman` |
| `GET /api/districts/[slug]` | Tek bir ilçenin işletme listesi (örn: `/api/districts/golbasi?province=adiyaman`) | `province=ankara\|adiyaman` |
| `GET /api/cafes` | Filtreli işletme listesi | `province=ankara\|adiyaman\|all`, `district`, `category`, `q`, `hasPhone`, `hasImage`, `lat`, `lng`, `radiusKm`, `bbox`, `fields=minimal`, `sort=name\|rating\|distance`, `page`, `limit` (veya `limit=all`) |
| `GET /api/cafes/[id]` | Tekil işletme detayı | `province=ankara\|adiyaman` (opsiyonel) |

### Ankara Cepte İçin Örnek İstekler
- Çankaya'daki kafeler: `/api/cafes?district=cankaya&limit=50&page=1`
- Kullanıcının konumuna 3 km mesafedeki kafeler: `/api/cafes?lat=39.92077&lng=32.85411&radiusKm=3&sort=distance`
- Harita görünüm alanı (OSM bounding box) içindeki pinler: `/api/cafes?bbox=32.75,39.88,32.90,39.96&fields=minimal&limit=500`
- İsteğe bağlı güvenlik: Vercel ortam değişkenlerine `ANKARA_CEPTE_API_KEY` eklerseniz tüm `/api/cafes*`, `/api/districts*`, `/api/meta` istekleri `X-API-Key` veya `Authorization: Bearer <key>` başlığı ister; boş bırakılırsa açık çalışır.

---

## Lokal Geliştirme ve Test

### Web & API'yi Başlatma
```bash
npm install
npm run dev
```

### Scraper Botunu Lokal Test Etme
```bash
cd scraper
npm install
npx playwright install chromium

# Tek bir Ankara ilçesini sınırlı sayıda sonuçla test et:
npm run scrape -- --district cankaya --max-per-query 10

# Tek bir Adıyaman ilçesini sınırlı sayıda sonuçla test et:
npm run scrape -- --province adiyaman --district merkez --max-per-query 10

# İlçe JSON dosyalarını cafes.json ve meta.json olarak birleştir:
npm run merge
npm run merge -- --province adiyaman
```
