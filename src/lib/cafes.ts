import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CafeMinimalPin,
  CafeRecord,
  CafeWithDistance,
  DistrictFilePayload,
  DistrictSummary,
  ScrapeMeta,
} from '@/types/cafe';
import { ANKARA_DISTRICTS, DISTRICT_BY_SLUG } from './districts';

const DATA_DIR = path.join(process.cwd(), 'data');
const CAFES_FILE = path.join(DATA_DIR, 'cafes.json');
const META_FILE = path.join(DATA_DIR, 'meta.json');
const DISTRICTS_DIR = path.join(DATA_DIR, 'districts');

export interface CafeQueryOptions {
  district?: string;
  category?: string;
  q?: string;
  hasPhone?: boolean;
  hasImage?: boolean;
  activeOnly?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  bbox?: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  fields?: 'minimal' | 'full';
  sort?: 'name' | 'rating' | 'distance';
  page?: number;
  limit?: number | 'all';
}

export function normalizeTurkishText(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 100) / 100;
}

function buildEmptyMeta(): ScrapeMeta {
  const districts: DistrictSummary[] = ANKARA_DISTRICTS.map((d) => ({
    slug: d.slug,
    name: d.name,
    center: d.center,
    isCentral: d.isCentral,
    cafeCount: 0,
    withPhoneCount: 0,
    withImageCount: 0,
    lastScrapedAt: null,
    status: 'pending',
  }));

  return {
    version: '0.0.0',
    generatedAt: null,
    totalCafes: 0,
    activeCafes: 0,
    districtsTotal: ANKARA_DISTRICTS.length,
    districtsCompleted: 0,
    districts,
  };
}

export async function readAllCafes(): Promise<CafeRecord[]> {
  try {
    const raw = await fs.readFile(CAFES_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CafeRecord[]) : [];
  } catch {
    return [];
  }
}

export async function readScrapeMeta(): Promise<ScrapeMeta> {
  try {
    const raw = await fs.readFile(META_FILE, 'utf8');
    return JSON.parse(raw) as ScrapeMeta;
  } catch {
    return buildEmptyMeta();
  }
}

export async function readDistrictPayload(
  slug: string
): Promise<DistrictFilePayload | null> {
  const district = DISTRICT_BY_SLUG.get(slug);
  if (!district) {
    return null;
  }

  const filePath = path.join(DISTRICTS_DIR, `${district.slug}.json`);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as DistrictFilePayload;
  } catch {
    return {
      districtSlug: district.slug,
      districtName: district.name,
      scrapedAt: '',
      queryCount: 0,
      cafeCount: 0,
      cafes: [],
    };
  }
}

export function toMinimalPin(cafe: CafeRecord): CafeMinimalPin {
  return {
    id: cafe.id,
    name: cafe.name,
    districtSlug: cafe.districtSlug,
    districtName: cafe.districtName,
    imageUrl: cafe.imageUrl,
    phone: cafe.phone,
    address: cafe.address,
    lat: cafe.lat,
    lng: cafe.lng,
  };
}

export async function queryCafes(options: CafeQueryOptions): Promise<{
  items: Array<CafeWithDistance | CafeMinimalPin>;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const all = await readAllCafes();

  let filtered: CafeWithDistance[] = all.filter((cafe) => {
    if (options.activeOnly !== false && cafe.isActive === false) {
      return false;
    }

    if (
      options.district &&
      options.district !== 'all' &&
      cafe.districtSlug !== options.district
    ) {
      return false;
    }

    if (options.category && options.category !== 'all') {
      const catNeedle = normalizeTurkishText(options.category);
      const catHaystack = normalizeTurkishText(cafe.category ?? '');
      if (!catHaystack.includes(catNeedle)) {
        return false;
      }
    }

    if (options.hasPhone === true && !cafe.phone) {
      return false;
    }
    if (options.hasPhone === false && Boolean(cafe.phone)) {
      return false;
    }

    if (options.hasImage === true && !cafe.imageUrl) {
      return false;
    }
    if (options.hasImage === false && Boolean(cafe.imageUrl)) {
      return false;
    }

    if (options.bbox) {
      const [minLng, minLat, maxLng, maxLat] = options.bbox;
      if (
        cafe.lng < minLng ||
        cafe.lng > maxLng ||
        cafe.lat < minLat ||
        cafe.lat > maxLat
      ) {
        return false;
      }
    }

    if (options.q) {
      const needle = normalizeTurkishText(options.q);
      const haystack = normalizeTurkishText(
        `${cafe.name} ${cafe.address ?? ''} ${cafe.districtName} ${cafe.category ?? ''}`
      );
      if (!haystack.includes(needle)) {
        return false;
      }
    }

    return true;
  });

  const hasGeo =
    typeof options.lat === 'number' &&
    Number.isFinite(options.lat) &&
    typeof options.lng === 'number' &&
    Number.isFinite(options.lng);

  if (hasGeo) {
    const originLat = options.lat as number;
    const originLng = options.lng as number;
    filtered = filtered
      .map((cafe) => ({
        ...cafe,
        distanceKm: haversineDistanceKm(originLat, originLng, cafe.lat, cafe.lng),
      }))
      .filter((cafe) => {
        if (
          typeof options.radiusKm === 'number' &&
          Number.isFinite(options.radiusKm)
        ) {
          return (cafe.distanceKm ?? Infinity) <= options.radiusKm;
        }
        return true;
      });
  }

  const sortMode = options.sort ?? (hasGeo ? 'distance' : 'name');
  filtered.sort((a, b) => {
    if (sortMode === 'distance' && hasGeo) {
      return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
    }
    if (sortMode === 'rating') {
      const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0);
      if (ratingDiff !== 0) return ratingDiff;
      return (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
    }
    return a.name.localeCompare(b.name, 'tr-TR');
  });

  const total = filtered.length;

  if (options.limit === 'all') {
    const items =
      options.fields === 'minimal' ? filtered.map(toMinimalPin) : filtered;
    return {
      items,
      total,
      page: 1,
      limit: total,
      totalPages: 1,
    };
  }

  const limit = Math.min(Math.max(options.limit ?? 50, 1), 500);
  const page = Math.max(options.page ?? 1, 1);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  const items =
    options.fields === 'minimal' ? paged.map(toMinimalPin) : paged;

  return {
    items,
    total,
    page,
    limit,
    totalPages,
  };
}

export async function findCafeById(id: string): Promise<CafeRecord | null> {
  const all = await readAllCafes();
  return all.find((cafe) => cafe.id === id || cafe.placeId === id) ?? null;
}
