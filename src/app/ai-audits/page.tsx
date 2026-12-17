import { Suspense } from 'react';
import { DashboardPage } from '@/components/DashboardPage';

async function AiAuditsRouteContent({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const domainRaw = Array.isArray(sp.domain) ? sp.domain[0] : sp.domain;
  return <DashboardPage initialTab="audits" initialAuditDomain={domainRaw} />;
}

export default function AiAuditsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="adside-container">
          <div className="bento-card">
            <div className="card-title">Loading Live AI Audits...</div>
          </div>
        </div>
      }
    >
      <AiAuditsRouteContent searchParams={searchParams} />
    </Suspense>
  );
}
