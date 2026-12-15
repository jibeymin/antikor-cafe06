export interface ScraperDistrictConfig {
  slug: string;
  name: string;
  center: { lat: number; lng: number };
  isCentral: boolean;
  queries: string[];
}

export const ANKARA_BOUNDS = {
  minLat: 38.6,
  maxLat: 40.8,
  minLng: 30.8,
  maxLng: 34.1,
} as const;

const CENTRAL_BUSINESS_CATEGORIES = [
  'işletmeler',
  'kafe',
  'restoran',
  'market',
  'mağaza',
  'kuaför',
  'eczane',
] as const;

const OUTER_BUSINESS_CATEGORIES = [
  'işletmeler',
  'kafe',
  'restoran',
  'market',
  'mağaza',
  'kuaför',
  'eczane',
  'oto tamir',
] as const;

function buildQueries(
  areas: string[],
  categories: readonly string[]
): string[] {
  const queries: string[] = [];
  for (const area of areas) {
    for (const category of categories) {
      queries.push(`${area} ${category}`);
    }
  }
  return queries;
}

export const SCRAPER_DISTRICTS: ScraperDistrictConfig[] = [
  {
    slug: 'akyurt',
    name: 'Akyurt',
    center: { lat: 40.1333, lng: 33.0833 },
    isCentral: false,
    queries: buildQueries(['Akyurt Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'altindag',
    name: 'Altındağ',
    center: { lat: 39.9508, lng: 32.8669 },
    isCentral: true,
    queries: buildQueries(
      [
        'Ulus Altındağ Ankara',
        'Hamamönü Kale Altındağ Ankara',
        'Aydınlıkevler Hasköy Altındağ Ankara',
        'Siteler Karapürçek Altındağ Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'ayas',
    name: 'Ayaş',
    center: { lat: 40.0189, lng: 32.3333 },
    isCentral: false,
    queries: buildQueries(['Ayaş Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'bala',
    name: 'Bala',
    center: { lat: 39.5553, lng: 33.1233 },
    isCentral: false,
    queries: buildQueries(['Bala Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'beypazari',
    name: 'Beypazarı',
    center: { lat: 40.1675, lng: 31.9211 },
    isCentral: false,
    queries: buildQueries(['Beypazarı Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'camlidere',
    name: 'Çamlıdere',
    center: { lat: 40.4894, lng: 32.4767 },
    isCentral: false,
    queries: buildQueries(['Çamlıdere Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'cankaya',
    name: 'Çankaya',
    center: { lat: 39.9032, lng: 32.8597 },
    isCentral: true,
    queries: buildQueries(
      [
        'Kızılay Sıhhiye Çankaya Ankara',
        'Tunalı Kavaklıdere Çankaya Ankara',
        'Bahçelievler Emek Anıttepe Ankara',
        'Çayyolu Ümitköy Yaşamkent Ankara',
        'Çukurambar Balgat Söğütözü Ankara',
        'Ayrancı Gaziosmanpaşa Yıldız Çankaya',
        'Bilkent Beytepe Mustafa Kemal Ankara',
        'Oran Dikmen Cebeci Çankaya Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'cubuk',
    name: 'Çubuk',
    center: { lat: 40.2386, lng: 33.0322 },
    isCentral: false,
    queries: buildQueries(['Çubuk Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'elmadag',
    name: 'Elmadağ',
    center: { lat: 39.9206, lng: 33.2308 },
    isCentral: false,
    queries: buildQueries(['Elmadağ Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'etimesgut',
    name: 'Etimesgut',
    center: { lat: 39.9467, lng: 32.6714 },
    isCentral: true,
    queries: buildQueries(
      [
        'Etimesgut merkez İstasyon Ankara',
        'Eryaman Göksu Etimesgut Ankara',
        'Elvankent Etimesgut Ankara',
        'Bağlıca Etimesgut Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'evren',
    name: 'Evren',
    center: { lat: 39.0253, lng: 33.8092 },
    isCentral: false,
    queries: buildQueries(['Evren Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'golbasi',
    name: 'Gölbaşı',
    center: { lat: 39.7931, lng: 32.8011 },
    isCentral: true,
    queries: buildQueries(
      [
        'Gölbaşı merkez Mogan Ankara',
        'İncek Kızılcaşar Gölbaşı Ankara',
        'Bahçelievler Taşpınar Gölbaşı Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'gudul',
    name: 'Güdül',
    center: { lat: 40.2108, lng: 32.2456 },
    isCentral: false,
    queries: buildQueries(['Güdül Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'haymana',
    name: 'Haymana',
    center: { lat: 39.4339, lng: 32.4958 },
    isCentral: false,
    queries: buildQueries(['Haymana Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'kahramankazan',
    name: 'Kahramankazan',
    center: { lat: 40.2058, lng: 32.6819 },
    isCentral: false,
    queries: buildQueries(['Kahramankazan Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'kalecik',
    name: 'Kalecik',
    center: { lat: 40.0972, lng: 33.4083 },
    isCentral: false,
    queries: buildQueries(['Kalecik Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'kecioren',
    name: 'Keçiören',
    center: { lat: 39.9989, lng: 32.8639 },
    isCentral: true,
    queries: buildQueries(
      [
        'Etlik İncirli Keçiören Ankara',
        'Kalaba Subayevleri Keçiören Ankara',
        'Ovacık Yükseltepe Keçiören Ankara',
        'Bağlum Keçiören Ankara',
        'Aktepe Şenlik Keçiören Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'kizilcahamam',
    name: 'Kızılcahamam',
    center: { lat: 40.4706, lng: 32.6506 },
    isCentral: false,
    queries: buildQueries(['Kızılcahamam Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'mamak',
    name: 'Mamak',
    center: { lat: 39.9278, lng: 32.9192 },
    isCentral: true,
    queries: buildQueries(
      [
        'Mamak merkez Saimekadın Ankara',
        'Natoyolu Ege Mahallesi Mamak Ankara',
        'Akdere Abidinpaşa Tuzluçayır Mamak',
        'Kayaş Boğaziçi Mamak Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'nallihan',
    name: 'Nallıhan',
    center: { lat: 40.1856, lng: 31.3514 },
    isCentral: false,
    queries: buildQueries(['Nallıhan Ankara'], OUTER_BUSINESS_CATEGORIES),
  },
  {
    slug: 'polatli',
    name: 'Polatlı',
    center: { lat: 39.5842, lng: 32.1472 },
    isCentral: false,
    queries: buildQueries(
      ['Polatlı merkez Ankara', 'Polatlı Ankara'],
      OUTER_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'pursaklar',
    name: 'Pursaklar',
    center: { lat: 40.0394, lng: 32.8981 },
    isCentral: true,
    queries: buildQueries(
      ['Pursaklar merkez Ankara', 'Saray Pursaklar Ankara'],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'sincan',
    name: 'Sincan',
    center: { lat: 39.9694, lng: 32.5819 },
    isCentral: true,
    queries: buildQueries(
      [
        'Sincan merkez Atatürk Ankara',
        'Fatih Törekent Sincan Ankara',
        'Yenikent Temelli Sincan Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'sereflikochisar',
    name: 'Şereflikoçhisar',
    center: { lat: 38.9389, lng: 33.5389 },
    isCentral: false,
    queries: buildQueries(
      ['Şereflikoçhisar Ankara'],
      OUTER_BUSINESS_CATEGORIES
    ),
  },
  {
    slug: 'yenimahalle',
    name: 'Yenimahalle',
    center: { lat: 39.9697, lng: 32.7856 },
    isCentral: true,
    queries: buildQueries(
      [
        'Yenimahalle merkez Ragıp Tüzün Ankara',
        'Batıkent Yenimahalle Ankara',
        'Demetevler Karşıyaka Yenimahalle Ankara',
        'Beştepe Söğütözü Yenimahalle Ankara',
        'Ostim İvedik Yenimahalle Ankara',
        'Alacaatlı Türkkonut Yenimahalle Ankara',
      ],
      CENTRAL_BUSINESS_CATEGORIES
    ),
  },
];
