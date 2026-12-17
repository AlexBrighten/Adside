import { Suspense } from 'react';
import { connection } from 'next/server';
import { AdsideDashboard } from '@/components/AdsideDashboard';
import { readAuditCatalog, readShortlistData } from '@/lib/audits-store';

async function DashboardLoader() {
  await connection();
  const [shortlist, audits] = await Promise.all([
    readShortlistData(),
    readAuditCatalog(),
  ]);
  return <AdsideDashboard initialShortlist={shortlist} initialAudits={audits} />;
}

export default function HomePage() {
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
      <DashboardLoader />
    </Suspense>
  );
}
