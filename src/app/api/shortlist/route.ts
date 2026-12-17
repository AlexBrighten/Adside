import { readShortlistData } from '@/lib/audits-store';

export async function GET() {
  const rows = await readShortlistData();
  return Response.json(rows);
}
