import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { readAuditCatalog } from '@/lib/audits-store';
import { safeSlug } from '@/lib/audit-agent/utils';
import { AdsideBrandFooter, AdsideContourOverlay, AdsideSquircle } from '@/components/AdsideMark';

export const metadata: Metadata = {
  title: 'Adside Portfolio Ad Audits',
  description: 'Robin Choy / Batch Ventures — Live YC & Prospect Paid Acquisition Audits',
};

async function AuditHubContent() {
  await connection();
  const reports = await readAuditCatalog();

  return (
    <div style={{ maxWidth: 1020, width: '100%', margin: '0 auto', padding: '28px 16px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Link href="/" className="pill-btn">
            ← Back to Prospect Dashboard
          </Link>
          <a
            href="https://alexjobbrighten.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="pill-btn"
          >
            Portfolio ↗
          </a>
        </div>
        <span className="muted tabular">{reports.length} audits available</span>
      </div>

      <header className="bento-dark" style={{ borderRadius: 22, padding: '24px 26px', gap: 8 }}>
        <AdsideContourOverlay opacity={0.11} />
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <AdsideSquircle size={30} />
            <span style={{ fontSize: 12, opacity: 0.82 }}>
              Adside Dogfooding Agent · Batch Ventures Portfolio Showcase
            </span>
          </div>
          <a
            href="https://www.adside.ai/"
            target="_blank"
            rel="noopener noreferrer"
            className="adside-site-pill"
          >
            adside.ai ↗
          </a>
        </div>
        <h1 style={{ margin: '4px 0', fontSize: 24, fontWeight: 700 }}>
          {reports.length} Live YC Portfolio Audits (Next.js Server Agent)
        </h1>
        <div style={{ fontSize: 13, opacity: 0.82 }}>
          Live website &amp; GTM container pixel forensics + LinkedIn Ad Library disambiguation + Google Ads Transparency &amp; Meta Ad Library audit.
        </div>
      </header>

      {reports.map((r) => {
        const slug = safeSlug(r.company_name);
        const liCnt = r.linkedin.verified_count ?? '—';
        const gCnt = r.google.verified_count ?? '—';
        const mCnt = r.meta.verified_count ?? '—';
        return (
          <article key={`${r.domain}-${slug}`} className="bento-card" style={{ gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <span className="status-pill">{r.portfolio_track}</span>
                <h2 style={{ margin: '8px 0 2px', fontSize: 18 }}>
                  {r.company_name}{' '}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    ({r.domain})
                  </span>
                </h2>
                <div className="muted">{r.diagnosis.archetype}</div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <a href={`/api/audits/${encodeURIComponent(slug)}/markdown`} className="pill-btn">
                  .md
                </a>
                <Link href={`/companies/${encodeURIComponent(slug)}`} className="pill-btn">
                  Company Page ↗
                </Link>
                <Link href={`/audits/${slug}`} className="pill-btn pill-btn-ink">
                  Open 1-Page Audit →
                </Link>
              </div>
            </div>

            <div className="audit-2col" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
              <div className="sub-box" style={{ padding: '10px 12px' }}>
                <div className="muted">LinkedIn Ads</div>
                <strong className="tabular" style={{ fontSize: 18 }}>
                  {liCnt}
                </strong>
              </div>
              <div className="sub-box" style={{ padding: '10px 12px' }}>
                <div className="muted">Google Ads</div>
                <strong className="tabular" style={{ fontSize: 18 }}>
                  {gCnt}
                </strong>
              </div>
              <div className="sub-box" style={{ padding: '10px 12px' }}>
                <div className="muted">Meta Ads</div>
                <strong className="tabular" style={{ fontSize: 18 }}>
                  {mCnt}
                </strong>
              </div>
              <div className="sub-box" style={{ padding: '10px 12px' }}>
                <div className="muted">Detected Ad Pixels</div>
                <strong>{r.site.pixels_detected.join(', ') || 'None'}</strong>
              </div>
            </div>

            <div style={{ fontSize: 13 }}>
              <strong>Missing / Weakest Gap:</strong> {r.diagnosis.missing_high_intent_channel}
            </div>
          </article>
        );
      })}

      <AdsideBrandFooter />
    </div>
  );
}

export default function AuditsIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="adside-container">
          <div className="bento-card">
            <div className="card-title">Loading Portfolio Audits...</div>
          </div>
        </div>
      }
    >
      <AuditHubContent />
    </Suspense>
  );
}
