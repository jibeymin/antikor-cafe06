import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CafeMinimalPin,
  CafeRecord,
  CafeWithDistance,
  DistrictFilePayload,
  DistrictSummary,
  ProvinceInfo,
  ProvinceSlug,
  ScrapeMeta,
} from '@/types/cafe';
import {
  getProvinceConfig,
  SUPPORTED_PROVINCES,
} from './provinces';

export interface CafeQueryOptions {
  province?: ProvinceSlug | 'all';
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

function buildEmptyMeta(provinceSlug: ProvinceSlug = 'ankara'): ScrapeMeta {
  const province = getProvinceConfig(provinceSlug);
  const districts: DistrictSummary[] = province.districts.map((d) => ({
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
    ...(provinceSlug === 'ankara'
      ? {}
      : { provinceSlug: province.slug, provinceName: province.name }),
    version: '0.0.0',
    generatedAt: null,
    totalCafes: 0,
    activeCafes: 0,
    districtsTotal: province.districts.length,
    districtsCompleted: 0,
    districts,
  };
}

async function readProvinceCafes(provinceSlug: ProvinceSlug): Promise<CafeRecord[]> {
  const province = getProvinceConfig(provinceSlug);
  try {
    const raw = await fs.readFile(province.cafesFile, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    const items = parsed as CafeRecord[];
    if (provinceSlug === 'ankara') {
      return items;
    }
    return items.map((item) => ({
      ...item,
      provinceSlug: item.provinceSlug ?? province.slug,
      provinceName: item.provinceName ?? province.name,
    }));
  } catch {
    return [];
  }
}

export async function readAllCafes(
  province: ProvinceSlug | 'all' = 'ankara'
): Promise<CafeRecord[]> {
  if (province === 'all') {
    const chunks = await Promise.all(
      SUPPORTED_PROVINCES.map((slug) => readProvinceCafes(slug))
    );
    return chunks.flat();
  }
  return readProvinceCafes(province);
}

export async function readScrapeMeta(
  province: ProvinceSlug = 'ankara'
): Promise<ScrapeMeta> {
  const config = getProvinceConfig(province);
  try {
    const raw = await fs.readFile(config.metaFile, 'utf8');
    return JSON.parse(raw) as ScrapeMeta;
  } catch {
    return buildEmptyMeta(province);
  }
}

export async function listProvincesSummary(): Promise<ProvinceInfo[]> {
  return Promise.all(
    SUPPORTED_PROVINCES.map(async (slug) => {
      const config = getProvinceConfig(slug);
      const meta = await readScrapeMeta(slug);
      return {
        slug: config.slug,
        name: config.name,
        plateCode: config.plateCode,
        center: config.center,
        version: meta.version,
        generatedAt: meta.generatedAt,
        totalCafes: meta.totalCafes,
        activeCafes: meta.activeCafes,
        districtsTotal: meta.districtsTotal,
        districtsCompleted: meta.districtsCompleted,
      };
    })
  );
}

export async function readDistrictPayload(
  slug: string,
  province: ProvinceSlug = 'ankara'
): Promise<DistrictFilePayload | null> {
  const config = getProvinceConfig(province);
  const district = config.districtBySlug.get(slug);
  if (!district) {
    return null;
  }

  const filePath = path.join(config.districtsDir, `${district.slug}.json`);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as DistrictFilePayload;
  } catch {
    return {
      ...(province === 'ankara'
        ? {}
        : { provinceSlug: config.slug, provinceName: config.name }),
      districtSlug: district.slug,
      districtName: district.name,
      scrapedAt: '',
      queryCount: 0,
      cafeCount: 0,
      cafes: [],
    };
  }
}

export function toMinimalPin(
  cafe: CafeRecord,
  fallbackProvince?: ProvinceSlug
): CafeMinimalPin {
  const provinceSlug = cafe.provinceSlug ?? fallbackProvince;
  return {
    id: cafe.id,
    name: cafe.name,
    ...(provinceSlug ? { provinceSlug } : {}),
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
  const province = options.province ?? 'ankara';
  const all = await readAllCafes(province);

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

  const fallbackProvince = province === 'all' ? undefined : province;

  if (options.limit === 'all') {
    const items =
      options.fields === 'minimal'
        ? filtered.map((c) => toMinimalPin(c, fallbackProvince))
        : filtered;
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
    options.fields === 'minimal'
      ? paged.map((c) => toMinimalPin(c, fallbackProvince))
      : paged;

  return {
    items,
    total,
    page,
    limit,
    totalPages,
  };
}

export async function findCafeById(
  id: string,
  province?: ProvinceSlug
): Promise<CafeRecord | null> {
  if (province) {
    const items = await readAllCafes(province);
    return items.find((cafe) => cafe.id === id || cafe.placeId === id) ?? null;
  }

  for (const slug of SUPPORTED_PROVINCES) {
    const items = await readAllCafes(slug);
    const match = items.find((cafe) => cafe.id === id || cafe.placeId === id);
    if (match) {
      return match;
    }
  }

  return null;
}
