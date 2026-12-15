import { NextRequest } from 'next/server';
import { queryCafes } from '@/lib/cafes';
import {
  handleCorsPreflight,
  jsonError,
  jsonOk,
  verifyOptionalApiKey,
} from '@/lib/http';
import { resolveProvinceParam } from '@/lib/provinces';

export const dynamic = 'force-dynamic';

function parseBooleanParam(value: string | null): boolean | undefined {
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return undefined;
}

function parseNumberParam(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseBboxParam(
  value: string | null
): [number, number, number, number] | undefined {
  if (!value) return undefined;
  const parts = value.split(',').map((item) => Number(item.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return undefined;
  }
  return [parts[0], parts[1], parts[2], parts[3]];
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const authError = verifyOptionalApiKey(request);
  if (authError) return authError;

  const { searchParams } = new URL(request.url);

  const provinceRaw =
    searchParams.get('province') ?? searchParams.get('city');
  const province = resolveProvinceParam(provinceRaw, { allowAll: true });
  if (!province) {
    return jsonError(
      request,
      400,
      'BadRequest',
      `Geçersiz il parametresi: "${provinceRaw}". Desteklenen iller: ankara, adiyaman, all.`
    );
  }

  const district = searchParams.get('district')?.trim() || undefined;
  const category = searchParams.get('category')?.trim() || undefined;
  const q = searchParams.get('q')?.trim() || undefined;
  const hasPhone = parseBooleanParam(searchParams.get('hasPhone'));
  const hasImage = parseBooleanParam(searchParams.get('hasImage'));
  const activeOnly = parseBooleanParam(searchParams.get('activeOnly'));

  const lat = parseNumberParam(searchParams.get('lat'));
  const lng = parseNumberParam(searchParams.get('lng'));
  const radiusKm = parseNumberParam(searchParams.get('radiusKm'));

  if ((lat !== undefined && lng === undefined) || (lng !== undefined && lat === undefined)) {
    return jsonError(
      request,
      400,
      'BadRequest',
      'lat ve lng parametreleri birlikte verilmelidir.'
    );
  }

  const bboxRaw = searchParams.get('bbox');
  const bbox = parseBboxParam(bboxRaw);
  if (bboxRaw && !bbox) {
    return jsonError(
      request,
      400,
      'BadRequest',
      'bbox formatı minLng,minLat,maxLng,maxLat şeklinde olmalıdır.'
    );
  }

  const fieldsParam = searchParams.get('fields');
  const fields = fieldsParam === 'minimal' ? 'minimal' : 'full';

  const sortParam = searchParams.get('sort');
  const sort =
    sortParam === 'rating' || sortParam === 'distance' || sortParam === 'name'
      ? sortParam
      : undefined;

  const limitParam = searchParams.get('limit');
  const limit =
    limitParam === 'all'
      ? 'all'
      : parseNumberParam(limitParam) ?? 50;

  const page = parseNumberParam(searchParams.get('page')) ?? 1;

  const result = await queryCafes({
    province,
    district,
    category,
    q,
    hasPhone,
    hasImage,
    activeOnly,
    lat,
    lng,
    radiusKm,
    bbox,
    fields,
    sort,
    page,
    limit,
  });

  return jsonOk(request, result);
}
