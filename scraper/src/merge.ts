import fs from 'node:fs/promises';
import path from 'node:path';
import { SCRAPER_DISTRICTS } from './districts.js';
import type {
  CafeRecord,
  DistrictFilePayload,
  DistrictSummary,
  ScrapeMeta,
} from './types.js';

function pickRicherRecord(a: CafeRecord, b: CafeRecord): CafeRecord {
  const score = (c: CafeRecord) =>
    (c.isActive ? 10 : 0) +
    (c.imageUrl ? 3 : 0) +
    (c.phone ? 2 : 0) +
    (c.address ? 2 : 0) +
    (c.rating ? 1 : 0);

  return score(b) > score(a) ? b : a;
}

async function main() {
  const dataDir = path.resolve(process.cwd(), '..', 'data');
  const districtsDir = path.join(dataDir, 'districts');
  const cafesOutFile = path.join(dataDir, 'cafes.json');
  const metaOutFile = path.join(dataDir, 'meta.json');

  await fs.mkdir(districtsDir, { recursive: true });

  const deduped = new Map<string, CafeRecord>();
  const districtSummaries: DistrictSummary[] = [];
  let districtsCompleted = 0;

  for (const district of SCRAPER_DISTRICTS) {
    const districtFile = path.join(districtsDir, `${district.slug}.json`);
    let payload: DistrictFilePayload | null = null;

    try {
      const raw = await fs.readFile(districtFile, 'utf8');
      payload = JSON.parse(raw) as DistrictFilePayload;
    } catch {
      payload = null;
    }

    if (!payload) {
      districtSummaries.push({
        slug: district.slug,
        name: district.name,
        center: district.center,
        isCentral: district.isCentral,
        cafeCount: 0,
        withPhoneCount: 0,
        withImageCount: 0,
        lastScrapedAt: null,
        status: 'pending',
      });
      continue;
    }

    districtsCompleted += 1;

    const activeInDistrict = (payload.cafes ?? []).filter((c) => c.isActive);
    for (const cafe of payload.cafes ?? []) {
      const existing = deduped.get(cafe.id);
      if (!existing) {
        deduped.set(cafe.id, cafe);
      } else {
        deduped.set(cafe.id, pickRicherRecord(existing, cafe));
      }
    }

    districtSummaries.push({
      slug: district.slug,
      name: district.name,
      center: district.center,
      isCentral: district.isCentral,
      cafeCount: activeInDistrict.length,
      withPhoneCount: activeInDistrict.filter((c) => Boolean(c.phone)).length,
      withImageCount: activeInDistrict.filter((c) => Boolean(c.imageUrl)).length,
      lastScrapedAt: payload.scrapedAt || null,
      status: activeInDistrict.length > 0 ? 'ok' : 'empty',
    });
  }

  const allCafes = Array.from(deduped.values()).sort((a, b) => {
    const districtCmp = a.districtSlug.localeCompare(b.districtSlug);
    if (districtCmp !== 0) return districtCmp;
    return a.name.localeCompare(b.name, 'tr-TR');
  });

  const now = new Date();
  const version = `${now.getUTCFullYear()}.${String(
    now.getUTCMonth() + 1
  ).padStart(2, '0')}.${String(now.getUTCDate()).padStart(2, '0')}`;

  const meta: ScrapeMeta = {
    version,
    generatedAt: now.toISOString(),
    totalCafes: allCafes.length,
    activeCafes: allCafes.filter((c) => c.isActive).length,
    districtsTotal: SCRAPER_DISTRICTS.length,
    districtsCompleted,
    districts: districtSummaries,
  };

  await fs.writeFile(
    cafesOutFile,
    `${JSON.stringify(allCafes, null, 2)}\n`,
    'utf8'
  );
  await fs.writeFile(
    metaOutFile,
    `${JSON.stringify(meta, null, 2)}\n`,
    'utf8'
  );

  console.log(
    `[MERGE] Tamamlandı: ${meta.activeCafes} aktif / ${meta.totalCafes} toplam kafe (${districtsCompleted}/${SCRAPER_DISTRICTS.length} ilçe).`
  );
}

main().catch((err) => {
  console.error('[MERGE] Hata:', err);
  process.exit(1);
});
