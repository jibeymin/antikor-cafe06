import { NextRequest } from 'next/server';
import { readScrapeMeta } from '@/lib/cafes';
import {
  handleCorsPreflight,
  jsonError,
  jsonOk,
  verifyOptionalApiKey,
} from '@/lib/http';
import { getProvinceConfig, resolveProvinceParam } from '@/lib/provinces';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const authError = verifyOptionalApiKey(request);
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const provinceRaw =
    searchParams.get('province') ?? searchParams.get('city');
  const province = resolveProvinceParam(provinceRaw, { allowAll: false });

  if (!province) {
    return jsonError(
      request,
      400,
      'BadRequest',
      `Geçersiz il parametresi: "${provinceRaw}". Desteklenen iller: ankara, adiyaman.`
    );
  }

  const config = getProvinceConfig(province);
  const meta = await readScrapeMeta(province);

  return jsonOk(request, {
    province: config.slug,
    provinceName: config.name,
    plateCode: config.plateCode,
    center: config.center,
    totalCafes: meta.totalCafes,
    generatedAt: meta.generatedAt,
    districts: meta.districts,
  });
}
