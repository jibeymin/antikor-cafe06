import { NextRequest } from 'next/server';
import { findCafeById } from '@/lib/cafes';
import {
  handleCorsPreflight,
  jsonError,
  jsonOk,
  verifyOptionalApiKey,
} from '@/lib/http';
import { resolveProvinceParam } from '@/lib/provinces';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = verifyOptionalApiKey(request);
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const provinceRaw =
    searchParams.get('province') ?? searchParams.get('city');
  const province = provinceRaw
    ? resolveProvinceParam(provinceRaw, { allowAll: false })
    : undefined;

  if (provinceRaw && !province) {
    return jsonError(
      request,
      400,
      'BadRequest',
      `Geçersiz il parametresi: "${provinceRaw}". Desteklenen iller: ankara, adiyaman.`
    );
  }

  const { id } = await context.params;
  const cafe = await findCafeById(decodeURIComponent(id), province ?? undefined);

  if (!cafe) {
    return jsonError(
      request,
      404,
      'NotFound',
      `"${id}" kimliğine sahip işletme bulunamadı.`
    );
  }

  return jsonOk(request, cafe);
}
