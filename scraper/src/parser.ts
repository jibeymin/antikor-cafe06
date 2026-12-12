import crypto from 'node:crypto';
import { ANKARA_BOUNDS, SCRAPER_DISTRICTS } from './districts.js';

export function normalizeTurkishForMatch(value: string): string {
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

export function belongsToDifferentAnkaraDistrict(
  address: string | null,
  currentDistrictSlug: string
): boolean {
  if (!address) return false;
  const normalizedAddr = normalizeTurkishForMatch(address);

  for (const district of SCRAPER_DISTRICTS) {
    if (district.slug === currentDistrictSlug) continue;
    const normalizedName = normalizeTurkishForMatch(district.name);
    // Google Maps addresses end with "<District>/Ankara"
    if (
      normalizedAddr.includes(`${normalizedName}/ankara`) ||
      normalizedAddr.includes(`${normalizedName}, ankara`)
    ) {
      return true;
    }
  }

  return false;
}

export function extractCoordinatesFromUrl(
  url: string
): { lat: number; lng: number } | null {
  // Primary: exact pin coordinates embedded in Google Maps place URL (!3dLAT!4dLNG)
  const pinMatch = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (pinMatch) {
    const lat = Number(pinMatch[1]);
    const lng = Number(pinMatch[2]);
    if (isInsideAnkaraBounds(lat, lng)) {
      return { lat, lng };
    }
  }

  // Fallback: viewport coordinates (/@LAT,LNG,17z)
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+),/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isInsideAnkaraBounds(lat, lng)) {
      return { lat, lng };
    }
  }

  return null;
}

export function isInsideAnkaraBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= ANKARA_BOUNDS.minLat &&
    lat <= ANKARA_BOUNDS.maxLat &&
    lng >= ANKARA_BOUNDS.minLng &&
    lng <= ANKARA_BOUNDS.maxLng
  );
}

export function extractPlaceIdFromUrl(url: string): string | null {
  const chijMatch = url.match(/(ChIJ[A-Za-z0-9_-]+)/);
  if (chijMatch) {
    return chijMatch[1];
  }

  const cidMatch = url.match(/(0x[0-9a-f]+:0x[0-9a-f]+)/i);
  if (cidMatch) {
    return cidMatch[1].toLowerCase();
  }

  return null;
}

export function buildDeterministicCafeId(
  placeId: string | null,
  name: string,
  lat: number,
  lng: number
): string {
  if (placeId) {
    const normalized = placeId.replace(/[^a-zA-Z0-9_-]/g, '_');
    return `gm_${normalized}`;
  }
  const hash = crypto
    .createHash('sha1')
    .update(`${name.toLowerCase().trim()}|${lat.toFixed(4)}|${lng.toFixed(4)}`)
    .digest('hex')
    .slice(0, 16);
  return `cafe_${hash}`;
}

export function normalizeGoogleImageUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;

  // Skip generic map pin / streetview placeholder thumbnails if desired, keep real photos
  if (trimmed.includes('maps.gstatic.com/mapfiles/')) {
    return null;
  }

  // Standardize googleusercontent / ggpht photo sizing to 800x600
  if (
    trimmed.includes('googleusercontent.com') ||
    trimmed.includes('ggpht.com')
  ) {
    return trimmed.replace(/=w\d+-h\d+[^&\s]*/i, '=w800-h600-k-no');
  }

  return trimmed;
}

export function normalizePhone(rawPhone: string | null): string | null {
  if (!rawPhone) return null;
  const cleaned = rawPhone
    .replace(/^Telefon:\s*/i, '')
    .replace(/[^\d+\s()-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length >= 7 ? cleaned : null;
}

export function cleanAddress(rawAddress: string | null): string | null {
  if (!rawAddress) return null;
  const cleaned = rawAddress
    .replace(/^Adres:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || null;
}

export function parseRating(raw: string | null): number | null {
  if (!raw) return null;
  const normalized = raw.replace(',', '.').match(/(\d\.\d|\d)/);
  if (!normalized) return null;
  const value = Number(normalized[1]);
  return Number.isFinite(value) && value >= 1 && value <= 5 ? value : null;
}

export function parseReviewCount(raw: string | null): number | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  const value = Number(digits);
  return Number.isFinite(value) ? value : null;
}
