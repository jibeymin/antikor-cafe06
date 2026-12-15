import { NextRequest } from 'next/server';
import { listProvincesSummary } from '@/lib/cafes';
import {
  handleCorsPreflight,
  jsonOk,
  verifyOptionalApiKey,
} from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const authError = verifyOptionalApiKey(request);
  if (authError) return authError;

  const provinces = await listProvincesSummary();
  return jsonOk(request, {
    defaultProvince: 'ankara',
    provinces,
  });
}
