import { NextRequest } from 'next/server';
import { readScrapeMeta } from '@/lib/cafes';
import { handleCorsPreflight, jsonOk } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const meta = await readScrapeMeta();

  return jsonOk(request, {
    status: 'ok',
    service: 'antikor-cafe-06',
    version: meta.version,
    generatedAt: meta.generatedAt,
    totalCafes: meta.totalCafes,
    activeCafes: meta.activeCafes,
    districtsCompleted: meta.districtsCompleted,
    districtsTotal: meta.districtsTotal,
  });
}
