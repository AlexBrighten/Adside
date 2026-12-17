import { Suspense } from 'react';
import { DashboardPage } from '@/components/DashboardPage';
import type { TouchType } from '@/types/adside';

const VALID_TOUCHES = new Set<TouchType>(['email1', 'email2', 'email3', 'dm']);

async function DraftsRouteContent({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const orderRaw = Array.isArray(sp.order) ? sp.order[0] : sp.order;
  const touchRaw = Array.isArray(sp.touch) ? sp.touch[0] : sp.touch;
  const parsedOrder = orderRaw ? Number(orderRaw) : undefined;
  const initialOrder =
    parsedOrder && Number.isFinite(parsedOrder) && parsedOrder > 0 ? parsedOrder : undefined;
  const initialTouch =
    touchRaw && VALID_TOUCHES.has(touchRaw as TouchType) ? (touchRaw as TouchType) : undefined;

  return (
    <DashboardPage
      initialTab="drafts"
      initialOrder={initialOrder}
      initialTouch={initialTouch}
    />
  );
}

export default function DraftsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="adside-container">
          <div className="bento-card">
            <div className="card-title">Loading Draft Workbench...</div>
          </div>
        </div>
      }
    >
      <DraftsRouteContent searchParams={searchParams} />
    </Suspense>
  );
}
