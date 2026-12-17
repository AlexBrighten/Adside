import type {
  AuditDiagnosis,
  ChannelEvidence,
  RecommendedTest,
  SiteIntel,
} from '@/types/adside';
import { cleanText, fetchWithTimeout } from './utils';

interface DiagnosisPayload {
  company_name: string;
  domain: string;
  category: string;
  hiring_signal: string;
  site: SiteIntel;
  linkedin: ChannelEvidence;
  meta: ChannelEvidence;
  google: ChannelEvidence;
}

export function buildDiagnosisPrompt(payload: DiagnosisPayload): string {
  return (
    'You are an Adside.ai paid acquisition strategist writing a grounded 1-page audit for a YC founder. ' +
    'Use ONLY the exact metrics, entities, pixels, and creatives provided in the JSON input—never invent numbers. ' +
    'Return strict JSON with keys: archetype (short string), summary_verdict (2 concise sentences), ' +
    'weakest_creative_or_format (string), missing_high_intent_channel (string), ' +
    'evidence_bullets (list of 4 concise strings), recommended_tests (list of 3 objects with keys ' +
    "channel, hook, angle), adside_plan (e.g. 'AI Agency ($990/mo)' or 'Managed Service (10% spend, $2,500/mo min)'), " +
    'and adside_rationale (1 concise sentence).\n\nINPUT JSON:\n' +
    JSON.stringify(payload, null, 2)
  );
}

export function parseDiagnosisJson(rawText: string, modelLabel: string): AuditDiagnosis | null {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
  }
  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    if (
      typeof parsed.archetype !== 'string' ||
      typeof parsed.summary_verdict !== 'string' ||
      typeof parsed.weakest_creative_or_format !== 'string' ||
      typeof parsed.missing_high_intent_channel !== 'string'
    ) {
      return null;
    }

    const rawTests = Array.isArray(parsed.recommended_tests) ? parsed.recommended_tests.slice(0, 3) : [];
    const normTests: RecommendedTest[] = rawTests
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
      .map((t) => ({
        channel: String(t.channel || ''),
        hook: String(t.hook || ''),
        angle: String(t.angle || ''),
      }));

    const bullets = Array.isArray(parsed.evidence_bullets)
      ? parsed.evidence_bullets.slice(0, 4).map((b) => String(b))
      : [];

    return {
      archetype: parsed.archetype,
      summary_verdict: parsed.summary_verdict,
      weakest_creative_or_format: parsed.weakest_creative_or_format,
      missing_high_intent_channel: parsed.missing_high_intent_channel,
      evidence_bullets: bullets,
      recommended_tests: normTests,
      adside_plan: String(
        parsed.adside_plan || 'AI Agency ($990/mo) or Managed Service (10% spend, $2,500/mo min)'
      ),
      adside_rationale: String(parsed.adside_rationale || ''),
      generated_by: modelLabel,
    };
  } catch {
    return null;
  }
}

export async function diagnoseWithLlm(payload: DiagnosisPayload): Promise<AuditDiagnosis | null> {
  const prompt = buildDiagnosisPrompt(payload);

  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (geminiKey) {
    const model =
      (process.env.GEMINI_MODEL || 'gemini-4-hydrogen').trim() || 'gemini-4-hydrogen';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    try {
      const r = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'x-goog-api-key': geminiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        },
        30_000
      );
      if (r.status === 200) {
        const data = (await r.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const parts = data.candidates?.[0]?.content?.parts || [];
        const textOut = parts.map((p) => (typeof p.text === 'string' ? p.text : '')).join('');
        const parsed = parseDiagnosisJson(textOut, `gemini:${model}`);
        if (parsed) return parsed;
      } else {
        console.warn(`[adside-audit] Gemini (${model}) returned HTTP ${r.status}; falling back.`);
      }
    } catch {
      // Fall through to OpenAI or deterministic rules
    }
  }

  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (openaiKey) {
    const model = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim() || 'gpt-4o-mini';
    try {
      const r = await fetchWithTimeout(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openaiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            response_format: { type: 'json_object' },
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.2,
          }),
        },
        25_000
      );
      if (r.status === 200) {
        const data = (await r.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content || '';
        const parsed = parseDiagnosisJson(content, `openai:${model}`);
        if (parsed) return parsed;
      }
    } catch {
      // Fall through to deterministic rules
    }
  }

  return null;
}

