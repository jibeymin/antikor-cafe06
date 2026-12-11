export interface CafeRecord {
  id: string;
  placeId: string | null;
  name: string;
  districtSlug: string;
  districtName: string;
  imageUrl: string | null;
  phone: string | null;
  address: string | null;
  lat: number;
  lng: number;
  category: string | null;
  rating: number | null;
  reviewCount: number | null;
  googleMapsUrl: string;
  website: string | null;
  isActive: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface DistrictFilePayload {
  districtSlug: string;
  districtName: string;
  scrapedAt: string;
  queryCount: number;
  cafeCount: number;
  cafes: CafeRecord[];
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
  version: string;
  generatedAt: string | null;
  totalCafes: number;
  activeCafes: number;
  districtsTotal: number;
  districtsCompleted: number;
  districts: DistrictSummary[];
}
