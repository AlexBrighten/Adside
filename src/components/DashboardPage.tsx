import { Suspense } from 'react';
import { connection } from 'next/server';
import { AdsideDashboard } from '@/components/AdsideDashboard';
import { readAuditCatalog, readShortlistData } from '@/lib/audits-store';
import type { TabId, TouchType } from '@/types/adside';

interface DashboardPageProps {
  initialTab?: TabId;
  initialOrder?: number;
  initialTouch?: TouchType;
  initialAuditDomain?: string;
}

async function DashboardLoader({
  initialTab = 'overview',
  initialOrder,
  initialTouch,
  initialAuditDomain,
}: DashboardPageProps) {
  await connection();
  const [shortlist, audits] = await Promise.all([
    readShortlistData(),
    readAuditCatalog(),
  ]);
  return (
    <AdsideDashboard
      initialShortlist={shortlist}
      initialAudits={audits}
      initialTab={initialTab}
      initialOrder={initialOrder}
      initialTouch={initialTouch}
      initialAuditDomain={initialAuditDomain}
    />
  );
}

export function DashboardPage({
  initialTab = 'overview',
  initialOrder,
  initialTouch,
  initialAuditDomain,
}: DashboardPageProps) {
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
      <DashboardLoader
        initialTab={initialTab}
        initialOrder={initialOrder}
        initialTouch={initialTouch}
        initialAuditDomain={initialAuditDomain}
      />
    </Suspense>
  );
}
