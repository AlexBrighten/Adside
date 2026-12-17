import type { NextRequest } from 'next/server';
import { findAuditBySlugOrDomain } from '@/lib/audits-store';
import { renderMarkdownAudit } from '@/lib/audit-agent/renderers';
import { safeSlug } from '@/lib/audit-agent/utils';

export async function GET(
  _request: NextRequest,
  context: RouteContext<'/api/audits/[slug]/markdown'>
) {
  const { slug } = await context.params;
  const report = await findAuditBySlugOrDomain(decodeURIComponent(slug));

  if (!report) {
    return Response.json({ error: 'Audit report not found' }, { status: 404 });
  }

  const md = renderMarkdownAudit(report);
  const fileSlug = safeSlug(report.company_name);

  return new Response(md, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fileSlug}_audit.md"`,
    },
  });
}
