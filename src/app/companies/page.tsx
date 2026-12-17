import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { readCompanyCatalog } from '@/lib/audits-store';
import { AdsideBrandFooter, AdsideContourOverlay, AdsideSquircle } from '@/components/AdsideMark';

export const metadata: Metadata = {
  title: 'Company Intelligence Dossiers — Adside',
  description:
    'Individual shareable and exportable company intelligence pages combining shortlist research, website pixel forensics, ad-library audits, and outreach drafts.',
};

async function CompaniesDirectoryContent() {
  await connection();
  const dossiers = await readCompanyCatalog();

  return (
    <div
      style={{
        maxWidth: 1080,
        width: '100%',
        margin: '0 auto',
        padding: '28px 16px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Link href="/" className="pill-btn">
            ← Back to Prospect Dashboard
          </Link>
          <Link href="/audits" className="pill-btn">
            Audit Hub
          </Link>
        </div>
        <span className="muted tabular">{dossiers.length} company pages</span>
      </div>

      <header className="bento-dark" style={{ borderRadius: 22, padding: '24px 26px', gap: 8 }}>
        <AdsideContourOverlay opacity={0.11} />
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <AdsideSquircle size={30} />
            <span style={{ fontSize: 12, opacity: 0.82 }}>
              Adside Intelligence · Shareable &amp; Exportable Company Dossiers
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
          {dossiers.length} Individual Company Pages
        </h1>
        <div style={{ fontSize: 13, opacity: 0.82 }}>
          Full research profile for each company: shortlist priority, decision maker, pricing fit,
          site &amp; GTM forensics, LinkedIn/Google/Meta ad signals, and AI-generated outreach drafts.
        </div>
      </header>

      <section className="bento-card" style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        {dossiers.map((d) => {
          const p = d.prospect;
          const a = d.audit;
          const encodedSlug = encodeURIComponent(d.slug);
          return (
            <article key={`${d.domain}-${d.slug}`} className="company-list-row">
              <div style={{ flex: '1 1 360px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  {p ? <span className="audit-badge">#{p._order}</span> : null}
                  <Link
                    href={`/companies/${encodedSlug}`}
                    style={{ fontSize: 15, fontWeight: 650, color: 'var(--text)' }}
                  >
                    {d.companyName}
                  </Link>
                  <span className="muted">{d.domain}</span>
                  <span className="status-pill">
                    {p ? `${p._team} ppl` : a?.portfolio_track || 'Audit'}
                  </span>
                  {a ? <span className="status-pill">Audited</span> : null}
                </div>

                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {p?.hiring_role_or_adside_use_case || a?.diagnosis.archetype || ''}
                  {p ? ` · DM: ${p.decision_maker_name} · ${p.posted_salary}` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                <a
                  href={`/api/companies/${encodedSlug}/export?format=md`}
                  className="pill-btn pill-btn-sm"
                >
                  .md
                </a>
                <a
                  href={`/api/companies/${encodedSlug}/export?format=html`}
                  className="pill-btn pill-btn-sm"
                >
                  .html
                </a>
                <a
                  href={`/api/companies/${encodedSlug}/export?format=json`}
                  className="pill-btn pill-btn-sm"
                >
                  .json
                </a>
                <Link href={`/companies/${encodedSlug}`} className="pill-btn pill-btn-ink pill-btn-sm">
                  Open →
                </Link>
              </div>
            </article>
          );
        })}
      </section>

      <AdsideBrandFooter />
    </div>
  );
}

export default function CompaniesIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="adside-container">
          <div className="bento-card">
            <div className="card-title">Loading Company Pages...</div>
          </div>
        </div>
      }
    >
      <CompaniesDirectoryContent />
    </Suspense>
  );
}
