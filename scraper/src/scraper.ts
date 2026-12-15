import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright';
import {
  getScraperProvince,
  SCRAPER_PROVINCES,
  type ProvinceSlug,
  type ScraperDistrictConfig,
  type ScraperProvinceConfig,
} from './districts.js';
import {
  belongsToDifferentDistrict,
  buildDeterministicCafeId,
  cleanAddress,
  extractCoordinatesFromUrl,
  extractPlaceIdFromUrl,
  normalizeGoogleImageUrl,
  normalizePhone,
  parseRating,
  parseReviewCount,
} from './parser.js';
import type { CafeRecord, DistrictFilePayload } from './types.js';

interface CliArgs {
  provinceSlug: ProvinceSlug;
  districtSlug: string | null;
  maxPerQuery: number;
  maxRuntimeMinutes: number;
  refreshExisting: boolean;
  headless: boolean;
  outDir: string;
}

function getDefaultDistrictsOutDir(provinceSlug: ProvinceSlug): string {
  if (provinceSlug === 'ankara') {
    return path.resolve(process.cwd(), '..', 'data', 'districts');
  }
  return path.resolve(
    process.cwd(),
    '..',
    'data',
    'provinces',
    provinceSlug,
    'districts'
  );
}

function parseCliArgs(): CliArgs {
  const args = process.argv.slice(2);
  let provinceInput = 'ankara';
  let districtSlug: string | null = null;
  let maxPerQuery = 120;
  let maxRuntimeMinutes = 75;
  let refreshExisting = false;
  let headless = true;
  let customOutDir: string | null = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--province' && args[i + 1]) {
      provinceInput = args[++i].toLowerCase().trim();
    } else if (arg.startsWith('--province=')) {
      provinceInput = arg.split('=')[1].toLowerCase().trim();
    } else if (arg === '--district' && args[i + 1]) {
      districtSlug = args[++i].toLowerCase().trim();
    } else if (arg.startsWith('--district=')) {
      districtSlug = arg.split('=')[1].toLowerCase().trim();
    } else if (arg === '--max-per-query' && args[i + 1]) {
      maxPerQuery = Number(args[++i]) || 120;
    } else if (arg.startsWith('--max-per-query=')) {
      maxPerQuery = Number(arg.split('=')[1]) || 120;
    } else if (arg === '--max-runtime-minutes' && args[i + 1]) {
      maxRuntimeMinutes = Number(args[++i]) || 0;
    } else if (arg.startsWith('--max-runtime-minutes=')) {
      maxRuntimeMinutes = Number(arg.split('=')[1]) || 0;
    } else if (arg === '--refresh-existing') {
      refreshExisting = true;
    } else if (arg === '--headless=false') {
      headless = false;
    } else if (arg === '--out-dir' && args[i + 1]) {
      customOutDir = path.resolve(args[++i]);
    }
  }

  const province = getScraperProvince(provinceInput);
  if (!province) {
    console.error(
      `Geçersiz il slug: "${provinceInput}". Desteklenen iller: ${Object.keys(
        SCRAPER_PROVINCES
      ).join(', ')}`
    );
    process.exit(1);
  }

  return {
    provinceSlug: province.slug,
    districtSlug,
    maxPerQuery,
    maxRuntimeMinutes,
    refreshExisting,
    headless,
    outDir: customOutDir ?? getDefaultDistrictsOutDir(province.slug),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomDelay(minMs: number, maxMs: number): Promise<void> {
  const delta = maxMs - minMs;
  return sleep(minMs + Math.floor(Math.random() * (delta + 1)));
}

async function handleGoogleConsentIfPresent(page: Page): Promise<void> {
  const currentUrl = page.url();
  if (currentUrl.includes('consent.google.com')) {
    const acceptSelectors = [
      'button:has-text("Tümünü kabul et")',
      'button:has-text("Kabul et")',
      'button:has-text("Accept all")',
      'form[action*="consent"] button[type="submit"]',
    ];
    for (const selector of acceptSelectors) {
      const btn = page.locator(selector).first();
      if ((await btn.count()) > 0) {
        await btn.click().catch(() => {});
        await page.waitForLoadState('domcontentloaded').catch(() => {});
        await sleep(1500);
        return;
      }
    }
  }

  const inlineConsent = page
    .locator('button:has-text("Tümünü kabul et"), button:has-text("Accept all")')
    .first();
  if ((await inlineConsent.count()) > 0) {
    await inlineConsent.click().catch(() => {});
    await sleep(1000);
  }
}

async function scrollFeedToEnd(page: Page, maxItems: number): Promise<void> {
  const feed = page.locator('div[role="feed"]').first();
  if ((await feed.count()) === 0) {
    return;
  }

  let stableIterations = 0;
  let previousCount = 0;

  for (let step = 0; step < 45; step++) {
    const currentCount = await page.locator('a.hfpxzc').count();
    if (currentCount >= maxItems) {
      break;
    }

    const endMarker = page.locator(
      'span.HlvSq, p.fontBodyMedium:has-text("Listenin sonuna"), p.fontBodyMedium:has-text("end of the list")'
    );
    if ((await endMarker.count()) > 0) {
      break;
    }

    await feed.evaluate((el) => {
      el.scrollBy(0, el.scrollHeight);
    });
    await randomDelay(900, 1600);

    const newCount = await page.locator('a.hfpxzc').count();
    if (newCount === previousCount) {
      stableIterations += 1;
      if (stableIterations >= 4) {
        break;
      }
    } else {
      stableIterations = 0;
      previousCount = newCount;
    }
  }
}

interface CandidateCard {
  href: string;
  title: string;
  placeId: string | null;
}

async function extractPlaceDetail(
  page: Page,
  cardHref: string,
  province: ScraperProvinceConfig,
  district: ScraperDistrictConfig,
  nowIso: string
): Promise<CafeRecord | null> {
  await page.goto(cardHref, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await handleGoogleConsentIfPresent(page);

  await page
    .locator('h1.DUwDvf')
    .first()
    .waitFor({ state: 'visible', timeout: 7000 })
    .catch(() => {});

  // Wait briefly for lazy hero image / detail rows to settle
  await randomDelay(350, 650);

  const finalUrl = page.url();
  const coords =
    extractCoordinatesFromUrl(cardHref, province.bounds) ??
    extractCoordinatesFromUrl(finalUrl, province.bounds);

  if (!coords) {
    return null;
  }

  // Single synchronous DOM extraction — avoids 30s Playwright locator timeouts on missing fields
  const domData = await page.evaluate(() => {
    const nameEl = document.querySelector('h1.DUwDvf');
    const name = nameEl?.textContent?.trim() ?? '';

    const imgEl =
      document.querySelector('button[jsaction*="heroHeaderImage"] img') ??
      document.querySelector('div.ZKCDEc img') ??
      document.querySelector('img[src*="googleusercontent.com/p/"]');
    const rawImg = imgEl?.getAttribute('src') ?? null;

    const phoneBtn = document.querySelector('button[data-item-id^="phone:tel:"]');
    let rawPhone: string | null = null;
    if (phoneBtn) {
      const dataId = phoneBtn.getAttribute('data-item-id');
      rawPhone = dataId?.startsWith('phone:tel:')
        ? dataId.replace('phone:tel:', '')
        : phoneBtn.textContent ?? null;
    }

    const addressBtn = document.querySelector('button[data-item-id="address"]');
    const rawAddress =
      addressBtn?.getAttribute('aria-label') ??
      addressBtn?.querySelector('div.Io6YTe')?.textContent ??
      null;

    const websiteEl = document.querySelector('a[data-item-id="authority"]');
    const website = websiteEl?.getAttribute('href') ?? null;

    const categoryEl = document.querySelector('button[jsaction*="category"]');
    const category = categoryEl?.textContent?.trim() || null;

    const ratingEl = document.querySelector('div.F7nice span[aria-hidden="true"]');
    const rawRating = ratingEl?.textContent ?? null;

    const reviewsEl = document.querySelector(
      'div.F7nice span[aria-label*="yorum"], div.F7nice span[aria-label*="review"]'
    );
    const rawReviews = reviewsEl?.getAttribute('aria-label') ?? null;

    return {
      name,
      rawImg,
      rawPhone,
      rawAddress,
      website,
      category,
      rawRating,
      rawReviews,
    };
  });

  if (!domData.name) {
    return null;
  }

  const address = cleanAddress(domData.rawAddress);
  if (belongsToDifferentDistrict(address, district.slug, province)) {
    return null;
  }

  const placeId =
    extractPlaceIdFromUrl(cardHref) ?? extractPlaceIdFromUrl(finalUrl);
  const id = buildDeterministicCafeId(
    placeId,
    domData.name,
    coords.lat,
    coords.lng
  );

  return {
    id,
    placeId,
    name: domData.name,
    provinceSlug: province.slug,
    provinceName: province.name,
    districtSlug: district.slug,
    districtName: district.name,
    imageUrl: normalizeGoogleImageUrl(domData.rawImg),
    phone: normalizePhone(domData.rawPhone),
    address,
    lat: coords.lat,
    lng: coords.lng,
    category: domData.category,
    rating: parseRating(domData.rawRating),
    reviewCount: parseReviewCount(domData.rawReviews),
    googleMapsUrl: cardHref,
    website: domData.website?.trim() || null,
    isActive: true,
    firstSeenAt: nowIso,
    lastSeenAt: nowIso,
  };
}

async function readExistingDistrict(
  filePath: string
): Promise<Map<string, CafeRecord>> {
  const existing = new Map<string, CafeRecord>();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as DistrictFilePayload;
    for (const cafe of parsed.cafes ?? []) {
      existing.set(cafe.id, cafe);
    }
  } catch {
    // No existing file yet
  }
  return existing;
}

async function createStealthContext(headless: boolean): Promise<{
  context: BrowserContext;
  close: () => Promise<void>;
}> {
  const browser = await chromium.launch({
    headless,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-setuid-sandbox',
    ],
  });

  const context = await browser.newContext({
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    viewport: { width: 1366, height: 768 },
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });

  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    });
  });

  // Skip heavy fonts/media while keeping scripts, stylesheets, and hero images
  await context.route('**/*', (route) => {
    const type = route.request().resourceType();
    if (type === 'font' || type === 'media') {
      return route.abort();
    }
    return route.continue();
  });

  return {
    context,
    close: async () => {
      await context.close();
      await browser.close();
    },
  };
}

