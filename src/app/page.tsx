import { Suspense } from 'react';
import { DashboardPage } from '@/components/DashboardPage';
import type { TabId } from '@/types/adside';

const VALID_TABS = new Set<TabId>(['overview', 'pipeline', 'drafts', 'analytics', 'audits']);

async function HomeRouteContent({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const tabRaw = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const initialTab =
    tabRaw && VALID_TABS.has(tabRaw as TabId) ? (tabRaw as TabId) : 'overview';

  return <DashboardPage initialTab={initialTab} />;
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="adside-container">
          <div className="bento-card">
            <div className="card-title">Loading Adside Prospect Dashboard...</div>
            <div className="muted">Hydrating shortlist rows and live AI audit catalog.</div>
          </div>
        </div>
      }
    >
      <HomeRouteContent searchParams={searchParams} />
    </Suspense>
  );
}
