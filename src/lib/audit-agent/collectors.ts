import * as cheerio from 'cheerio';
import type {
  AdCreativeSample,
  ChannelEvidence,
  SiteIntel,
  VerifiedGoogleSnapshot,
  VerifiedLinkedinSnapshot,
  VerifiedMetaSnapshot,
} from '@/types/adside';
import {
  cleanText,
  fetchWithTimeout,
  normalizeUrl,
  sleep,
} from './utils';

const CTA_KEYWORDS = [
  'demo',
  'start',
  'free',
  'book',
  'pricing',
  'docs',
  'sign up',
  'try',
  'contact',
  'get started',
] as const;

const LINKEDIN_CTAS = [
  'Request Demo',
  'Sign Up',
  'Learn More',
  'Download',
  'Apply Now',
  'Subscribe',
  'Register',
  'Get Quote',
] as const;

const UNRELATED_BRANDS = [
  'collins',
  'sensei labs',
  'trip conductor',
  'inland luxury',
  'harperdb',
  'in the pocket',
  'pocketnest',
  'garagenlager',
  'morris garages',
  'garage de provence',
  't garage',
  'master mechanics garage',
  'global garage',
] as const;

function uniqueSorted(values: Iterable<string>): string[] {
  return Array.from(new Set(values)).sort();
}

