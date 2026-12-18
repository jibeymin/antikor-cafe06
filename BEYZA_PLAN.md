# Beyza İçin Frontend & OpenStreetMap (OSM) Geliştirme Planı

Bu rehber, **Antikor Cafe 06** projesinin arayüzünü ve OpenStreetMap harita deneyimini geliştirirken izleyeceğin adımları özetler. Backend API katmanı ve aylık veri botu (`scraper/`) hazır durumdadır.

---

## 1. Hızlı Başlangıç (Lokal Kurulum)

```bash
git clone https://github.com/jibeymin/antikor-cafe06.git
cd antikor-cafe06
npm install
npm run dev
```



Tarayıcıda `http://localhost:3000` adresini açtığında mevcut backend durum sayfasını göreceksin.

> **Not:** `scraper/` klasöründeki bağımlılıkları kurmana gerek yoktur; o klasör yalnızca GitHub Actions üzerinde aylık bot çalışırken kullanılır.

---

## 2. Klasör Sorumluluk Alanları

### Senin Çalışacağın Alanlar
- `src/app/page.tsx` — Ana sayfa (harita + liste + filtreler burada birleşecek)
- `src/app/layout.tsx` — Sayfa başlığı, fontlar, genel sarmalayıcı
- `src/app/globals.css` — Tema değişkenleri, buton ve layout stilleri
- `src/theme/tokens.ts` — TypeScript buton/renk tokenları
- `src/components/` — Oluşturacağın tüm UI bileşenleri (Harita, Kafe Kartı, Filtre Barı, Detay Drawer vb.)

### Dokunmaman Gereken Alanlar (Backend & Bot)
- `src/app/api/**` — JSON API uçları (Ankara Cepte uygulaması da burayı kullanacak)
- `src/lib/**` — Veri okuma, filtreleme ve mesafe hesaplama yardımcıları
- `src/types/cafe.ts` — Paylaşılan veri tipleri (gerektiğinde tip okumak için import edebilirsin)
- `scraper/**` ve `.github/**` — Aylık veri toplama botu
- `data/**` — Bot tarafından otomatik güncellenen JSON verileri

---

## 3. Tasarım Sistemi ve Renk Paleti

Belirlenen buton ve arayüz renk paleti `src/theme/tokens.ts` ve `src/app/globals.css` içinde hazır tanımlıdır:

| Token | CSS Değişkeni | Değer | Kullanım |
|---|---|---|---|
| `primary` | `--btn-primary` | `#00082D` | Ana aksiyon butonları |
| `primaryHover` | `--btn-primary-hover` | `#0D1C4D` | Ana buton hover |
| `primaryActive` | `--btn-primary-active` | `#00105C` | Ana buton basılı |
| `secondary` | `--btn-secondary` | `transparent` | İkincil butonlar |
| `secondaryHover` | `--btn-secondary-hover` | `#15275A` | İkincil buton hover |
| `text` | `--btn-text` | `#F2F4FF` | Ana metin rengi |
| `icon` | `--btn-icon` | `#B4B4B4` | İkonlar |
| `border` | `--btn-border` | `#B4B4B4` | Kenarlıklar |
| `disabled` | `--btn-disabled` | `#273963` | Pasif buton zemini |
| `disabledText` | `--btn-disabled-text` | `#B4B4B4` | Pasif buton metni |
| `danger` | `--btn-danger` | `#E11D48` | Uyarı / temizle / hata |
| `dangerHover` | `--btn-danger-hover` | `#BE123C` | Tehlike buton hover |
| `focusRing` | `--btn-focus-ring` | `#B4B4B4` | Klavye odak çerçevesi |
| `radius` | `--btn-radius` | `12px` | Kart ve buton köşe yuvarlaklığı |

`globals.css` içindeki hazır sınıfları (`.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`) veya Tailwind/CSS modüllerini bu değişkenlerle kullanabilirsin.

---

## 4. Adım Adım Yapılacaklar (Checklist)

### Adım 1 — OpenStreetMap (OSM) Kütüphanesini Kurma
Ankara genelinde binlerce kafe olacağı için haritada **kümeleme (clustering)** şarttır. İki seçenekten birini seçebilirsin:

- **Seçenek A (Daha kolay başlangıç): Leaflet + MarkerCluster**
  ```bash
  npm install leaflet react-leaflet leaflet.markercluster
  npm install -D @types/leaflet @types/leaflet.markercluster
  ```
- **Seçenek B (Daha akıcı 60fps WebGL harita): MapLibre GL JS**
  ```bash
  npm install maplibre-gl
  ```