async function scrapeDistrict(
  province: ScraperProvinceConfig,
  district: ScraperDistrictConfig,
  maxPerQuery: number,
  maxRuntimeMinutes: number,
  refreshExisting: boolean,
  headless: boolean,
  outDir: string
): Promise<void> {
  console.log(
    `[SCRAPER] Başlatılıyor: ${province.name} / ${district.name} (${district.slug}) — ${district.queries.length} sorgu (mevcutları atla: ${!refreshExisting})`
  );

  await fs.mkdir(outDir, { recursive: true });
  const outFile = path.join(outDir, `${district.slug}.json`);
  const existingMap = await readExistingDistrict(outFile);
  const existingByPlaceId = new Map<string, CafeRecord>();
  const existingByBaseUrl = new Map<string, CafeRecord>();

  for (const record of existingMap.values()) {
    if (record.placeId) {
      existingByPlaceId.set(record.placeId, record);
    }
    if (record.googleMapsUrl) {
      existingByBaseUrl.set(record.googleMapsUrl.split('?')[0], record);
    }
  }

  const scrapedMap = new Map<string, CafeRecord>();
  const visitedPlaceKeys = new Set<string>();
  const startedAtMs = Date.now();
  const deadlineMs =
    maxRuntimeMinutes > 0
      ? startedAtMs + maxRuntimeMinutes * 60 * 1000
      : Number.POSITIVE_INFINITY;

  let skippedExistingCount = 0;
  let newScrapedCount = 0;

  const { context, close } = await createStealthContext(headless);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);

  function findExistingMatch(
    href: string,
    placeId: string | null
  ): CafeRecord | undefined {
    if (placeId) {
      const byPid = existingByPlaceId.get(placeId);
      if (byPid) return byPid;

      const deterministicId = buildDeterministicCafeId(placeId, '', 0, 0);
      const byId = existingMap.get(deterministicId);
      if (byId) return byId;
    }
    return existingByBaseUrl.get(href.split('?')[0]);
  }

  async function saveSnapshot(): Promise<number> {
    const merged = new Map<string, CafeRecord>(existingMap);

    for (const [id, freshRecord] of scrapedMap.entries()) {
      merged.set(id, freshRecord);
    }

    const businesses = Array.from(merged.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'tr-TR')
    );

    const payload: DistrictFilePayload = {
      provinceSlug: province.slug,
      provinceName: province.name,
      districtSlug: district.slug,
      districtName: district.name,
      scrapedAt: new Date().toISOString(),
      queryCount: district.queries.length,
      cafeCount: businesses.filter((c) => c.isActive).length,
      cafes: businesses,
    };

    await fs.writeFile(outFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    return payload.cafeCount;
  }

  try {
    for (const query of district.queries) {
      if (Date.now() >= deadlineMs) {
        console.log(
          `[SCRAPER] Süre sınırı (${maxRuntimeMinutes} dk) doldu, güvenli şekilde kaydedilip çıkılıyor.`
        );
        break;
      }

      const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(
        query
      )}?hl=tr`;
      console.log(`[SCRAPER] Sorgu: "${query}"`);

      try {
        await page.goto(searchUrl, {
          waitUntil: 'domcontentloaded',
          timeout: 30000,
        });
        await handleGoogleConsentIfPresent(page);
        await randomDelay(1000, 1800);

        const feedCount = await page.locator('div[role="feed"]').count();

        if (feedCount > 0) {
          await scrollFeedToEnd(page, maxPerQuery);

          const rawCards = await page.locator('a.hfpxzc').evaluateAll((els) =>
            els.map((el) => ({
              href: (el as HTMLAnchorElement).href,
              title: el.getAttribute('aria-label') || '',
            }))
          );

          const candidates: CandidateCard[] = [];
          let querySkippedExisting = 0;

          for (const card of rawCards.slice(0, maxPerQuery)) {
            if (!card.href) continue;
            const placeId = extractPlaceIdFromUrl(card.href);
            const dedupKey = placeId ?? card.href.split('?')[0];
            if (visitedPlaceKeys.has(dedupKey)) {
              continue;
            }
            visitedPlaceKeys.add(dedupKey);

            const existingRecord = findExistingMatch(card.href, placeId);
            if (existingRecord && !refreshExisting) {
              scrapedMap.set(existingRecord.id, {
                ...existingRecord,
                isActive: true,
                lastSeenAt: new Date().toISOString(),
              });
              skippedExistingCount += 1;
              querySkippedExisting += 1;
              continue;
            }

            candidates.push({ ...card, placeId });
          }

          console.log(
            `[SCRAPER] "${query}" -> ${rawCards.length} kart (${candidates.length} yeni, ${querySkippedExisting} zaten kayıtlı atlandı)`
          );

          let processedInQuery = 0;
          for (const candidate of candidates) {
            if (Date.now() >= deadlineMs) {
              console.log(
                `[SCRAPER] Süre sınırı (${maxRuntimeMinutes} dk) doldu, döngü durduruluyor.`
              );
              break;
            }

            try {
              const record = await extractPlaceDetail(
                page,
                candidate.href,
                province,
                district,
                new Date().toISOString()
              );
              if (record) {
                const prev = existingMap.get(record.id);
                if (prev) {
                  record.firstSeenAt = prev.firstSeenAt;
                } else {
                  newScrapedCount += 1;
                }
                scrapedMap.set(record.id, record);
              }
            } catch (err) {
              console.warn(
                `[SCRAPER] Kart okunamadı (${candidate.title}):`,
                err instanceof Error ? err.message : err
              );
            }
            processedInQuery += 1;
            if (processedInQuery % 25 === 0 && scrapedMap.size > 0) {
              await saveSnapshot();
            }
            await randomDelay(250, 500);
          }
        } else {
          // Single direct place result
          const singleTitle = await page.locator('h1.DUwDvf').count();
          if (singleTitle > 0) {
            const currentUrl = page.url();
            const placeId = extractPlaceIdFromUrl(currentUrl);
            const existingRecord = findExistingMatch(currentUrl, placeId);

            if (existingRecord && !refreshExisting) {
              scrapedMap.set(existingRecord.id, {
                ...existingRecord,
                isActive: true,
                lastSeenAt: new Date().toISOString(),
              });
              skippedExistingCount += 1;
            } else {
              const record = await extractPlaceDetail(
                page,
                currentUrl,
                province,
                district,
                new Date().toISOString()
              );
              if (record) {
                const prev = existingMap.get(record.id);
                if (prev) {
                  record.firstSeenAt = prev.firstSeenAt;
                } else {
                  newScrapedCount += 1;
                }
                scrapedMap.set(record.id, record);
              }
            }
          }
        }
      } catch (queryErr) {
        console.warn(
          `[SCRAPER] Sorgu hatası ("${query}"):`,
          queryErr instanceof Error ? queryErr.message : queryErr
        );
      }

      if (scrapedMap.size > 0) {
        await saveSnapshot();
      }
      await randomDelay(900, 1500);
    }
  } finally {
    await close();
  }

  const finalCount = await saveSnapshot();
  console.log(
    `[SCRAPER] Tamamlandı: ${district.name} -> ${finalCount} aktif işletme (+${newScrapedCount} yeni, ${skippedExistingCount} mevcut atlandı) (${outFile})`
  );
}

async function main() {
  const {
    provinceSlug,
    districtSlug,
    maxPerQuery,
    maxRuntimeMinutes,
    refreshExisting,
    headless,
    outDir,
  } = parseCliArgs();

  const province = SCRAPER_PROVINCES[provinceSlug];

  if (!districtSlug) {
    console.error(
      'Kullanım: npm run scrape -- [--province ankara|adiyaman] --district <slug> [--max-per-query 120] [--max-runtime-minutes 75] [--refresh-existing]'
    );
    console.error(
      `${province.name} ilçeleri:`,
      province.districts.map((d) => d.slug).join(', ')
    );
    process.exit(1);
  }

  const district = province.districts.find((d) => d.slug === districtSlug);
  if (!district) {
    console.error(
      `${province.name} için geçersiz ilçe slug: "${districtSlug}"`
    );
    process.exit(1);
  }

  await scrapeDistrict(
    province,
    district,
    maxPerQuery,
    maxRuntimeMinutes,
    refreshExisting,
    headless,
    outDir
  );
}

main().catch((err) => {
  console.error('[SCRAPER] Kritik hata:', err);
  process.exit(1);
});
