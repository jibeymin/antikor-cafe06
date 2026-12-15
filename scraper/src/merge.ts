import fs from 'node:fs/promises';
import path from 'node:path';
import {
  getScraperProvince,
  SCRAPER_PROVINCES,
  type ProvinceSlug,
  type ScraperProvinceConfig,
} from './districts.js';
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

function parseProvinceArg(): ProvinceSlug | 'all' {
  const args = process.argv.slice(2);
  let provinceInput = 'ankara';

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--province' && args[i + 1]) {
      provinceInput = args[++i].toLowerCase().trim();
    } else if (arg.startsWith('--province=')) {
      provinceInput = arg.split('=')[1].toLowerCase().trim();
    }
  }

  if (provinceInput === 'all') {
    return 'all';
  }

  const province = getScraperProvince(provinceInput);
  if (!province) {
    console.error(
      `[MERGE] Geçersiz il slug: "${provinceInput}". Desteklenenler: ankara, adiyaman, all`
    );
    process.exit(1);
  }
  return province.slug;
}

function resolveProvincePaths(dataDir: string, provinceSlug: ProvinceSlug) {
  if (provinceSlug === 'ankara') {
    return {
      districtsDir: path.join(dataDir, 'districts'),
      cafesOutFile: path.join(dataDir, 'cafes.json'),
      metaOutFile: path.join(dataDir, 'meta.json'),
    };
  }

  const provinceDir = path.join(dataDir, 'provinces', provinceSlug);
  return {
    districtsDir: path.join(provinceDir, 'districts'),
    cafesOutFile: path.join(provinceDir, 'cafes.json'),
    metaOutFile: path.join(provinceDir, 'meta.json'),
  };
}

async function mergeProvince(
  dataDir: string,
  province: ScraperProvinceConfig
): Promise<void> {
  const { districtsDir, cafesOutFile, metaOutFile } = resolveProvincePaths(
    dataDir,
    province.slug
  );

  await fs.mkdir(districtsDir, { recursive: true });
  await fs.mkdir(path.dirname(cafesOutFile), { recursive: true });

  const deduped = new Map<string, CafeRecord>();
  const districtSummaries: DistrictSummary[] = [];
  let districtsCompleted = 0;

  for (const district of province.districts) {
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
      const normalizedCafe: CafeRecord =
        province.slug === 'ankara'
          ? cafe
          : {
              ...cafe,
              provinceSlug: cafe.provinceSlug ?? province.slug,
              provinceName: cafe.provinceName ?? province.name,
            };

      const existing = deduped.get(normalizedCafe.id);
      if (!existing) {
        deduped.set(normalizedCafe.id, normalizedCafe);
      } else {
        deduped.set(normalizedCafe.id, pickRicherRecord(existing, normalizedCafe));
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
    ...(province.slug === 'ankara'
      ? {}
      : { provinceSlug: province.slug, provinceName: province.name }),
    version,
    generatedAt: now.toISOString(),
    totalCafes: allCafes.length,
    activeCafes: allCafes.filter((c) => c.isActive).length,
    districtsTotal: province.districts.length,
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
    `[MERGE:${province.slug}] Tamamlandı: ${meta.activeCafes} aktif / ${meta.totalCafes} toplam işletme (${districtsCompleted}/${province.districts.length} ilçe).`
  );
}

async function main() {
  const dataDir = path.resolve(process.cwd(), '..', 'data');
  const target = parseProvinceArg();

  if (target === 'all') {
    for (const province of Object.values(SCRAPER_PROVINCES)) {
      await mergeProvince(dataDir, province);
    }
    return;
  }

  await mergeProvince(dataDir, SCRAPER_PROVINCES[target]);
}

main().catch((err) => {
  console.error('[MERGE] Hata:', err);
  process.exit(1);
});
