import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright';
import { SCRAPER_DISTRICTS, type ScraperDistrictConfig } from './districts.js';
import {
  belongsToDifferentAnkaraDistrict,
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
  districtSlug: string | null;
  maxPerQuery: number;
  headless: boolean;
  outDir: string;
}

function parseCliArgs(): CliArgs {
  const args = process.argv.slice(2);
  let districtSlug: string | null = null;
  let maxPerQuery = 120;
  let headless = true;
  let outDir = path.resolve(process.cwd(), '..', 'data', 'districts');

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--district' && args[i + 1]) {
      districtSlug = args[++i].toLowerCase().trim();
    } else if (arg.startsWith('--district=')) {
      districtSlug = arg.split('=')[1].toLowerCase().trim();
    } else if (arg === '--max-per-query' && args[i + 1]) {
      maxPerQuery = Number(args[++i]) || 120;
    } else if (arg.startsWith('--max-per-query=')) {
      maxPerQuery = Number(arg.split('=')[1]) || 120;
    } else if (arg === '--headless=false') {
      headless = false;
    } else if (arg === '--out-dir' && args[i + 1]) {
      outDir = path.resolve(args[++i]);
    }
  }

  return { districtSlug, maxPerQuery, headless, outDir };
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
    extractCoordinatesFromUrl(cardHref) ?? extractCoordinatesFromUrl(finalUrl);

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
  if (belongsToDifferentAnkaraDistrict(address, district.slug)) {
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
  district: ScraperDistrictConfig,
  maxPerQuery: number,
  headless: boolean,
  outDir: string
): Promise<void> {
  console.log(
    `[SCRAPER] Başlatılıyor: ${district.name} (${district.slug}) — ${district.queries.length} sorgu`
  );

  await fs.mkdir(outDir, { recursive: true });
  const outFile = path.join(outDir, `${district.slug}.json`);
  const existingMap = await readExistingDistrict(outFile);
  const scrapedMap = new Map<string, CafeRecord>();
  const visitedPlaceKeys = new Set<string>();

  const { context, close } = await createStealthContext(headless);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);

  async function saveSnapshot(markMissingInactive: boolean): Promise<number> {
    const merged = new Map<string, CafeRecord>(scrapedMap);

    if (merged.size > 0 && markMissingInactive) {
      for (const [id, oldRecord] of existingMap.entries()) {
        if (!merged.has(id)) {
          merged.set(id, {
            ...oldRecord,
            isActive: false,
          });
        }
      }
    } else if (existingMap.size > 0) {
      for (const [id, oldRecord] of existingMap.entries()) {
        if (!merged.has(id)) {
          merged.set(id, oldRecord);
        }
      }
    }

    const cafes = Array.from(merged.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'tr-TR')
    );

    const payload: DistrictFilePayload = {
      districtSlug: district.slug,
      districtName: district.name,
      scrapedAt: new Date().toISOString(),
      queryCount: district.queries.length,
      cafeCount: cafes.filter((c) => c.isActive).length,
      cafes,
    };

    await fs.writeFile(outFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    return payload.cafeCount;
  }

  try {
    for (const query of district.queries) {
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
          for (const card of rawCards.slice(0, maxPerQuery)) {
            if (!card.href) continue;
            const placeId = extractPlaceIdFromUrl(card.href);
            const dedupKey = placeId ?? card.href.split('?')[0];
            if (visitedPlaceKeys.has(dedupKey)) {
              continue;
            }
            visitedPlaceKeys.add(dedupKey);
            candidates.push({ ...card, placeId });
          }

          console.log(
            `[SCRAPER] "${query}" -> ${rawCards.length} kart (${candidates.length} yeni)`
          );

          let processedInQuery = 0;
          for (const candidate of candidates) {
            try {
              const record = await extractPlaceDetail(
                page,
                candidate.href,
                district,
                new Date().toISOString()
              );
              if (record) {
                const prev = existingMap.get(record.id);
                if (prev) {
                  record.firstSeenAt = prev.firstSeenAt;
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
              await saveSnapshot(false);
            }
            await randomDelay(250, 500);
          }
        } else {
          // Single direct place result
          const singleTitle = await page.locator('h1.DUwDvf').count();
          if (singleTitle > 0) {
            const record = await extractPlaceDetail(
              page,
              page.url(),
              district,
              new Date().toISOString()
            );
            if (record) {
              const prev = existingMap.get(record.id);
              if (prev) {
                record.firstSeenAt = prev.firstSeenAt;
              }
              scrapedMap.set(record.id, record);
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
        await saveSnapshot(false);
      }
      await randomDelay(1000, 1800);
    }
  } finally {
    await close();
  }

  if (scrapedMap.size === 0 && existingMap.size > 0) {
    console.warn(
      `[SCRAPER] ${district.name} için yeni kayıt alınamadı, önceki veriler korunuyor (${existingMap.size}).`
    );
  }

  const finalCount = await saveSnapshot(scrapedMap.size > 0);
  console.log(
    `[SCRAPER] Tamamlandı: ${district.name} -> ${finalCount} aktif kafe kaydedildi (${outFile})`
  );
}

async function main() {
  const { districtSlug, maxPerQuery, headless, outDir } = parseCliArgs();

  if (!districtSlug) {
    console.error(
      'Kullanım: npm run scrape -- --district <slug> [--max-per-query 120]'
    );
    console.error(
      'İlçeler:',
      SCRAPER_DISTRICTS.map((d) => d.slug).join(', ')
    );
    process.exit(1);
  }

  const district = SCRAPER_DISTRICTS.find((d) => d.slug === districtSlug);
  if (!district) {
    console.error(`Geçersiz ilçe slug: "${districtSlug}"`);
    process.exit(1);
  }

  await scrapeDistrict(district, maxPerQuery, headless, outDir);
}

main().catch((err) => {
  console.error('[SCRAPER] Kritik hata:', err);
  process.exit(1);
});
