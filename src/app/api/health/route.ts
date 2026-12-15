import { NextRequest } from 'next/server';
import { listProvincesSummary, readScrapeMeta } from '@/lib/cafes';
import { handleCorsPreflight, jsonOk } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const [meta, provinces] = await Promise.all([
    readScrapeMeta('ankara'),
    listProvincesSummary(),
  ]);

  return jsonOk(request, {
    status: 'ok',
    service: 'antikor-cafe-06',
    version: meta.version,
    generatedAt: meta.generatedAt,
    totalCafes: meta.totalCafes,
    activeCafes: meta.activeCafes,
    districtsCompleted: meta.districtsCompleted,
    districtsTotal: meta.districtsTotal,
    provinces: Object.fromEntries(
      provinces.map((p) => [
        p.slug,
        {
          name: p.name,
          plateCode: p.plateCode,
          version: p.version,
          generatedAt: p.generatedAt,
          totalCafes: p.totalCafes,
          activeCafes: p.activeCafes,
          districtsCompleted: p.districtsCompleted,
          districtsTotal: p.districtsTotal,
        },
      ])
    ),
  });
}
