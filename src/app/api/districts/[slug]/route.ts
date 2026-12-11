import { NextRequest } from 'next/server';
import { readDistrictPayload } from '@/lib/cafes';
import {
  handleCorsPreflight,
  jsonError,
  jsonOk,
  verifyOptionalApiKey,
} from '@/lib/http';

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

  const { slug } = await context.params;
  const payload = await readDistrictPayload(slug.toLowerCase());

  if (!payload) {
    return jsonError(
      request,
      404,
      'NotFound',
      `"${slug}" adında bir Ankara ilçesi bulunamadı.`
    );
  }

  return jsonOk(request, payload);
}
