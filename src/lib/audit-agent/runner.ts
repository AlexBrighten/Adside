import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CompanyAuditReport,
  PortfolioVerifiedSnapshot,
  ProspectRow,
} from '@/types/adside';
import {
  collectGoogleAds,
  collectLinkedinAds,
  collectMetaAds,
  collectSiteAndPixels,
} from './collectors';
import { diagnoseCompany } from './diagnose';
import {
  renderHtmlAudit,
  renderMarkdownAudit,
  renderPortfolioShowcase,
} from './renderers';
import {
  assertSafePublicUrl,
  formatUtcTimestamp,
  inferCompanyName,
  normalizeDomainKey,
  safeSlug,
} from './utils';

export const PORTFOLIO_BATCH_TARGETS: Array<{ url: string; company: string }> = [
  { url: 'https://mastra.ai', company: 'Mastra' },
  { url: 'https://www.conductor.build', company: 'Conductor' },
  { url: 'https://blaxel.ai', company: 'Blaxel' },
  { url: 'https://didit.me', company: 'Didit' },
  { url: 'https://harperinsure.com', company: 'Harper' },
];

export interface RunAuditOptions {
  explicitName?: string | null;
  snapshotData?: PortfolioVerifiedSnapshot | null;
  shortlistMatch?: ProspectRow | null;
  linkedinId?: string | null;
  enforcePublicUrl?: boolean;
}

export async function runAudit(
  rawUrl: string,
  options: RunAuditOptions = {}
): Promise<CompanyAuditReport> {
  const {
    explicitName = null,
    snapshotData = null,
    shortlistMatch = null,
    linkedinId = null,
    enforcePublicUrl = false,
  } = options;

  if (enforcePublicUrl) {
    assertSafePublicUrl(rawUrl);
  }

  const site = await collectSiteAndPixels(rawUrl);
  const domMeta = snapshotData?.domains?.[site.domain] || {};

  const companyName =
    explicitName?.trim() ||
    domMeta.company_name ||
    shortlistMatch?.company_name ||
    inferCompanyName(site.domain, site);

  const portfolioTrack =
    domMeta.portfolio_track ||
    (shortlistMatch
      ? `${shortlistMatch.stage_or_batch} · #${shortlistMatch.priority_order} Shortlist`
      : 'Custom Prospect URL');

  const category =
    domMeta.category ||
    shortlistMatch?.segment ||
    'B2B / Software Prospect';

  const hiringSignal =
    domMeta.hiring_signal ||
    (shortlistMatch
      ? `${shortlistMatch.hiring_role_or_adside_use_case} (${shortlistMatch.posted_salary}, ${shortlistMatch.trigger_type})`
      : '');

  const snapLi = domMeta.linkedin ? { ...domMeta.linkedin } : {};
  if (linkedinId && linkedinId.trim()) {
    snapLi.page_id = linkedinId.trim();
  }

  const [linkedin, meta, google] = await Promise.all([
    collectLinkedinAds(
      companyName,
      site,
      Object.keys(snapLi).length > 0 ? snapLi : null
    ),
    collectMetaAds(companyName, site, domMeta.meta || null),
    collectGoogleAds(site, domMeta.google || null),
  ]);

  const diagnosis = await diagnoseCompany({
    companyName,
    category,
    hiringSignal,
    site,
    linkedin,
    meta,
    google,
  });

  return {
    company_name: companyName,
    domain: site.domain,
    portfolio_track: portfolioTrack,
    category,
    generated_at: formatUtcTimestamp(),
    site,
    linkedin,
    meta,
    google,
    diagnosis,
    hiring_signal: hiringSignal,
  };
}

export async function runPortfolioBatch(
  snapshotData: PortfolioVerifiedSnapshot | null = null,
  shortlistRows: ProspectRow[] = []
): Promise<CompanyAuditReport[]> {
  const byDomain = new Map(
    shortlistRows.map((r) => [normalizeDomainKey(r.domain), r])
  );
  const reports: CompanyAuditReport[] = [];
  for (const target of PORTFOLIO_BATCH_TARGETS) {
    const key = normalizeDomainKey(target.url);
    reports.push(
      await runAudit(target.url, {
        explicitName: target.company,
        snapshotData,
        shortlistMatch: byDomain.get(key) || null,
      })
    );
  }
  return reports;
}

export async function runShortlistBatch(
  rows: ProspectRow[],
  snapshotData: PortfolioVerifiedSnapshot | null = null,
  concurrency = 3
): Promise<CompanyAuditReport[]> {
  const seen = new Set<string>();
  const uniqueRows: ProspectRow[] = [];
  for (const row of rows) {
    const key = normalizeDomainKey(row.domain);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueRows.push(row);
  }

  const results: Array<CompanyAuditReport | undefined> = new Array(uniqueRows.length);
  let cursor = 0;

  const workers = Array.from(
    { length: Math.min(Math.max(1, concurrency), uniqueRows.length) },
    async () => {
      while (cursor < uniqueRows.length) {
        const idx = cursor;
        cursor += 1;
        const row = uniqueRows[idx];
        results[idx] = await runAudit(`https://${normalizeDomainKey(row.domain)}`, {
          explicitName: row.company_name,
          snapshotData,
          shortlistMatch: row,
        });
      }
    }
  );

  await Promise.all(workers);
  return results.filter((r): r is CompanyAuditReport => Boolean(r));
}

export async function saveAuditOutputs(
  reports: CompanyAuditReport[],
  outDir: string,
  options: { format?: 'md' | 'html' | 'all'; includePortfolioIndex?: boolean } = {}
): Promise<string[]> {
  const { format = 'all', includePortfolioIndex = false } = options;
  await fs.mkdir(outDir, { recursive: true });
  const written: string[] = [];
  const backHref = includePortfolioIndex ? 'index.html' : null;

  for (const rep of reports) {
    const slug = safeSlug(rep.company_name);
    if (format === 'md' || format === 'all') {
      const mdPath = path.join(outDir, `${slug}_audit.md`);
      await fs.writeFile(mdPath, renderMarkdownAudit(rep), 'utf-8');
      written.push(mdPath);
    }
    if (format === 'html' || format === 'all') {
      const htmlPath = path.join(outDir, `${slug}_audit.html`);
      await fs.writeFile(htmlPath, renderHtmlAudit(rep, backHref), 'utf-8');
      written.push(htmlPath);
    }
  }

  if (includePortfolioIndex && (format === 'html' || format === 'all')) {
    const idxPath = path.join(outDir, 'index.html');
    await fs.writeFile(idxPath, renderPortfolioShowcase(reports), 'utf-8');
    written.push(idxPath);
  }

  if (includePortfolioIndex) {
    const jsonPath = path.join(outDir, 'portfolio_audit_results.json');
    await fs.writeFile(jsonPath, JSON.stringify(reports, null, 2), 'utf-8');
    written.push(jsonPath);
  }

  return written;
}
