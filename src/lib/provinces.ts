import path from 'node:path';
import type { ProvinceSlug } from '@/types/cafe';
import {
  ADIYAMAN_CENTER,
  ADIYAMAN_DISTRICT_BY_SLUG,
  ADIYAMAN_DISTRICTS,
  ANKARA_CENTER,
  ANKARA_DISTRICTS,
  DISTRICT_BY_SLUG,
  type DistrictDefinition,
} from './districts';

export interface ProvinceConfig {
  slug: ProvinceSlug;
  name: string;
  plateCode: string;
  center: { lat: number; lng: number };
  districts: DistrictDefinition[];
  districtBySlug: Map<string, DistrictDefinition>;
  cafesFile: string;
  metaFile: string;
  districtsDir: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');

export const PROVINCE_REGISTRY: Record<ProvinceSlug, ProvinceConfig> = {
  ankara: {
    slug: 'ankara',
    name: 'Ankara',
    plateCode: '06',
    center: ANKARA_CENTER,
    districts: ANKARA_DISTRICTS,
    districtBySlug: DISTRICT_BY_SLUG,
    cafesFile: path.join(DATA_DIR, 'cafes.json'),
    metaFile: path.join(DATA_DIR, 'meta.json'),
    districtsDir: path.join(DATA_DIR, 'districts'),
  },
  adiyaman: {
    slug: 'adiyaman',
    name: 'Adıyaman',
    plateCode: '02',
    center: ADIYAMAN_CENTER,
    districts: ADIYAMAN_DISTRICTS,
    districtBySlug: ADIYAMAN_DISTRICT_BY_SLUG,
    cafesFile: path.join(DATA_DIR, 'provinces', 'adiyaman', 'cafes.json'),
    metaFile: path.join(DATA_DIR, 'provinces', 'adiyaman', 'meta.json'),
    districtsDir: path.join(DATA_DIR, 'provinces', 'adiyaman', 'districts'),
  },
};

export const SUPPORTED_PROVINCES: ProvinceSlug[] = ['ankara', 'adiyaman'];

export function getProvinceConfig(slug: ProvinceSlug): ProvinceConfig {
  return PROVINCE_REGISTRY[slug];
}

export function resolveProvinceParam(
  raw?: string | null,
  options?: { allowAll?: false }
): ProvinceSlug | null;
export function resolveProvinceParam(
  raw: string | null | undefined,
  options: { allowAll: true }
): ProvinceSlug | 'all' | null;
export function resolveProvinceParam(
  raw?: string | null,
  options?: { allowAll?: boolean }
): ProvinceSlug | 'all' | null {
  if (!raw || raw.trim() === '') {
    return 'ankara';
  }

  const normalized = raw
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .trim();

  if (normalized === 'all' && options?.allowAll) {
    return 'all';
  }
  if (normalized === 'ankara' || normalized === '06') {
    return 'ankara';
  }
  if (normalized === 'adiyaman' || normalized === '02') {
    return 'adiyaman';
  }

  return null;
}
