export interface DistrictDefinition {
  slug: string;
  name: string;
  center: { lat: number; lng: number };
  isCentral: boolean;
}

export type AnkaraDistrictDefinition = DistrictDefinition;

export const ANKARA_CENTER = {
  lat: 39.92077,
  lng: 32.85411,
} as const;

export const ADIYAMAN_CENTER = {
  lat: 37.7648,
  lng: 38.2786,
} as const;

export const ANKARA_DISTRICTS: AnkaraDistrictDefinition[] = [
  { slug: 'akyurt', name: 'Akyurt', center: { lat: 40.1333, lng: 33.0833 }, isCentral: false },
  { slug: 'altindag', name: 'Altındağ', center: { lat: 39.9508, lng: 32.8669 }, isCentral: true },
  { slug: 'ayas', name: 'Ayaş', center: { lat: 40.0189, lng: 32.3333 }, isCentral: false },
  { slug: 'bala', name: 'Bala', center: { lat: 39.5553, lng: 33.1233 }, isCentral: false },
  { slug: 'beypazari', name: 'Beypazarı', center: { lat: 40.1675, lng: 31.9211 }, isCentral: false },
  { slug: 'camlidere', name: 'Çamlıdere', center: { lat: 40.4894, lng: 32.4767 }, isCentral: false },
  { slug: 'cankaya', name: 'Çankaya', center: { lat: 39.9032, lng: 32.8597 }, isCentral: true },
  { slug: 'cubuk', name: 'Çubuk', center: { lat: 40.2386, lng: 33.0322 }, isCentral: false },
  { slug: 'elmadag', name: 'Elmadağ', center: { lat: 39.9206, lng: 33.2308 }, isCentral: false },
  { slug: 'etimesgut', name: 'Etimesgut', center: { lat: 39.9467, lng: 32.6714 }, isCentral: true },
  { slug: 'evren', name: 'Evren', center: { lat: 39.0253, lng: 33.8092 }, isCentral: false },
  { slug: 'golbasi', name: 'Gölbaşı', center: { lat: 39.7931, lng: 32.8011 }, isCentral: true },
  { slug: 'gudul', name: 'Güdül', center: { lat: 40.2108, lng: 32.2456 }, isCentral: false },
  { slug: 'haymana', name: 'Haymana', center: { lat: 39.4339, lng: 32.4958 }, isCentral: false },
  { slug: 'kahramankazan', name: 'Kahramankazan', center: { lat: 40.2058, lng: 32.6819 }, isCentral: false },
  { slug: 'kalecik', name: 'Kalecik', center: { lat: 40.0972, lng: 33.4083 }, isCentral: false },
  { slug: 'kecioren', name: 'Keçiören', center: { lat: 39.9989, lng: 32.8639 }, isCentral: true },
  { slug: 'kizilcahamam', name: 'Kızılcahamam', center: { lat: 40.4706, lng: 32.6506 }, isCentral: false },
  { slug: 'mamak', name: 'Mamak', center: { lat: 39.9278, lng: 32.9192 }, isCentral: true },
  { slug: 'nallihan', name: 'Nallıhan', center: { lat: 40.1856, lng: 31.3514 }, isCentral: false },
  { slug: 'polatli', name: 'Polatlı', center: { lat: 39.5842, lng: 32.1472 }, isCentral: false },
  { slug: 'pursaklar', name: 'Pursaklar', center: { lat: 40.0394, lng: 32.8981 }, isCentral: true },
  { slug: 'sincan', name: 'Sincan', center: { lat: 39.9694, lng: 32.5819 }, isCentral: true },
  { slug: 'sereflikochisar', name: 'Şereflikoçhisar', center: { lat: 38.9389, lng: 33.5389 }, isCentral: false },
  { slug: 'yenimahalle', name: 'Yenimahalle', center: { lat: 39.9697, lng: 32.7856 }, isCentral: true },
];

export const DISTRICT_BY_SLUG = new Map(
  ANKARA_DISTRICTS.map((district) => [district.slug, district])
);

export const ADIYAMAN_DISTRICTS: DistrictDefinition[] = [
  { slug: 'merkez', name: 'Merkez', center: { lat: 37.7648, lng: 38.2786 }, isCentral: true },
  { slug: 'besni', name: 'Besni', center: { lat: 37.6947, lng: 37.8617 }, isCentral: false },
  { slug: 'celikhan', name: 'Çelikhan', center: { lat: 38.0339, lng: 38.2456 }, isCentral: false },
  { slug: 'gerger', name: 'Gerger', center: { lat: 38.0278, lng: 39.0319 }, isCentral: false },
  { slug: 'golbasi', name: 'Gölbaşı', center: { lat: 37.7836, lng: 37.6389 }, isCentral: false },
  { slug: 'kahta', name: 'Kahta', center: { lat: 37.7806, lng: 38.6217 }, isCentral: true },
  { slug: 'samsat', name: 'Samsat', center: { lat: 37.5789, lng: 38.4814 }, isCentral: false },
  { slug: 'sincik', name: 'Sincik', center: { lat: 38.0369, lng: 38.6131 }, isCentral: false },
  { slug: 'tut', name: 'Tut', center: { lat: 37.7964, lng: 37.9158 }, isCentral: false },
];

export const ADIYAMAN_DISTRICT_BY_SLUG = new Map(
  ADIYAMAN_DISTRICTS.map((district) => [district.slug, district])
);