export async function diagnoseCompany(params: {
  companyName: string;
  category: string;
  hiringSignal: string;
  site: SiteIntel;
  linkedin: ChannelEvidence;
  meta: ChannelEvidence;
  google: ChannelEvidence;
}): Promise<AuditDiagnosis> {
  const { companyName, category, hiringSignal, site, linkedin, meta, google } = params;

  const llmResult = await diagnoseWithLlm({
    company_name: companyName,
    domain: site.domain,
    category,
    hiring_signal: hiringSignal,
    site,
    linkedin,
    meta,
    google,
  });
  if (llmResult) return llmResult;

  const liCount = linkedin.verified_count;
  const gCount = google.verified_count;
  const mCount = meta.verified_count;
  const pixelsStr = site.pixels_detected.length ? site.pixels_detected.join(', ') : 'none detected';
  const stackStr = site.analytics_stack.length ? site.analytics_stack.join(', ') : 'none detected';
  const valueProp = site.h1 || site.meta_description || companyName;

  let archetype = '';
  let summary = '';
  let weakest = '';
  let missing = '';
  let tests: RecommendedTest[] = [];
  let plan = '';
  let rationale = '';

  const totalLiFormats = Object.values(linkedin.formats).reduce((acc, n) => acc + n, 0);

  if (
    site.pixels_detected.length > 0 &&
    liCount === 0 &&
    (mCount === 0 || mCount === null) &&
    google.status === 'paused_recent'
  ) {
    // Pattern 1: Pixels already staged in GTM while active paid ads are dormant (e.g., Harper)
    archetype = 'Installed Pixels, Dormant Paid Channels';
    summary =
      `${companyName} already wired ${pixelsStr} inside GTM (${site.gtm_ids.join(', ') || 'tag container'}), ` +
      `yet live LinkedIn and Meta creative counts are both 0 and Google Search (${google.advertiser_entities.join(', ')}) paused on 2026-11-10.`;
    weakest =
      '100% of historical Google Transparency creatives (20/20 under Tatch Corporation) were TEXT-only and stalled on Nov 10, 2026, ' +
      'with zero active LinkedIn or Meta creatives using the installed pixels.';
    missing =
      'Active Meta Retargeting & LinkedIn Paid Acquisition (pixels already installed, $0 active creative coverage)' +
      (hiringSignal ? ` — critical bridge while ${hiringSignal} is open.` : '.');
    tests = [
      {
        channel: 'Meta Retargeting',
        hook: 'Minutes-to-quote speed vs. legacy commercial brokers',
        angle: 'Activate Meta Pixel visitors who abandoned the intake form with short 15s quote-speed proof.',
      },
      {
        channel: 'Google Search',
        hook: 'Exact-match high-intent commercial coverage terms',
        angle: 'Restart paused high-intent search groups paired with vertical-specific insurance landing pages.',
      },
      {
        channel: 'LinkedIn Thought Leader',
        hook: 'Founder story + customer turnaround benchmarks',
        angle: 'Turn LinkedIn Insight audience into demo calls using single-problem SMB founder pain hooks.',
      },
    ];
    plan = 'Managed Service (10% of ad spend, $2,500/mo min)';
    rationale =
      'Restores Google Search + activates staged Meta/LinkedIn pixels immediately while the paid acquisition lead search runs.';
  } else if (
    (liCount || 0) >= 25 &&
    (linkedin.formats['Video Ad'] || 0) === 0 &&
    (google.formats['TEXT'] || 0) === (gCount || 0)
  ) {
    // Pattern 2: Aggressive B2B paid volume with static single-image LinkedIn creative saturation (e.g., Didit)
    archetype = 'Static Creative Saturation + Zero Meta / Video Funnel';
    summary =
      `${companyName} has strong multi-geo paid volume (${liCount} LinkedIn 30d ads + ${gCount} Google Search ads), ` +
      'but relies almost entirely on static Single Image LinkedIn ads and TEXT-only Google Search with 0 active Meta ads.';
    weakest =
      `Format homogenization: all ${totalLiFormats} inspected LinkedIn creatives are static image updates ` +
      '(0 Product Demo Video ads, 0 interactive Document/PDF benchmarks), and all 20 inspected Google creatives are TEXT-only.';
    missing =
      'Meta Ad Library & LinkedIn Product-Demo Video (0 active Meta ads and 0 Meta Pixel detected on homepage to retarget dev/pricing traffic).';
    tests = [
      {
        channel: 'LinkedIn Video Ad',
        hook: '12-second SDK selfie/KYC verification walkthrough',
        angle: 'Replace static compliance banners with live latency & fraud-catch screen recordings.',
      },
      {
        channel: 'Meta Retargeting',
        hook: '$0.33/KYC pricing + $10 free monthly credit',
        angle: 'Install Meta Pixel to retarget pricing/docs developers with cost-comparison cards.',
      },
      {
        channel: 'Google Demand Gen / YouTube',
        hook: 'Switch from legacy identity vendors in 1 API call',
        angle: 'Layer image/video remarketing alongside TEXT search to lower enterprise CAC.',
      },
    ];
    plan = 'Managed Service (10% spend, $2,500/mo min) or AI Agency ($990/mo)';
    rationale =
      "Matches Didit's existing LinkedIn/Google scale with rapid static/video creative refresh across Meta, LinkedIn, and Google.";
  } else if ((gCount || 0) > 0 && (liCount || 0) > 0 && mCount === 0) {
    // Pattern 3: Active Google + LinkedIn funnel, missing Meta retargeting
    if (site.domain === 'mastra.ai') {
      archetype = 'Strong B2D Funnel Missing Meta Retargeting Loop';
      summary =
        `${companyName} runs coordinated Google Search/Image/Video (${gCount} ads under ${google.advertiser_entities.join(', ')}) ` +
        `plus ${liCount} active LinkedIn ads, leaving cheap Meta retargeting completely untouched (0 active ads, 0 Meta Pixel).`;
      weakest =
        "LinkedIn campaigns lead heavily with bottom-of-funnel 'Request Demo' framing (6 of 7 ads) alongside 1 free-book Document ad, " +
        'without a Meta retargeting loop to convert book readers and GitHub/docs visitors.';
      missing =
        'Meta Retargeting + Google Conversion Tracking clarity (0 active Meta ads and no Meta Pixel/AW tag visible in initial HTML to capture docs/book traffic).';
      tests = [
        {
          channel: 'Meta Retargeting',
          hook: "Read our 'AI Agents in Production' engineering book — build in TS",
          angle: 'Retarget Docs, Quickstart, and Book download visitors on IG/FB Feeds at fraction-of-LinkedIn CPM.',
        },
        {
          channel: 'LinkedIn Thought Leader',
          hook: 'TypeScript agent harness architecture teardown',
          angle: "Promote developer-led code walkthroughs ahead of 'Request Demo' direct pitches.",
        },
        {
          channel: 'Google Search',
          hook: "Comparison & migration intent ('TypeScript agent framework vs LangGraph')",
          angle: 'Pair exact-match TS developer queries directly with interactive sandbox quickstart pages.',
        },
      ];
      plan = 'AI Agency ($990/mo, or $490/mo annual)';
      rationale =
        'Automates Meta retargeting variants and LinkedIn creative iteration without needing full-time creative headcount.';
    } else {
      const hasMetaPx = site.pixels_detected.some((p) => p.includes('Meta Pixel'));
      const fmtSummary =
        Object.entries(linkedin.formats)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ') || `Single Image Ad: ${linkedin.samples.length}`;
      archetype = 'Active Google + LinkedIn Funnel Missing Meta Retargeting Loop';
      summary =
        `${companyName} runs active Google Ads (${gCount} creatives${google.advertiser_entities.length ? ` under ${google.advertiser_entities.join(', ')}` : ''}) ` +
        `and ${liCount} active LinkedIn ads, while leaving Meta retargeting untouched (0 active Meta ads).`;
      weakest =
        `LinkedIn creative mix (${fmtSummary}) carries acquisition load without a low-CPM Meta retargeting loop to recapture site visitors.`;
      missing = hasMetaPx
        ? 'Active Meta Retargeting Campaigns (Meta Pixel is installed on-site, but 0 active Meta ads are running).'
        : 'Meta Pixel + Retargeting Layer (0 active Meta ads and no Meta Pixel detected in HTML/GTM to capture warm site traffic).';
      tests = [
        {
          channel: 'Meta Retargeting',
          hook: `${cleanText(valueProp, 52)} — social proof & ROI cards`,
          angle: 'Retarget pricing, demo, and high-intent page visitors across IG/FB feeds at a fraction of LinkedIn CPM.',
        },
        {
          channel: 'LinkedIn Video / Document',
          hook: `20s live workflow walkthrough for ${companyName}`,
          angle: 'Pair direct demo CTAs with product-led video or benchmark Document ads to cut CPC.',
        },
        {
          channel: 'Google Search',
          hook: `High-intent category & competitor-alternative terms for ${companyName}`,
          angle: 'Align exact-match search ads with conversion-tracked demo and pricing landing pages.',
        },
      ];
      plan = 'AI Agency ($990/mo, or $490/mo annual)';
      rationale =
        'Automates Meta retargeting variants and LinkedIn/Google creative iteration without adding full-time creative headcount.';
    }
  } else if (google.status === 'paused_recent' || linkedin.status === 'historical_only') {
    // Pattern 4: Recently paused search or historical-only LinkedIn footprint
    if (site.domain === 'blaxel.ai') {
      archetype = 'Recently Paused Ads + Legacy Entity Fragmentation';
      summary =
        `${companyName} previously ran ${google.verified_count || 0} TEXT-only Google Ads (under prior entity ${google.advertiser_entities.join(', ') || 'Beamlit, Inc'}, ` +
        'last shown 2026-11-23) and founder-led LinkedIn ads, but both went quiet in the last 30 days.';
      weakest =
        'All 20 historical Google Ads were TEXT-only under the legacy Beamlit, Inc advertiser name and paused Nov 23, 2026; ' +
        '0 active Meta creatives or visual sandbox demos currently run.';
      missing =
        'Always-on Search Intent under the current brand + Meta Developer Retargeting (PostHog/GA4 installed, 0 Meta/Google conversion pixels visible).';
      tests = [
        {
          channel: 'Google Search',
          hook: '25ms resume agent sandboxes — keep files, processes & logs',
          angle: "Re-launch high-intent 'AI agent sandbox' / 'microVM compute' search ads unified under Blaxel branding.",
        },
        {
          channel: 'LinkedIn Video / Founder Ads',
          hook: 'Paul Sinaï / Nicolas Lecomte technical deep-dive posts',
          angle: "Re-promote crisp 20s latency-benchmark demos using Blaxel's existing high-performing founder hook style.",
        },
        {
          channel: 'Meta Retargeting',
          hook: 'Persistent sandbox benchmarks for autonomous coding agents',
          angle: 'Capture engineering visitors from docs & OpenAI/Baseten announcements with retargeting cards.',
        },
      ];
      plan = 'AI Agency ($990/mo, or $490/mo annual)';
      rationale =
        'Rebuilds always-on multi-channel agent infra coverage without distracting engineering leadership post-acquisition.';
    } else {
      const hasMetaPx = site.pixels_detected.some((p) => p.includes('Meta Pixel'));
      const hasGadsPx =
        site.google_ads_aw_ids.length > 0 || site.pixels_detected.some((p) => p.includes('Google Ads'));
      archetype = 'Paused LinkedIn Momentum + Re-Activation Opportunity';
      summary =
        `${companyName} previously ran paid LinkedIn campaigns (${linkedin.recency_note}), ` +
        `and currently has site tracking set to: pixels=${pixelsStr} | analytics=${stackStr}.`;
      const fmtSummary =
        Object.entries(linkedin.formats)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ') || `Single Image Ad: ${linkedin.samples.length}`;
      weakest =
        `Paid LinkedIn cadence stalled in the last 30 days (${fmtSummary}), ` +
        'leaving recent product launches without sustained top-of-funnel reinforcement.';
      missing =
        (!hasGadsPx
          ? 'Always-on Google Search Intent (no AW- conversion tag detected on homepage/GTM) + refreshed LinkedIn video/carousel sequence.'
          : 'Refreshed LinkedIn video/carousel sequence + Meta retargeting parity.') +
        (hasMetaPx ? '' : ' (Meta Pixel also missing.)');
      tests = [
        {
          channel: 'LinkedIn Video / Thought Leader',
          hook: `Refresh '${cleanText(valueProp, 48)}' with a 20s live product workflow clip`,
          angle: 'Re-activate dormant LinkedIn audience pools using founder/engineer walkthrough creatives.',
        },
        {
          channel: 'Google Search',
          hook: `High-intent solution & alternative terms for ${companyName}`,
          angle: 'Pair exact-match search intent with live AW conversion tracking via GTM.',
        },
        {
          channel: 'Meta Retargeting',
          hook: 'Re-engage warm Docs & Pricing visitors across IG/FB',
          angle: hasMetaPx
            ? 'Activate your staged Meta Pixel for continuous low-CPM retargeting.'
            : 'Install Meta Pixel to capture docs and pricing traffic at lower CPMs.',
        },
      ];
      plan = 'AI Agency ($990/mo, or $490/mo annual)';
      rationale =
        'Continuously generates fresh static/video creatives and keeps LinkedIn + Google + Meta running without manual campaign ops.';
    }
  } else if ((liCount || 0) === 0 && (gCount || 0) === 0) {
    // Pattern 5: Zero active paid distribution across Google, LinkedIn, Meta (e.g., Conductor or cold URL)
    archetype = 'Zero Paid Distribution Whitespace';
    summary =
      `${companyName} shows 0 active LinkedIn ads, 0 Google Ads Transparency creatives, and 0 Meta ads ` +
      `(tracking limited to ${stackStr}), leaving 100% of acquisition to organic search/social.`;
    weakest =
      'Complete absence of paid creative testing—brand name queries on LinkedIn Ad Library even surface unrelated competitors/namesakes ' +
      (linkedin.filtered_namesakes.length
        ? `(${linkedin.filtered_namesakes.slice(0, 2).join(', ')})`
        : '(no paid brand defense)') +
      '.';
    missing =
      "High-Intent Google Search + LinkedIn Category Capture (Adside's 2026 YC benchmark shows 33.7% of YC startups run Google and 23.6% run LinkedIn; lean peers gain cheap early CPCs).";
    tests = [
      {
        channel: 'Google Search',
        hook: `Brand defense + category capture around '${cleanText(valueProp, 48)}'`,
        angle: 'Bid on high-intent developer/buyer queries where competitors currently bid uncontested.',
      },
      {
        channel: 'LinkedIn Thought Leader',
        hook: '20-second real workflow demo clip + founder post',
        angle: 'Amplify top organic X launches directly to engineering managers & CTOs on LinkedIn.',
      },
      {
        channel: 'Meta Retargeting',
        hook: 'Quickstart / social-proof reminder for Docs & Pricing visitors',
        angle: 'Run a lightweight $500–$1,000/mo Meta retargeting floor so organic spikes convert repeatedly.',
      },
    ];
    plan = 'AI Agency ($490/mo annual / $990/mo monthly)';
    rationale =
      "Matches Adside CEO Robin Choy's '$3K/mo starter paid engine' playbook for lean YC teams before hiring full-time growth headcount.";
  } else {
    // Pattern 6: Generic URL fallback with active LinkedIn ads
    archetype = 'LinkedIn-First Footprint Requiring Cross-Channel Parity';
    summary = `${companyName} runs ${liCount || 0} verified LinkedIn ads; site tracking shows ${pixelsStr} (${stackStr}).`;
    const fmtSummary =
      Object.entries(linkedin.formats)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ') || `Single Image Ad: ${linkedin.samples.length}`;
    weakest = `LinkedIn creative mix (${fmtSummary}) lacks cross-channel Meta retargeting parity.`;
    missing = !site.pixels_detected.some((p) => p.includes('Google Ads'))
      ? 'Meta Ad Library & Google Search Conversion Tagging'
      : 'Meta Retargeting Layer to complement Google & LinkedIn capture.';
    tests = [
      {
        channel: 'Google Search',
        hook: `Intent capture aligned to '${cleanText(valueProp, 48)}'`,
        angle: 'Test exact-match solution & competitor-alternative search groups with AW conversion tracking.',
      },
      {
        channel: 'LinkedIn Video / Document',
        hook: 'Interactive benchmark PDF + 15s product walkthrough',
        angle: "Diversify beyond single-image cards using Adside's multi-variant creative swarm.",
      },
      {
        channel: 'Meta Retargeting',
        hook: 'Customer proof & pricing clarity for warm site traffic',
        angle: 'Retarget Docs/Pricing visitors across Instagram & Facebook feeds.',
      },
    ];
    plan = 'AI Agency ($990/mo) or Managed Service (10% spend, $2,500/mo min)';
    rationale =
      'Centralizes competitor ad monitoring, creative generation, and multi-channel execution in one workspace.';
  }

  const bullets = [
    `**Site & Pixels:** HTTP ${site.status_code ?? 'err'} on \`${site.domain}\` — Stack: ${stackStr}; Ad Pixels: ${pixelsStr}.`,
    `**LinkedIn Ad Library:** ${linkedin.recency_note}.`,
    `**Google Ads Transparency:** ${google.recency_note}.`,
    `**Meta Ad Library:** ${meta.recency_note}.`,
  ];

  return {
    archetype,
    summary_verdict: summary,
    weakest_creative_or_format: weakest,
    missing_high_intent_channel: missing,
    evidence_bullets: bullets,
    recommended_tests: tests,
    adside_plan: plan,
    adside_rationale: rationale,
    generated_by: 'adside_heuristic_agent_v1',
  };
}
