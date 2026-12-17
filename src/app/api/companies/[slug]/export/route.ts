import type { NextRequest } from 'next/server';
import { findCompanyDossier } from '@/lib/audits-store';
import {
  buildCompanyExportJson,
  renderCompanyDossierHtml,
  renderCompanyDossierMarkdown,
} from '@/lib/company-dossier';

export async function GET(
  request: NextRequest,
  context: RouteContext<'/api/companies/[slug]/export'>
) {
  const { slug } = await context.params;
  const dossier = await findCompanyDossier(decodeURIComponent(slug));

  if (!dossier) {
    return Response.json({ error: 'Company dossier not found' }, { status: 404 });
  }

  const format = (request.nextUrl.searchParams.get('format') || 'md').toLowerCase();

  if (format === 'json') {
    const payload = buildCompanyExportJson(dossier);
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${dossier.slug}_dossier.json"`,
      },
    });
  }

  if (format === 'html') {
    const html = renderCompanyDossierHtml(dossier);
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `attachment; filename="${dossier.slug}_dossier.html"`,
      },
    });
  }

  const md = renderCompanyDossierMarkdown(dossier);
  return new Response(md, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${dossier.slug}_dossier.md"`,
    },
  });
}
