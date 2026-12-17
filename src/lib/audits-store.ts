import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CompanyAuditReport,
  PortfolioVerifiedSnapshot,
  ProspectRow,
} from '@/types/adside';
import { normalizeDomainKey, safeSlug } from './audit-agent/utils';
import bundledAudits from '../../data/portfolio_audit_results.json';
import bundledSnapshot from '../../data/portfolio_verified_signals.json';
import bundledShortlist from '../../data/shortlist.json';

export const DEFAULT_AUDIT_CATALOG_PATH = path.join(
  process.cwd(),
  'data',
  'portfolio_audit_results.json'
);
export const DEFAULT_SNAPSHOT_PATH = path.join(
  process.cwd(),
  'data',
  'portfolio_verified_signals.json'
);
export const DEFAULT_AUDITS_OUT_DIR = path.join(process.cwd(), 'audits');

export async function readAuditCatalog(): Promise<CompanyAuditReport[]> {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), 'data', 'portfolio_audit_results.json'),
      'utf-8'
    );
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as CompanyAuditReport[];
    }
  } catch {
    // Fall back to bundled data when file is absent or unreadable
  }
  return bundledAudits as unknown as CompanyAuditReport[];
}

export async function findAuditBySlugOrDomain(
  slugOrDomain: string
): Promise<CompanyAuditReport | null> {
  const reports = await readAuditCatalog();
  const target = slugOrDomain.trim().toLowerCase();
  return (
    reports.find(
      (r) =>
        safeSlug(r.company_name) === target ||
        normalizeDomainKey(r.domain) === normalizeDomainKey(target)
    ) || null
  );
}

export async function readVerifiedSnapshot(): Promise<PortfolioVerifiedSnapshot | null> {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), 'data', 'portfolio_verified_signals.json'),
      'utf-8'
    );
    return JSON.parse(raw) as PortfolioVerifiedSnapshot;
  } catch {
    return bundledSnapshot as PortfolioVerifiedSnapshot;
  }
}

export async function readShortlistData(): Promise<ProspectRow[]> {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), 'data', 'shortlist.json'),
      'utf-8'
    );
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as ProspectRow[];
    }
  } catch {
    // Fall back to bundled shortlist JSON
  }
  return bundledShortlist as ProspectRow[];
}

export async function mergeAuditCatalog(
  newReports: CompanyAuditReport[]
): Promise<{ merged: CompanyAuditReport[]; persistedToDisk: boolean }> {
  const existing = await readAuditCatalog();
  const byDomain = new Map<string, CompanyAuditReport>();

  for (const item of existing) {
    if (item && item.domain) {
      byDomain.set(normalizeDomainKey(item.domain), item);
    }
  }
  for (const rep of newReports) {
    byDomain.set(normalizeDomainKey(rep.domain), rep);
  }

  const merged = Array.from(byDomain.values());
  let persistedToDisk = false;
  try {
    await fs.mkdir(path.join(process.cwd(), 'data'), { recursive: true });
    await fs.writeFile(
      path.join(process.cwd(), 'data', 'portfolio_audit_results.json'),
      JSON.stringify(merged, null, 2),
      'utf-8'
    );
    persistedToDisk = true;
  } catch {
    // Serverless environments may have read-only filesystems
    persistedToDisk = false;
  }

  return { merged, persistedToDisk };
}
