import { readAuditCatalog } from '@/lib/audits-store';

export async function GET() {
  const audits = await readAuditCatalog();
  return Response.json(audits);
}
