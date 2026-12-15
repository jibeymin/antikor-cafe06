export type ProvinceSlug = 'ankara' | 'adiyaman';

export interface CafeRecord {
  /** Deterministic unique ID (Google Maps place CID/ID or coordinate hash) */
  id: string;
  /** Raw Google Maps Place / CID identifier if extracted */
  placeId: string | null;
  /** Cafe display name */
  name: string;
  /** Normalized province slug (e.g. "ankara", "adiyaman") */
  provinceSlug?: string;
  /** Official Turkish province name (e.g. "Ankara", "Adıyaman") */
  provinceName?: string;
  /** Normalized district slug (e.g. "cankaya") */
  districtSlug: string;
  /** Official Turkish district name (e.g. "Çankaya") */
  districtName: string;
  /** High-resolution thumbnail/photo URL or null */
  imageUrl: string | null;
  /** Normalized phone number (e.g. "+90 312 ...") or null */
  phone: string | null;
  /** Street address or null */
  address: string | null;
  /** Latitude (WGS84, ready for OpenStreetMap / Leaflet / MapLibre) */
  lat: number;
  /** Longitude (WGS84, ready for OpenStreetMap / Leaflet / MapLibre) */
  lng: number;
  /** Google Maps category label (e.g. "Kafe", "Kahve Dükkanı") */
  category: string | null;
  /** Google Maps rating (1.0 - 5.0) or null */
  rating: number | null;
  /** Total review count or null */
  reviewCount: number | null;
  /** Direct Google Maps URL */
  googleMapsUrl: string;
  /** Website URL if listed on Google Maps */
  website: string | null;
  /** Whether seen in the latest successful district scrape */
  isActive: boolean;
  /** ISO timestamp when first discovered */
  firstSeenAt: string;
  /** ISO timestamp when last verified by the scraper */
  lastSeenAt: string;
}

export interface CafeMinimalPin {
  id: string;
  name: string;
  provinceSlug?: string;
  districtSlug: string;
  districtName: string;
  imageUrl: string | null;
  phone: string | null;
  address: string | null;
  lat: number;
  lng: number;
}

export interface CafeWithDistance extends CafeRecord {
  distanceKm?: number;
}

export interface DistrictSummary {
  slug: string;
  name: string;
  center: {
    lat: number;
    lng: number;
  };
  isCentral: boolean;
  cafeCount: number;
  withPhoneCount: number;
  withImageCount: number;
  lastScrapedAt: string | null;
  status: 'pending' | 'ok' | 'partial' | 'empty';
}

export interface ScrapeMeta {
  provinceSlug?: string;
  provinceName?: string;
  version: string;
  generatedAt: string | null;
  totalCafes: number;
  activeCafes: number;
  districtsTotal: number;
  districtsCompleted: number;
  districts: DistrictSummary[];
}

export interface DistrictFilePayload {
  provinceSlug?: string;
  provinceName?: string;
  districtSlug: string;
  districtName: string;
  scrapedAt: string;
  queryCount: number;
  cafeCount: number;
  cafes: CafeRecord[];
}

export interface ProvinceInfo {
  slug: ProvinceSlug;
  name: string;
  plateCode: string;
  center: {
    lat: number;
    lng: number;
  };
  version: string;
  generatedAt: string | null;
  totalCafes: number;
  activeCafes: number;
  districtsTotal: number;
  districtsCompleted: number;
}
