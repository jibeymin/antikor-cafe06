# Beyza İçin Adıyaman (02) Çoklu İl Tasarım & Frontend Planı

Merhaba Beyza 👋  
Backend ve haftalık veri toplama botu (`scraper/`) tarafına **Adıyaman (02)** il desteği eklendi.

> [!IMPORTANT]
> **Ankara bağlantısı %100 korundu!**  
> Tüm mevcut `/api/cafes`, `/api/districts`, `/api/meta` uçları varsayılan olarak (`province` parametresi gönderilmediğinde) **Ankara** verisini döndürmeye devam eder. Mevcut Ankara Cepte ve site bağlantısında hiçbir kırılma yoktur.

Bu plan, mevcut Ankara arayüzünü bozmadan kullanıcıların **Ankara (06)** ve **Adıyaman (02)** arasında geçiş yapabilmesi için yapacağın tasarım ve frontend güncellemelerini içerir.

---

## 1. Dokunulacak ve Dokunulmayacak Dosyalar

### Senin Güncelleyeceğin Frontend Dosyaları
- `src/app/page.tsx` — Seçili il state'i (`province`), il değişince veri yenileme, dinamik başlık/istatistikler
- `src/components/Navbar.tsx` — Marka rozeti (`06` / `02` veya il seçimi) ve alt başlık
- `src/components/FilterBar.tsx` — İl seçici (Province Switcher) alanı ve ilçe listesinin seçilen ile göre güncellenmesi (opsiyonel: kategori filtresi)
- `src/components/CafeMap.tsx` — İl değiştiğinde haritanın yeni ilin merkezine (`flyTo`) kayması
- `src/components/CafeDetailDrawer.tsx` — Detay çekiminde `?province=...` desteği ve fallback il adının dinamikleştirilmesi
- `src/app/globals.css` — İl seçici (segmented control / pill / dropdown) stilleri (mevcut `--btn-*` tokenlarıyla uyumlu)

### Dokunmaman Gereken Alanlar (Backend & Bot)
- `src/app/api/**`
- `src/lib/**`
- `src/types/cafe.ts` (sadece tip okumak için import edebilirsin)
- `scraper/**` ve `.github/**`
- `data/**` (Ankara: `data/cafes.json`, Adıyaman: `data/provinces/adiyaman/cafes.json`)

---

## 2. Hazır Yeni Backend Uçları ve Parametreler

Tüm uçlarda `province=ankara` (varsayılan) veya `province=adiyaman` (isteğe bağlı `province=all`) kullanabilirsin.

### 1. İlleri Listeleme (`GET /api/provinces`) — **YENİ**
Uygulama açılışında aktif illeri, plaka kodlarını, merkez koordinatlarını ve toplam işletme sayılarını almak için:

```ts
const res = await fetch("/api/provinces");
const data = await res.json();
/*
{
  defaultProvince: "ankara",
  provinces: [
    {
      slug: "ankara",
      name: "Ankara",
      plateCode: "06",
      center: { lat: 39.92077, lng: 32.85411 },
      totalCafes: 5175,
      activeCafes: 5134,
      districtsTotal: 25,
      districtsCompleted: 25
    },
    {
      slug: "adiyaman",
      name: "Adıyaman",
      plateCode: "02",
      center: { lat: 37.7648, lng: 38.2786 },
      totalCafes: ...,
      activeCafes: ...,
      districtsTotal: 9,
      districtsCompleted: ...
    }
  ]
}
*/
```

### 2. Seçili İlin İlçelerini Çekme (`GET /api/districts?province=adiyaman`)
```ts
const res = await fetch(`/api/districts?province=${province}`);
const data = await res.json();
// data.center -> Adıyaman için { lat: 37.7648, lng: 38.2786 }
// data.districts -> Merkez, Besni, Çelikhan, Gerger, Gölbaşı, Kahta, Samsat, Sincik, Tut
```

> **Dikkat (Gölbaşı Çakışması!):**  
> Hem Ankara'da hem de Adıyaman'da **Gölbaşı** (`slug: "golbasi"`) ilçesi vardır. Bu yüzden kullanıcı il değiştirdiğinde `filters.district` değerini mutlaka `""` (tümü) olarak sıfırlamalısın.

### 3. Seçili İlin İşletmelerini / Pinlerini Çekme
```ts
const res = await fetch(`/api/cafes?province=${province}&fields=minimal&limit=all`);
```
- **Kategori Filtresi (Önerilen Ek Özellik):** Scraper artık kafe dışında restoran, market, mağaza, kuaför, eczane vb. tüm işletmeleri çekiyor. İstersen `?category=kafe` veya tam veri üzerinden kategori rozeti/filtresi de ekleyebilirsin.

### 4. Konuma Göre Yakındakiler
```ts
const params = new URLSearchParams({
  province, // veya tüm illerde aramak için "all"
  lat: String(lat),
  lng: String(lng),
  radiusKm: "3",
  sort: "distance",
  limit: "30",
  fields: "minimal",
});
const res = await fetch(`/api/cafes?${params.toString()}`);
```

### 5. Tekil İşletme Detayı
```ts
const res = await fetch(
  `/api/cafes/${encodeURIComponent(cafe.id)}?province=${province}`
);
```