function uniqueOrdered(values: Iterable<string>): string[] {
  return Array.from(new Set(values));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectTagsInBlob(
  blob: string,
  viaGtm = false
): {
  gtmIds: string[];
  ga4Ids: string[];
  awIds: string[];
  pixels: string[];
  stack: string[];
} {
  const suffix = viaGtm ? ' (via GTM)' : '';
  const gtmIds = uniqueSorted(blob.match(/GTM-[A-Z0-9]{5,10}/g) || []);
  const ga4Ids = uniqueSorted(blob.match(/G-[A-Z0-9]{6,12}/g) || []);
  const awIds = uniqueSorted(blob.match(/AW-\d{6,12}/g) || []);

  const pixels: string[] = [];
  const stack: string[] = [];

  if (/connect\.facebook\.net|fbq\(/i.test(blob)) pixels.push(`Meta Pixel${suffix}`);
  if (/snap\.licdn\.com|_linkedin_partner_id|lintrk\(/i.test(blob)) pixels.push(`LinkedIn Insight Tag${suffix}`);
  if (awIds.length > 0 || /googleadservices\.com\/pagead\/conversion/i.test(blob)) {
    pixels.push(`Google Ads Conversion${suffix}`);
  }
  if (/alb\.reddit\.com|rdt\(/i.test(blob)) pixels.push(`Reddit Pixel${suffix}`);
  if (/static\.ads-twitter\.com|twq\(/i.test(blob)) pixels.push(`X Pixel${suffix}`);
  if (/analytics\.tiktok\.com|ttq\./i.test(blob)) pixels.push(`TikTok Pixel${suffix}`);

  if (gtmIds.length > 0 || ga4Ids.length > 0 || /googletagmanager\.com|gtag\(/i.test(blob)) {
    stack.push('Google Analytics / GTM');
  }
  if (/posthog/i.test(blob)) stack.push('PostHog');
  if (/hs-scripts\.com|hubspot/i.test(blob)) stack.push('HubSpot');
  if (/cdn\.segment\.com|analytics\.js/i.test(blob)) stack.push('Segment');
  if (/intercom/i.test(blob)) stack.push('Intercom');
  if (/rb2b|warmly|koala|clearbit|vector\.co/i.test(blob)) stack.push('Visitor De-anonymization');

  return { gtmIds, ga4Ids, awIds, pixels, stack };
}

export async function collectSiteAndPixels(rawUrl: string): Promise<SiteIntel> {
  const { url, domain } = normalizeUrl(rawUrl);
  const intel: SiteIntel = {
    url,
    final_url: url,
    domain,
    status_code: null,
    title: '',
    h1: '',
    meta_description: '',
    ctas: [],
    gtm_ids: [],
    ga4_ids: [],
    google_ads_aw_ids: [],
    pixels_detected: [],
    analytics_stack: [],
    linkedin_url: '',
    linkedin_slug: '',
    x_handle: '',
    github_url: '',
    error: '',
  };

  let htmlText = '';
  try {
    const resp = await fetchWithTimeout(url);
    intel.status_code = resp.status;
    intel.final_url = resp.url || url;
    try {
      const parsedFinal = new URL(intel.final_url);
      let finalDom = parsedFinal.hostname.toLowerCase();
      if (finalDom.startsWith('www.')) finalDom = finalDom.slice(4);
      if (finalDom) intel.domain = finalDom;
    } catch {
      // Keep normalized domain if final URL cannot be parsed
    }
    htmlText = await resp.text();
  } catch (err) {
    intel.error = err instanceof Error ? err.message : String(err);
    return intel;
  }

  const $ = cheerio.load(htmlText);

  const titleText = $('title').first().text();
  if (titleText) intel.title = cleanText(titleText, 120);

  const metaDesc = $('meta').filter((_, el) => /^description$/i.test($(el).attr('name') || '')).first().attr('content');
  if (metaDesc) intel.meta_description = cleanText(metaDesc, 200);

  const h1Text = $('h1').first().text();
  if (h1Text) intel.h1 = cleanText(h1Text, 140);

  const ctaCandidates: string[] = [];
  $('a, button').each((_, el) => {
    const label = cleanText($(el).text());
    const lower = label.toLowerCase();
    if (
      label &&
      label.length >= 2 &&
      label.length <= 36 &&
      CTA_KEYWORDS.some((kw) => lower.includes(kw)) &&
      !ctaCandidates.includes(label)
    ) {
      ctaCandidates.push(label);
    }
  });
  intel.ctas = ctaCandidates.slice(0, 6);

  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').trim();
    const low = href.toLowerCase();
    if (low.includes('linkedin.com/company/') && !intel.linkedin_url) {
      intel.linkedin_url = href.split('?')[0];
      const slugMatch = href.match(/linkedin\.com\/company\/([^/?#]+)/i);
      if (slugMatch?.[1]) intel.linkedin_slug = slugMatch[1];
    } else if ((low.includes('x.com/') || low.includes('twitter.com/')) && !low.includes('/status/') && !intel.x_handle) {
      intel.x_handle = href.split('?')[0];
    } else if (low.includes('github.com/') && !intel.github_url) {
      intel.github_url = href.split('?')[0];
    }
  });

  const baseTags = detectTagsInBlob(htmlText, false);
  const gtmIds = [...baseTags.gtmIds];
  const ga4Ids = [...baseTags.ga4Ids];
  const awIds = [...baseTags.awIds];
  const pixels = [...baseTags.pixels];
  const stack = [...baseTags.stack];

  const gtmResults = await Promise.all(
    gtmIds.slice(0, 2).map(async (gid) => {
      try {
        const gtmResp = await fetchWithTimeout(
          `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gid)}`,
          {},
          8_000
        );
        if (gtmResp.status === 200) {
          const gtmBody = await gtmResp.text();
          if (gtmBody.length > 100) {
            return detectTagsInBlob(gtmBody, true);
          }
        }
      } catch {
        // Best-effort GTM inspection
      }
      return null;
    })
  );

  for (const res of gtmResults) {
    if (!res) continue;
    ga4Ids.push(...res.ga4Ids);
    awIds.push(...res.awIds);
    pixels.push(...res.pixels);
    stack.push(...res.stack);
  }

  intel.gtm_ids = uniqueSorted(gtmIds);
  intel.ga4_ids = uniqueSorted(ga4Ids).slice(0, 4);
  intel.google_ads_aw_ids = uniqueSorted(awIds).slice(0, 4);
  intel.pixels_detected = uniqueOrdered(pixels);
  intel.analytics_stack = uniqueOrdered(stack);

  return intel;
}

function parseLinkedinCount(pageText: string): number | null {
  if (/\bNo results found\b/i.test(pageText)) return 0;
  const m = pageText.match(/([\d,]+)\s+ads?\s+match/i);
  if (m?.[1]) {
    return Number(m[1].replace(/,/g, ''));
  }
  return null;
}

async function inspectLinkedinDetail(
  detailUrl: string
): Promise<{ companyIds: string[]; fmt: string; cta: string; headline: string }> {
  try {
    const r = await fetchWithTimeout(detailUrl, {}, 10_000);
    if (r.status !== 200) return { companyIds: [], fmt: '', cta: '', headline: '' };
    const rawHtml = await r.text();
    const $ = cheerio.load(rawHtml);

    const companyIds = uniqueOrdered(
      Array.from(rawHtml.matchAll(/linkedin\.com\/company\/([^/?"'&]+)/gi), (m) => m[1]).filter(Boolean)
    );
    const text = cleanText(
      $.root()
        .find('*')
        .contents()
        .filter((_, node) => node.type === 'text')
        .map((_, node) => $(node).text().trim())
        .get()
        .filter(Boolean)
        .join(' | ')
    );

    const fmtMatch = text.match(/About the ad \| ([^|]+)/);
    const fmt = fmtMatch?.[1]?.trim() || '';

    let cta = '';
    for (const candidate of LINKEDIN_CTAS) {
      if (new RegExp(`\\|\\s*${escapeRegExp(candidate)}\\s*\\|`, 'i').test(text)) {
        cta = candidate;
        break;
      }
    }

    let headline = '';
    const titleEl = $("h2, [class*='headline'], [class*='ad-preview'] h3").first();
    if (titleEl.length > 0) {
      let cand = cleanText(titleEl.text(), 90);
      if (cta) {
        cand = cand.replace(new RegExp(`\\s+${escapeRegExp(cta)}$`, 'i'), '').trim();
      }
      if (!['about the ad', 'ad details', 'advertiser'].includes(cand.toLowerCase())) {
        headline = cand;
      }
    }

    return { companyIds, fmt, cta, headline };
  } catch {
    return { companyIds: [], fmt: '', cta: '', headline: '' };
  }
}

type CheerioCollection = ReturnType<cheerio.CheerioAPI>;

async function fetchLinkedinSsr(
  url: string
): Promise<{ $: cheerio.CheerioAPI; count: number | null; cards: CheerioCollection }> {
  let last$ = cheerio.load('');
  let lastCount: number | null = null;
  let lastCards = last$('div.base-ad-preview-card');

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const r = await fetchWithTimeout(url);
    const html = await r.text();
    const $ = cheerio.load(html);
    const count = parseLinkedinCount(cleanText($.root().text()));
    const cards = $('div.base-ad-preview-card');
    last$ = $;
    lastCount = count;
    lastCards = cards;
    if (r.status === 200 && (count !== null || cards.length > 0)) {
      return { $, count, cards };
    }
    if (attempt === 0) {
      await sleep(1200);
    }
  }

  return { $: last$, count: lastCount, cards: lastCards };
}

export async function collectLinkedinAds(
  companyName: string,
  site: SiteIntel,
  snapshotLi: VerifiedLinkedinSnapshot | null = null
): Promise<ChannelEvidence> {
  const targetPageId =
    snapshotLi?.page_id || (/^\d+$/.test(site.linkedin_slug) ? site.linkedin_slug : null);
  const keywords = (snapshotLi?.keywords || []).filter(Boolean).map((k) => k.toLowerCase());
  if (companyName.length > 2 && !keywords.includes(companyName.toLowerCase())) {
    keywords.push(companyName.toLowerCase());
  }

  const numericPageId = targetPageId && /^\d+$/.test(targetPageId) ? targetPageId : null;
  const searchUrl12m = numericPageId
    ? `https://www.linkedin.com/ad-library/search?companyIds=${encodeURIComponent(numericPageId)}`
    : `https://www.linkedin.com/ad-library/search?accountOwner=${encodeURIComponent(companyName)}`;
  const searchUrl30d = `${searchUrl12m}&dateOption=last-30-days`;

  let raw30: number | null = null;
  let raw12: number | null = null;
  let $active = cheerio.load('');
  let cardsToInspect: CheerioCollection;
  let activeWindow: 'last-30-days' | 'last-12-months' = 'last-12-months';

  try {
    const res30 = await fetchLinkedinSsr(searchUrl30d);
    raw30 = res30.count;
    await sleep(350);
    const res12 = await fetchLinkedinSsr(searchUrl12m);
    raw12 = res12.count;

    if (res30.cards.length > 0) {
      activeWindow = 'last-30-days';
      $active = res30.$;
      cardsToInspect = res30.cards;
    } else {
      activeWindow = 'last-12-months';
      $active = res12.$;
      cardsToInspect = res12.cards;
    }
  } catch (err) {
    return {
      channel: 'LinkedIn Ad Library',
      status: 'unverified_gate',
      verified_count: null,
      recency_note: `Network error querying LinkedIn Ad Library: ${err instanceof Error ? err.message : String(err)}`,
      formats: {},
      advertiser_entities: [],
      samples: [],
      filtered_namesakes: [],
      verification_url: searchUrl30d,
      source_mode: 'live_http_error',
    };
  }

  const cardSlices = cardsToInspect.toArray().slice(0, 8);
  const parsedCards = cardSlices.map((cardEl, idx) => {
    const card = $active(cardEl);
    const rawParts: string[] = [];
    card
      .find('*')
      .contents()
      .each((_, node) => {
        if (node.type === 'text') {
          const t = cleanText($active(node).text());
          if (t) rawParts.push(t);
        }
      });
    const parts = rawParts.length ? rawParts : [cleanText(card.text())].filter(Boolean);
    const advertiser = parts[0] || companyName;
    const cardBlob = parts.join(' | ').toLowerCase();

    let detailHref = '';
    card.find('a[href]').each((_, aEl) => {
      const href = $active(aEl).attr('href') || '';
      if (href.includes('/ad-library/detail/')) {
        detailHref = href.split('?')[0];
        if (detailHref.startsWith('/')) {
          detailHref = `https://www.linkedin.com${detailHref}`;
        }
        return false;
      }
      return undefined;
    });
    const adId = detailHref ? detailHref.replace(/\/+$/, '').split('/').pop() || `card-${idx + 1}` : `card-${idx + 1}`;
    return { idx, parts, advertiser, cardBlob, detailHref, adId };
  });

  const detailResults = await Promise.all(
    parsedCards.map((c) =>
      c.detailHref && c.idx < 6
        ? inspectLinkedinDetail(c.detailHref)
        : Promise.resolve({ companyIds: [] as string[], fmt: '', cta: '', headline: '' })
    )
  );

  const verifiedSamples: AdCreativeSample[] = [];
  const filteredNamesakes: string[] = [];
  const formats: Record<string, number> = {};
  const entities: string[] = [];

  for (let i = 0; i < parsedCards.length; i += 1) {
    const { parts, advertiser, cardBlob, detailHref, adId } = parsedCards[i];
    const { companyIds, fmt, cta, headline: detailHeadline } = detailResults[i];

    const idMatch = Boolean(targetPageId && companyIds.includes(targetPageId));
    const slugMatch = Boolean(
      site.linkedin_slug && companyIds.some((c) => c.toLowerCase() === site.linkedin_slug.toLowerCase())
    );
    const promotedMatch =
      cardBlob.includes(`promoted by | ${companyName.toLowerCase()}`) ||
      advertiser.toLowerCase().startsWith(companyName.toLowerCase());
    const unrelatedBrand = UNRELATED_BRANDS.some((bad) => advertiser.toLowerCase().includes(bad));
    const kwMatch = keywords.some((kw) => cardBlob.includes(kw)) && !unrelatedBrand;

    const isTarget =
      idMatch ||
      slugMatch ||
      ((promotedMatch || kwMatch) &&
        !unrelatedBrand &&
        (snapshotLi === null || snapshotLi.exact_domain_ads !== 0));

    if (!isTarget) {
      if (!filteredNamesakes.includes(advertiser)) {
        filteredNamesakes.push(advertiser);
      }
      continue;
    }

    const adFmt =
      fmt || (cardBlob.includes('preview') && cardBlob.includes('pages') ? 'Document Ad' : 'Single Image Ad');
    formats[adFmt] = (formats[adFmt] || 0) + 1;
    if (!entities.includes(advertiser)) {
      entities.push(advertiser);
    }

    const filteredParts = parts
      .slice(1)
      .filter((p) => !['promoted', 'view details', '…see more', 'promoted by'].includes(p.toLowerCase()));
    const body = cleanText(filteredParts[0] || '', 160);
    const headline = detailHeadline || cleanText(filteredParts[1] || '', 85);

    verifiedSamples.push({
      ad_id: adId,
      advertiser,
      ad_format: adFmt,
      headline,
      body_excerpt: body,
      cta,
      detail_url: detailHref || searchUrl30d,
    });
  }

  let verifiedCount: number | null;
  let status: string;
  let note: string;

  if (snapshotLi && snapshotLi.exact_domain_ads === 0) {
    verifiedCount = 0;
    status = 'none';
    const namesakeCnt = (raw30 || 0) > 0 ? raw30 : (raw12 || 0) > 0 ? raw12 : filteredNamesakes.length;
    const windowLbl = (raw30 || 0) > 0 ? 'in last 30d' : 'in 12m';
    note = `0 exact-domain LinkedIn ads; SSR name search '${companyName}' surfaced ${namesakeCnt} unrelated namesake hits ${windowLbl} (${filteredNamesakes.slice(0, 3).join(', ') || 'filtered'})`;
  } else if (snapshotLi && snapshotLi.verified_live_30d_ads === 0 && snapshotLi.verified_12m_ads) {
    verifiedCount = 0;
    status = 'historical_only';
    note = `0 active ads in last 30 days (${snapshotLi.verified_12m_ads} historical LinkedIn ads indexed over 12m)`;
  } else if (verifiedSamples.length > 0) {
    const snapTotal = snapshotLi?.verified_total_ads ?? null;
    if (snapTotal !== null && snapTotal > 0 && activeWindow !== 'last-30-days' && raw30 === null) {
      activeWindow = 'last-30-days';
    }
    verifiedCount =
      snapTotal !== null
        ? snapTotal
        : activeWindow === 'last-30-days' && raw30 !== null
          ? raw30
          : verifiedSamples.length;
    status = activeWindow === 'last-30-days' ? 'active' : 'historical_only';
    note =
      status === 'active'
        ? `${verifiedCount} verified ads in last 30d`
        : `0 ads in last 30d; ${raw12 || verifiedSamples.length} historical ads in 12m`;
  } else {
    verifiedCount = raw30 === 0 || raw30 === null || filteredNamesakes.length > 0 ? 0 : raw30;
    status = 'none';
    note = '0 verified LinkedIn ads found';
    if (filteredNamesakes.length > 0) {
      note += ` (filtered unrelated namesakes: ${filteredNamesakes.slice(0, 3).join(', ')})`;
    }
  }

  return {
    channel: 'LinkedIn Ad Library',
    status,
    verified_count: verifiedCount,
    recency_note: note,
    formats,
    advertiser_entities: entities,
    samples: verifiedSamples,
    filtered_namesakes: filteredNamesakes,
    verification_url: searchUrl30d,
    source_mode: 'live_linkedin_ssr + exact_entity_verification',
  };
}

export async function collectMetaAds(
  companyName: string,
  site: SiteIntel,
  snapshotMeta: VerifiedMetaSnapshot | null = null
): Promise<ChannelEvidence> {
  const metaUrl = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(companyName)}`;
  const metaToken = (process.env.META_ACCESS_TOKEN || '').trim();

  if (metaToken) {
    try {
      const params = new URLSearchParams({
        access_token: metaToken,
        ad_reached_countries: "['US']",
        ad_active_status: 'ACTIVE',
        search_terms: companyName,
        fields: 'id,page_name,ad_creative_bodies,ad_creative_link_titles',
        limit: '10',
      });
      const r = await fetchWithTimeout(`https://graph.facebook.com/v22.0/ads_archive?${params.toString()}`);
      if (r.status === 200) {
        const json = (await r.json()) as { data?: unknown[] };
        const rows = Array.isArray(json.data) ? json.data : [];
        return {
          channel: 'Meta Ad Library',
          status: rows.length > 0 ? 'active' : 'none',
          verified_count: rows.length,
          recency_note: `Live Meta Graph API check: ${rows.length} active ads returned`,
          formats: {},
          advertiser_entities: [],
          samples: [],
          filtered_namesakes: [],
          verification_url: metaUrl,
          source_mode: 'live_meta_graph_api',
        };
      }
    } catch {
      // Fall back to snapshot or pixel forensics
    }
  }

  if (snapshotMeta) {
    const cnt = Number(snapshotMeta.count || 0);
    return {
      channel: 'Meta Ad Library',
      status: snapshotMeta.status || 'none_active',
      verified_count: cnt,
      recency_note: snapshotMeta.note || `${cnt} active Meta/Instagram ads for ${site.domain}`,
      formats: {},
      advertiser_entities: [],
      samples: [],
      filtered_namesakes: [],
      verification_url: metaUrl,
      source_mode: 'verified_domain_lookup_2026-12-16',
    };
  }

  const serpapiKey = (process.env.SERPAPI_API_KEY || '').trim();
  if (serpapiKey) {
    try {
      const params = new URLSearchParams({
        engine: 'meta_ad_library',
        q: companyName,
        country: 'ALL',
        active_status: 'active',
        api_key: serpapiKey,
      });
      const r = await fetchWithTimeout(`https://serpapi.com/search.json?${params.toString()}`);
      if (r.status === 200) {
        const json = (await r.json()) as {
          ads?: Array<{
            page_name?: string;
            ad_archive_id?: string;
            link_url?: string;
            caption?: string;
            snapshot?: { link_url?: string; caption?: string; page_name?: string };
          }>;
        };
        const ads = Array.isArray(json.ads) ? json.ads : [];
        const dom = site.domain.toLowerCase();
        const nameLower = companyName.toLowerCase();
        const matched = ads.filter((ad) => {
          const blob = JSON.stringify(ad).toLowerCase();
          if (blob.includes(dom)) return true;
          const page = (ad.page_name || ad.snapshot?.page_name || '').trim().toLowerCase();
          const link = (ad.link_url || ad.snapshot?.link_url || '').toLowerCase();
          return page === nameLower && (!link || link.includes(dom));
        });
        const count = matched.length;
        return {
          channel: 'Meta Ad Library',
          status: count > 0 ? 'active' : 'none_active',
          verified_count: count,
          recency_note: `Live SerpApi Meta Ad Library check: ${count} exact-domain/brand active ads (${ads.length} raw hits for '${companyName}')`,
          formats: {},
          advertiser_entities: uniqueOrdered(
            matched
              .map((m) => m.page_name || m.snapshot?.page_name || '')
              .filter(Boolean)
          ),
          samples: [],
          filtered_namesakes: [],
          verification_url: metaUrl,
          source_mode: 'live_serpapi_meta_ad_library',
        };
      } else {
        console.warn(`[adside-audit] SerpApi Meta Ad Library returned HTTP ${r.status}`);
      }
    } catch {
      // Fall back to pixel forensics
    }
  }

  const hasMetaPixel = site.pixels_detected.some((p) => p.includes('Meta Pixel'));
  return {
    channel: 'Meta Ad Library',
    status: 'unverified_gate',
    verified_count: null,
    recency_note:
      'Public web endpoint gates unauthenticated bots (set META_ACCESS_TOKEN or SERPAPI_API_KEY for live counts). ' +
      (hasMetaPixel
        ? 'Meta Pixel IS detected on site (retargeting active or staged).'
        : 'No Meta Pixel (fbq) detected on homepage HTML or GTM.'),
    formats: {},
    advertiser_entities: [],
    samples: [],
    filtered_namesakes: [],
    verification_url: metaUrl,
    source_mode: 'pixel_forensics + verification_link',
  };
}

export async function collectGoogleAds(
  site: SiteIntel,
  snapshotGoogle: VerifiedGoogleSnapshot | null = null
): Promise<ChannelEvidence> {
  const transparencyUrl = `https://adstransparency.google.com/?region=anywhere&domain=${encodeURIComponent(site.domain)}`;

  if (snapshotGoogle) {
    const cnt = Number(snapshotGoogle.count || 0);
    const advs = snapshotGoogle.advertisers || {};
    const fmts = snapshotGoogle.formats || {};
    const lastShown = snapshotGoogle.last_shown || '';
    const status = snapshotGoogle.status || (cnt > 0 ? 'active' : 'none');

    let note: string;
    if (cnt === 0) {
      note = `0 ads recorded for domain ${site.domain} on Google Ads Transparency Center`;
    } else {
      const advStr = Object.entries(advs)
        .map(([k, v]) => `${k} (${v})`)
        .join(', ');
      note = `${cnt} creatives under ${advStr}; last shown ${lastShown || 'recently'}`;
      if (snapshotGoogle.note) {
        note += ` — ${snapshotGoogle.note}`;
      }
    }

    const normalizedFormats: Record<string, number> = {};
    for (const [k, v] of Object.entries(fmts)) {
      normalizedFormats[String(k)] = Number(v);
    }

    return {
      channel: 'Google Ads Transparency',
      status,
      verified_count: cnt,
      recency_note: note,
      formats: normalizedFormats,
      advertiser_entities: Object.keys(advs),
      samples: [],
      filtered_namesakes: [],
      verification_url: transparencyUrl,
      source_mode: 'verified_google_transparency_2026-12-16',
    };
  }

  const serpapiKey = (process.env.SERPAPI_API_KEY || '').trim();
  if (serpapiKey) {
    try {
      const params = new URLSearchParams({
        engine: 'google_ads_transparency_center',
        text: site.domain,
        api_key: serpapiKey,
      });
      const r = await fetchWithTimeout(`https://serpapi.com/search.json?${params.toString()}`);
      if (r.status === 200) {
        const json = (await r.json()) as {
          search_information?: { total_results?: number };
          ad_creatives?: Array<{
            advertiser?: string;
            advertiser_id?: string;
            format?: string;
            target_domain?: string;
            last_shown?: string;
          }>;
        };
        const creatives = Array.isArray(json.ad_creatives) ? json.ad_creatives : [];
        const dom = site.domain.toLowerCase();
        const domainFiltered = creatives.filter(
          (c) => !c.target_domain || c.target_domain.toLowerCase().includes(dom)
        );
        const activeList = domainFiltered.length > 0 || creatives.length === 0 ? domainFiltered : [];
        const total =
          activeList.length > 0
            ? typeof json.search_information?.total_results === 'number' &&
              domainFiltered.length === creatives.length
              ? json.search_information.total_results
              : activeList.length
            : 0;
        const formats: Record<string, number> = {};
        const advertisers: string[] = [];
        for (const c of activeList) {
          if (c.format) {
            const fmtKey = c.format.toUpperCase();
            formats[fmtKey] = (formats[fmtKey] || 0) + 1;
          }
          const adv = c.advertiser || c.advertiser_id;
          if (adv && !advertisers.includes(adv)) {
            advertisers.push(adv);
          }
        }
        return {
          channel: 'Google Ads Transparency',
          status: total > 0 ? 'active' : 'none',
          verified_count: total,
          recency_note:
            total > 0
              ? `${total} creatives via SerpApi Google Ads Transparency${advertisers.length ? ` (${advertisers.slice(0, 2).join(', ')})` : ''}`
              : `0 ads returned for ${site.domain} via Google Ads Transparency`,
          formats,
          advertiser_entities: advertisers,
          samples: [],
          filtered_namesakes: [],
          verification_url: transparencyUrl,
          source_mode: 'live_serpapi_google_transparency',
        };
      } else {
        console.warn(`[adside-audit] SerpApi Google Transparency returned HTTP ${r.status}`);
      }
    } catch {
      // Fall back to GTM/AW forensics
    }
  }

  const aw = site.google_ads_aw_ids;
  const hasGads = aw.length > 0 || site.pixels_detected.some((p) => p.includes('Google Ads'));

  return {
    channel: 'Google Ads Transparency',
    status: 'unverified_gate',
    verified_count: null,
    recency_note: hasGads
      ? `Google Ads conversion tags found (${aw.join(', ') || 'via GTM'}); set SERPAPI_API_KEY for live creative counts or inspect Transparency Center.`
      : `No Google Ads (AW-) conversion tag found in homepage HTML or GTM; set SERPAPI_API_KEY or open Transparency Center to confirm ${site.domain}.`,
    formats: {},
    advertiser_entities: [],
    samples: [],
    filtered_namesakes: [],
    verification_url: transparencyUrl,
    source_mode: 'gtm_aw_forensics + verification_link',
  };
}
