import { NextRequest } from 'next/server';
import { findCafeById } from '@/lib/cafes';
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
  context: { params: Promise<{ id: string }> }
) {
  const authError = verifyOptionalApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const cafe = await findCafeById(decodeURIComponent(id));

  if (!cafe) {
    return jsonError(
      request,
      404,
      'NotFound',
      `"${id}" kimliğine sahip kafe bulunamadı.`
    );
  }

  return jsonOk(request, cafe);
}