---

## 3. Adım Adım UI / Tasarım Planı

### Adım 1 — İl Seçici Tasarımı (Ankara 06 / Adıyaman 02)
- **Konum önerisi:** Hero üst alanı veya `FilterBar` en üstünde modern bir **Segmented Switch (Hap Buton)** ya da Navbar içinde kompakt bir şehir seçici:
  - `[ 06 Ankara ]` | `[ 02 Adıyaman ]`
- **Tasarım dili:** `src/app/globals.css` içindeki mevcut renk tokenları (`--btn-primary: #00082D`, `--btn-text: #F2F4FF`, `--btn-border: #B4B4B4`, `radius: 12px`) ve koyu/açık tema (`ThemeProvider`) ile tam uyumlu olmalı.
- **URL senkronizasyonu (Opsiyonel ama çok şık):** Kullanıcı Adıyaman'ı seçtiğinde URL `?il=adiyaman` (veya `?province=adiyaman`) olursa Adıyaman sayfasının linki doğrudan paylaşılabilir; parametresiz açılışta varsayılan olarak `"ankara"` açılır.

### Adım 2 — `page.tsx` State Akışı
1. `const [province, setProvince] = useState<"ankara" | "adiyaman">("ankara");`
2. `province` değiştiğinde:
   - `filters` sıfırlanmalı (`DEFAULT_FILTERS`) — özellikle `district: ""` olmalı.
   - `selectedCafe`, `detailCafe`, `nearbyCafes` ve `userLocation` temizlenmeli.
   - `/api/districts?province=${province}` ve `/api/cafes?province=${province}&fields=minimal&limit=all` istekleri aynı anda tetiklenmeli.
   - İl merkezi (`provinceCenter`) güncellenmeli:
     - Ankara: `{ lat: 39.92077, lng: 32.85411 }`
     - Adıyaman: `{ lat: 37.7648, lng: 38.2786 }`

### Adım 3 — Harita (`CafeMap.tsx`) Güncellemesi
- `CafeMapProps` içine `provinceCenter?: { lat: number; lng: number } | null` ekle.
- `districtCenter` yokken `provinceCenter` değiştiğinde haritayı `map.flyTo([provinceCenter.lat, provinceCenter.lng], 11, { duration: 0.9 })` ile yumuşakça yeni ile uçur.
- `selectedDistrict` seçildiğinde mevcut `districtCenter` `flyTo` davranışı (zoom 13) çalışmaya devam etsin.

### Adım 4 — Dinamik Metinler & Marka Güncellemesi
Mevcut sayfadaki sabit `"Ankara"` metinlerini seçili ile göre dinamik hale getir:
- **Navbar (`Navbar.tsx`):**
  - Plaka rozeti: Ankara seçiliyken `06`, Adıyaman seçiliyken `02` (veya `ANTIKOR REHBER`)
  - Alt başlık: `Ankara İşletme & Kafe Rehberi` / `Adıyaman İşletme & Kafe Rehberi`
- **Hero (`page.tsx`):**
  - Eyebrow: `ANTIKOR ANKARA` / `ANTIKOR ADIYAMAN`
  - Başlık (`h1`): `Ankara'nın mekanlarını keşfet.` / `Adıyaman'ın mekanlarını keşfet.`
- **Harita Başlığı (`page.tsx`):**
  - `Ankara Haritası` / `Adıyaman Haritası`
- **Detay Drawer (`CafeDetailDrawer.tsx`):**
  - Satır 199'daki `{detail.districtName || "Ankara"}` fallback'ini seçili il adına bağla (`detail.provinceName || provinceName`).

### Adım 5 — Kenar Durumları (Edge Cases)
- **Adıyaman verisi henüz çekilmediyse (`cafes.length === 0`):**
  - Harita Adıyaman merkezine (`37.7648, 38.2786`) odaklansın.
  - Sol listede kırık görüntü yerine temiz bir boş durum gösterilsin: *"Adıyaman verileri henüz toplanıyor. Bot çalıştırıldığında otomatik listelenecektir."*
- **İl değiştirirken hızlı tıklama (Race Condition):**
  - Mevcut `AbortController` yapısını koruyarak önceki ilin isteğini iptal et.

---

## 4. Teslim Öncesi Kontrol Listesi

Değişiklikleri tamamladıktan sonra mutlaka kontrol et:

1. `npm run typecheck` hatasız geçiyor mu?
2. `npm run build` hatasız geçiyor mu?
3. Varsayılan açılışta (`http://localhost:3000`) Ankara haritası ve 25 ilçe sorunsuz yükleniyor mu?
4. Adıyaman seçildiğinde harita `37.7648, 38.2786` koordinatına kayıyor ve 9 Adıyaman ilçesi (`Merkez, Besni, Çelikhan, Gerger, Gölbaşı, Kahta, Samsat, Sincik, Tut`) listeleniyor mu?
5. Adıyaman -> Gölbaşı seçilip tekrar Ankara'ya geçildiğinde ilçe filtresi sıfırlanıyor mu?
6. Mobil görünümde il seçici taşma yapmıyor mu?
