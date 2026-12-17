import { metric } from '@vercel/functions';
import {
  mergeAuditCatalog,
  readShortlistData,
  readVerifiedSnapshot,
} from '@/lib/audits-store';
import {
  runAudit,
  runPortfolioBatch,
  runShortlistBatch,
} from '@/lib/audit-agent/runner';
import { normalizeDomainKey } from '@/lib/audit-agent/utils';

interface RunAuditRequestBody {
  url?: string;
  company?: string;
  linkedinId?: string;
  portfolioBatch?: boolean;
  shortlistBatch?: boolean;
  useSnapshot?: boolean;
  syncCatalog?: boolean;
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  let mode: 'single' | 'batch' | 'shortlist_batch' = 'single';

  try {
    const body = (await request.json().catch(() => ({}))) as RunAuditRequestBody;
    mode = body.shortlistBatch
      ? 'shortlist_batch'
      : body.portfolioBatch
        ? 'batch'
        : 'single';
    const useSnapshot = body.useSnapshot !== false;
    const syncCatalog = body.syncCatalog !== false;

    if (!body.portfolioBatch && !body.shortlistBatch && (!body.url || !body.url.trim())) {
      metric('adside.audit.completed', 1, { outcome: 'bad_request', mode });
      return Response.json(
        { error: 'Provide a prospect URL, portfolioBatch: true, or shortlistBatch: true.' },
        { status: 400 }
      );
    }

    const [snapshot, shortlistRows] = await Promise.all([
      useSnapshot ? readVerifiedSnapshot() : Promise.resolve(null),
      readShortlistData(),
    ]);

    let reports;
    if (body.shortlistBatch) {
      reports = await runShortlistBatch(shortlistRows, snapshot);
    } else if (body.portfolioBatch) {
      reports = await runPortfolioBatch(snapshot, shortlistRows);
    } else {
      const targetKey = normalizeDomainKey(body.url!.trim());
      const shortlistMatch =
        shortlistRows.find((r) => normalizeDomainKey(r.domain) === targetKey) || null;
      reports = [
        await runAudit(body.url!.trim(), {
          explicitName: body.company,
          snapshotData: snapshot,
          shortlistMatch,
          linkedinId: body.linkedinId,
          enforcePublicUrl: true,
        }),
      ];
    }

    const primaryEngine = reports[0]?.diagnosis.generated_by.startsWith('gemini:')
      ? 'gemini'
      : reports[0]?.diagnosis.generated_by.startsWith('openai:')
        ? 'openai'
        : 'heuristic';

    let catalog = reports;
    let persistedToDisk = false;
    if (syncCatalog) {
      const mergedResult = await mergeAuditCatalog(reports);
      catalog = mergedResult.merged;
      persistedToDisk = mergedResult.persistedToDisk;
    }

    metric('adside.audit.completed', 1, {
      outcome: 'success',
      mode,
      engine: primaryEngine,
    });

    return Response.json({
      reports,
      catalog,
      persistedToDisk,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to run Adside audit.';
    const isValidation = /valid public domain|supported/i.test(message);
    metric('adside.audit.completed', 1, {
      outcome: isValidation ? 'validation_error' : 'error',
      mode,
    });
    return Response.json({ error: message }, { status: isValidation ? 400 : 500 });
  } finally {
    metric('adside.audit.duration_ms', performance.now() - startedAt, { mode });
  }
}