> **Önemli Next.js Kuralı:** `leaflet` ve `maplibre-gl` tarayıcı `window` nesnesine ihtiyaç duyar. Harita bileşenini `'use client'` ile yaz ve `page.tsx` içinde `next/dynamic(..., { ssr: false })` ile yükle; aksi halde `npm run build` sırasında `window is not defined` hatası alırsın.

---

### Adım 2 — Ana Sayfa Yerleşimini (Layout) Kurma
Önerilen düzen:
1. **Üst Kontrol Çubuğu:**
   - Kafe adı / adres arama kutusu (`q`)
   - 25 ilçeyi listeleyen ilçe seçici dropdown (`GET /api/districts`)
   - "Sadece Telefonu Olanlar" / "Sadece Görseli Olanlar" hızlı filtre butonları
   - "Konumumu Bul / Yakınımdaki Kafeler" butonu (`navigator.geolocation`)
2. **Ana Alan (Split View / Mobil Uyumlu):**
   - **Masaüstünde:** Solda kaydırılabilir kafe listesi (~360–420px), sağda tam ekran OSM haritası
   - **Mobilde:** Üstte harita / altta açılır liste veya "Harita / Liste" geçiş butonu
3. **Detay Kartı / Modal:**
   - Seçilen kafenin büyük görseli, adı, ilçesi, açık adresi, puanı (`rating` / `reviewCount`)
   - Telefon varsa tıklanabilir `tel:` arama butonu
   - OSM üzerinde konumu ortalama ve "Haritalar'da Yol Tarifi Al" (`googleMapsUrl`) butonu

---

### Adım 3 — API Entegrasyonu
Veri çekmek için hazır backend uçları:

#### 1. Harita Pinlerini Yükleme (Hafif Paket)
```ts
const res = await fetch('/api/cafes?fields=minimal&limit=all');
const data = await res.json();
// data.items -> [{ id, name, districtSlug, districtName, imageUrl, phone, address, lat, lng }]
```
*(Alternatif olarak sadece görünen harita alanı için `?bbox=minLng,minLat,maxLng,maxLat&fields=minimal&limit=500` kullanabilirsin.)*

#### 2. İlçe Listesi ve Merkez Koordinatları
```ts
const res = await fetch('/api/districts');
const data = await res.json();
// data.center -> { lat: 39.92077, lng: 32.85411 }
// data.districts -> [{ slug, name, center: { lat, lng }, cafeCount, ... }]
```
Kullanıcı bir ilçe seçtiğinde haritayı `district.center` koordinatına `flyTo` ile kaydırabilirsin.

#### 3. Yakındaki Kafeler (Konum İzni Verilirse)
```ts
const res = await fetch(
  `/api/cafes?lat=${userLat}&lng=${userLng}&radiusKm=3&sort=distance&limit=30`
);
```

#### 4. Tekil Kafe Detayı
```ts
const res = await fetch(`/api/cafes/${encodeURIComponent(cafeId)}`);
```

---

### Adım 4 — Görsel ve Veri Kenar Durumları (Edge Cases)
Tasarımı yaparken şu durumları mutlaka ele al:
- **Görseli olmayan kafeler (`imageUrl === null`):** Kırık resim ikonu çıkmaması için şık bir kafe/kahve ikonlu fallback kutusu göster.
- **Harici Google görselleri:** `next.config.ts` içinde `googleusercontent.com` ve `ggpht.com` izinleri tanımlı; yine de `<img>` kullanırsan `onError` ile fallback görsele düşürmek güvenli olur.
- **Telefonu olmayan kafeler (`phone === null`):** Boş alan bırakmak yerine `"Telefon bilgisi yok"` yaz veya arama butonunu gizle/pasifleştir (`disabled`).
- **Veri henüz çekilmediyse (`totalCafes === 0`):** Harita Ankara merkezine (`39.92077, 32.85411`) odaklansın ve kullanıcıya temiz bir boş durum mesajı gösterilsin.
- **OSM Tile Kullanımı:** Harita altlığı olarak OSM tabanlı ücretsiz tile (ör. `https://tile.openstreetmap.org/{z}/{x}/{y}.png` veya Carto Dark/Voyager) kullanırken sağ altta OpenStreetMap telif bilgisini (`© OpenStreetMap contributors`) eklemeyi unutma.

---

## 5. Teslim Öncesi Kontrol Listesi

Değişikliklerini bitirdiğinde şu komutların hatasız geçtiğinden emin ol:

```bash
npm run typecheck
npm run build
```

Her ikisi de hatasız tamamlanınca kendi dalından (`git checkout -b feat/frontend-osm`) pushlayıp `main` ile birleştirebilirsiniz; Vercel otomatik olarak yeni tasarımı yayına alacaktır.
