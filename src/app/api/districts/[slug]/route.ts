import { NextRequest } from 'next/server';
import { readDistrictPayload } from '@/lib/cafes';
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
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

  const { slug } = await context.params;
  const payload = await readDistrictPayload(slug.toLowerCase(), province);

  if (!payload) {
    const config = getProvinceConfig(province);
    return jsonError(
      request,
      404,
      'NotFound',
      `"${slug}" adında bir ${config.name} ilçesi bulunamadı.`
    );
  }

  return jsonOk(request, payload);
}
