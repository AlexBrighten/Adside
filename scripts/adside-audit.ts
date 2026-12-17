import fs from 'node:fs';
import path from 'node:path';
import type { CompanyAuditReport } from '../src/types/adside';
import {
  DEFAULT_AUDIT_CATALOG_PATH,
  DEFAULT_AUDITS_OUT_DIR,
  mergeAuditCatalog,
  readShortlistData,
  readVerifiedSnapshot,
} from '../src/lib/audits-store';
import {
  runAudit,
  runPortfolioBatch,
  runShortlistBatch,
  saveAuditOutputs,
} from '../src/lib/audit-agent/runner';
import { normalizeDomainKey } from '../src/lib/audit-agent/utils';

function loadEnvFile(filePath: string): void {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

interface CliArgs {
  url?: string;
  company?: string;
  linkedinId?: string;
  portfolioBatch: boolean;
  shortlistBatch: boolean;
  noSnapshot: boolean;
  format: 'md' | 'html' | 'all';
  out: string;
  syncDashboard: boolean;
  noSync: boolean;
  json: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    portfolioBatch: false,
    shortlistBatch: false,
    noSnapshot: false,
    format: 'all',
    out: DEFAULT_AUDITS_OUT_DIR,
    syncDashboard: false,
    noSync: false,
    json: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const tok = argv[i];
    if (tok === '--url') args.url = argv[++i];
    else if (tok === '--company') args.company = argv[++i];
    else if (tok === '--linkedin-id') args.linkedinId = argv[++i];
    else if (tok === '--portfolio-batch') args.portfolioBatch = true;
    else if (tok === '--shortlist-batch') args.shortlistBatch = true;
    else if (tok === '--no-snapshot') args.noSnapshot = true;
    else if (tok === '--format') {
      const f = argv[++i];
      if (f === 'md' || f === 'html' || f === 'all') args.format = f;
    } else if (tok === '--out') args.out = argv[++i] || DEFAULT_AUDITS_OUT_DIR;
    else if (tok === '--sync-dashboard') args.syncDashboard = true;
    else if (tok === '--no-sync') args.noSync = true;
    else if (tok === '--json') args.json = true;
  }

  return args;
}

async function main(): Promise<void> {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, '.env.local'));
  loadEnvFile(path.join(rootDir, '.env'));

  const args = parseArgs(process.argv.slice(2));
  if (!args.url && !args.portfolioBatch && !args.shortlistBatch) {
    console.error(
      'Usage: npm run audit -- --url <prospect_url> [--company Name] [--sync-dashboard] | --portfolio-batch | --shortlist-batch'
    );
    process.exit(1);
  }

  const [snapshot, shortlistRows] = await Promise.all([
    args.noSnapshot ? Promise.resolve(null) : readVerifiedSnapshot(),
    readShortlistData(),
  ]);

  let reports: CompanyAuditReport[] = [];
  let written: string[] = [];

  if (args.shortlistBatch) {
    reports = await runShortlistBatch(shortlistRows, snapshot);
    written = await saveAuditOutputs(reports, args.out, {
      format: args.format,
      includePortfolioIndex: false,
    });
  } else if (args.portfolioBatch) {
    reports = await runPortfolioBatch(snapshot, shortlistRows);
    written = await saveAuditOutputs(reports, args.out, {
      format: args.format,
      includePortfolioIndex: true,
    });
  } else if (args.url) {
    const targetKey = normalizeDomainKey(args.url);
    const shortlistMatch =
      shortlistRows.find((r) => normalizeDomainKey(r.domain) === targetKey) || null;
    const rep = await runAudit(args.url, {
      explicitName: args.company,
      snapshotData: snapshot,
      shortlistMatch,
      linkedinId: args.linkedinId,
    });
    reports = [rep];
    written = await saveAuditOutputs(reports, args.out, {
      format: args.format,
      includePortfolioIndex: false,
    });
  }

  if (args.syncDashboard || ((args.portfolioBatch || args.shortlistBatch) && !args.noSync)) {
    await mergeAuditCatalog(reports);
    written.push(DEFAULT_AUDIT_CATALOG_PATH);
  }

  if (args.json) {
    console.log(JSON.stringify(reports, null, 2));
  } else {
    for (const rep of reports) {
      console.log(`[AUDIT] ${rep.company_name} (${rep.domain}) -> ${rep.diagnosis.archetype}`);
      console.log(`  Pixels  : ${rep.site.pixels_detected.join(', ') || 'None'}`);
      console.log(`  LinkedIn: ${rep.linkedin.recency_note}`);
      console.log(`  Google  : ${rep.google.recency_note}`);
      console.log(`  Meta    : ${rep.meta.recency_note}`);
      console.log(`  Gap     : ${rep.diagnosis.missing_high_intent_channel}`);
    }
    console.log('\nGenerated files:');
    for (const p of written) {
      console.log(` - ${p}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
