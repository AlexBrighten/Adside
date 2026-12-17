import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { findCompanyDossier } from '@/lib/audits-store';
import { getAuditStatusInfo } from '@/lib/shortlist';
import { CompanyActionsBar } from '@/components/CompanyActionsBar';
import { CopyTextButton } from '@/components/CopyTextButton';

function formatKv(map: Record<string, number> | undefined): string {
  const entries = Object.entries(map || {});
  return entries.length ? entries.map(([k, v]) => `${k}: ${v}`).join(', ') : 'None';
}

export async function generateMetadata({
  params,
}: PageProps<'/companies/[slug]'>): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const dossier = await findCompanyDossier(decodeURIComponent(slug));

  if (!dossier) {
    return {
      title: 'Company Not Found — Adside',
    };
  }

  const summary =
    dossier.audit?.diagnosis?.summary_verdict ||
    dossier.prospect?.hiring_role_or_adside_use_case ||
    `${dossier.companyName} (${dossier.domain}) growth & paid acquisition intelligence dossier.`;

  return {
    title: `${dossier.companyName} (${dossier.domain}) — Adside Company Dossier`,
    description: summary,
    openGraph: {
      title: `${dossier.companyName} — Adside Company Intelligence Dossier`,
      description: summary,
      type: 'article',
    },
  };
}

async function CompanyDossierContent({
  slugPromise,
}: {
  slugPromise: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await slugPromise;
  const dossier = await findCompanyDossier(decodeURIComponent(slug));

  if (!dossier) {
    notFound();
  }

  const { companyName, domain, prospect: p, audit: a, verified: v, snapshotMeta } = dossier;
  const s = a?.site;
  const d = a?.diagnosis;
  const channels = a ? [a.linkedin, a.google, a.meta] : [];
  const samples = a?.linkedin?.samples || [];
  const track = a?.portfolio_track || v?.portfolio_track || p?.stage_or_batch || 'Prospect';
  const category = a?.category || v?.category || p?.segment || '';

  return (
    <div
      style={{
        maxWidth: 1080,
        width: '100%',
        margin: '0 auto',
        padding: '24px 16px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <CompanyActionsBar slug={dossier.slug} companyName={companyName} hasAudit={Boolean(a)} />

      {/* Identity & Summary Header */}
      <header className="bento-card" style={{ gap: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              {p ? <span className="audit-badge">Priority #{p._order} (Orig #{p._origRank})</span> : null}
              <span className="status-pill">
                {track}
                {category ? ` · ${category}` : ''}
              </span>
              {p ? <span className="status-pill">{p._team} staff</span> : null}
              {p ? <span className="status-pill">{p._tier}</span> : null}
              {d?.generated_by ? <span className="status-pill">{d.generated_by}</span> : null}
            </div>

            <h1 style={{ margin: '10px 0 4px', fontSize: 26, letterSpacing: '-0.02em' }}>
              {companyName}
            </h1>

            <div className="muted" style={{ fontSize: 13 }}>
              <a
                href={s?.final_url || `https://${domain}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {domain} ↗
              </a>
              {s?.h1 || s?.title ? ` · "${s.h1 || s.title}"` : ''}
              {a?.generated_at ? ` · Audited ${a.generated_at}` : ''}
            </div>
          </div>

          {p ? (
            <div className="sub-box" style={{ minWidth: 240, maxWidth: 360 }}>
              <div className="muted">Priority Signal</div>
              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{p._tierReason}</div>
              <div className="muted" style={{ marginTop: 4 }}>
                Paid Ads Role: <strong>{p.has_paid_ads_role || (p._paidRole ? 'Yes' : 'No')}</strong> ·
                Posted Salary: <strong>{p.has_posted_salary || (p._postedSal ? 'Yes' : 'No')}</strong>
              </div>
            </div>
          ) : null}
        </div>
      </header>

      {/* Prospect, Hiring Signal & Decision Maker */}
      {p || a?.hiring_signal || v?.hiring_signal ? (
        <section className="bento-card" style={{ gap: 14 }}>
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Hiring Signal, Decision Maker &amp; Tech Stack
          </h2>

          {p ? (
            <>
              <div className="audit-3col">
                <div className="sub-box">
                  <div className="muted">Hiring Role / Adside Use Case</div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>{p.hiring_role_or_adside_use_case}</div>
                  <div className="muted" style={{ marginTop: 4 }}>
                    Trigger: {p.trigger_type} · Posted Salary: <strong>{p.posted_salary}</strong>
                  </div>
                  {p.source_evidence_url ? (
                    <div style={{ marginTop: 8, fontSize: 12 }}>
                      <a href={p.source_evidence_url} target="_blank" rel="noopener noreferrer">
                        Open Job / Source Evidence ↗
                      </a>
                      {p.evidence_link_audit ? (
                        <div className="muted" style={{ marginTop: 2 }}>
                          {p.evidence_link_audit}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="sub-box">
                  <div className="muted">Decision Maker</div>
                  <div style={{ fontSize: 15, fontWeight: 650, marginTop: 4 }}>
                    {p.decision_maker_name}
                  </div>
                  <div className="muted">{p.decision_maker_role}</div>
                  {p.decision_maker_profile_url ? (
                    <div style={{ marginTop: 8, fontSize: 12 }}>
                      <a
                        href={p.decision_maker_profile_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Profile ↗
                      </a>
                      {p.dm_profile_audit ? (
                        <div className="muted" style={{ marginTop: 2 }}>
                          {p.dm_profile_audit}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="muted" style={{ marginTop: 6, color: 'var(--warning)' }}>
                      No profile URL listed
                    </div>
                  )}
                </div>

                <div className="sub-box">
                  <div className="muted">Shortlist Segment &amp; Tech Stack</div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>{p.segment}</div>
                  <div className="muted" style={{ marginTop: 2 }}>
                    {p.stage_or_batch} · {p.team_size} staff
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {p._techList.length ? (
                      p._techList.map((tech) => (
                        <span key={tech} className="status-pill">
                          {tech}
                        </span>
                      ))
                    ) : (
                      <span className="muted">No tech stack listed</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="audit-2col">
                <div className="sub-box">
                  <div className="muted">Adside Offer Fit</div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>{p.adside_offer_fit}</div>
                  {p.adside_pricing_note ? (
                    <div className="muted" style={{ marginTop: 6 }}>
                      {p.adside_pricing_note}
                    </div>
                  ) : null}
                </div>
                <div className="sub-box">
                  <div className="muted">Pricing Scope Caveat</div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>
                    {p.pricing_scope_caveat || 'No scope caveat recorded.'}
                  </div>
                </div>
              </div>
            </>
          ) : null}

          {a?.hiring_signal || v?.hiring_signal ? (
            <div className="sub-box" style={{ fontSize: 13 }}>
              <strong>Verified Hiring Signal:</strong> {a?.hiring_signal || v?.hiring_signal}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Live Website & GTM Forensics */}
      {s ? (
        <section className="bento-card" style={{ gap: 14 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <h2 className="card-title" style={{ fontSize: 16 }}>
              Live Website &amp; Pixel Forensics
            </h2>
            <span className="status-pill tabular">HTTP {s.status_code ?? '—'}</span>
          </div>

          <div className="audit-3col">
            <div className="sub-box">
              <div className="muted">Page Identity &amp; URL</div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{s.title || 'No title captured'}</div>
              <div className="muted" style={{ marginTop: 4 }}>
                <strong>H1:</strong> {s.h1 || 'None'}
              </div>
              <div className="muted" style={{ marginTop: 4 }}>
                <strong>Final URL:</strong>{' '}
                <a href={s.final_url || s.url} target="_blank" rel="noopener noreferrer">
                  {s.final_url || s.url} ↗
                </a>
              </div>
            </div>

            <div className="sub-box">
              <div className="muted">Detected Ad Pixels &amp; Analytics</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                <strong>Ad Pixels:</strong> {s.pixels_detected.join(', ') || 'None detected'}
              </div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                <strong>Analytics Stack:</strong> {s.analytics_stack.join(', ') || 'None detected'}
              </div>
              <div className="muted" style={{ marginTop: 6 }}>
                <strong>GTM:</strong> {s.gtm_ids.join(', ') || 'None'} ·{' '}
                <strong>GA4:</strong> {s.ga4_ids.join(', ') || 'None'} ·{' '}
                <strong>Google Ads AW:</strong> {s.google_ads_aw_ids.join(', ') || 'None'}
              </div>
            </div>

            <div className="sub-box">
              <div className="muted">Extracted CTAs &amp; Social Links</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {s.ctas.length ? (
                  s.ctas.map((cta) => (
                    <span key={cta} className="status-pill">
                      {cta}
                    </span>
                  ))
                ) : (
                  <span className="muted">No CTAs extracted</span>
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, fontSize: 12 }}>
                {s.linkedin_url ? (
                  <a href={s.linkedin_url} target="_blank" rel="noopener noreferrer">
                    LinkedIn{s.linkedin_slug ? ` (${s.linkedin_slug})` : ''} ↗
                  </a>
                ) : null}
                {s.x_handle ? (
                  <a href={s.x_handle} target="_blank" rel="noopener noreferrer">
                    X / Twitter ↗
                  </a>
                ) : null}
                {s.github_url ? (
                  <a href={s.github_url} target="_blank" rel="noopener noreferrer">
                    GitHub ↗
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          {s.meta_description ? (
            <div className="sub-box" style={{ fontSize: 13 }}>
              <strong>Meta Description:</strong> {s.meta_description}
            </div>
          ) : null}

          {s.error ? (
            <div className="sub-box" style={{ fontSize: 12, color: 'var(--warning)' }}>
              <strong>Fetch Note:</strong> {s.error}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Executive Diagnosis & Evidence */}
      {d ? (
        <section className="bento-card" style={{ gap: 14 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <h2 className="card-title" style={{ fontSize: 16 }}>
              Executive Ad Diagnosis: {d.archetype}
            </h2>
            <span className="status-pill">{d.generated_by}</span>
          </div>

          <p style={{ margin: 0, lineHeight: 1.6 }}>{d.summary_verdict}</p>

          <div className="audit-2col">
            <div className="sub-box">
              <strong style={{ fontSize: 12, color: 'var(--warning)' }}>
                Weakest Creative / Format Gap
              </strong>
              <div style={{ fontSize: 13, marginTop: 4 }}>{d.weakest_creative_or_format}</div>
            </div>
            <div className="sub-box">
              <strong style={{ fontSize: 12, color: 'var(--primary)' }}>
                Missing High-Intent Channel
              </strong>
              <div style={{ fontSize: 13, marginTop: 4 }}>{d.missing_high_intent_channel}</div>
            </div>
          </div>

          {d.evidence_bullets?.length ? (
            <div className="sub-box">
              <div className="muted" style={{ marginBottom: 6 }}>
                Supporting Evidence Bullets
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {d.evidence_bullets.map((bullet, idx) => (
                  <li key={idx} style={{ fontSize: 13 }}>
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {d.recommended_tests?.length ? (
            <div>
              <h3 className="card-title" style={{ marginBottom: 10 }}>
                Recommended 14-Day Adside Experiments
              </h3>
              <div className="audit-3col">
                {d.recommended_tests.map((t, idx) => (
                  <div key={`${t.channel}-${idx}`} className="sub-box">
                    <span className="scope-badge">
                      {idx + 1}. {t.channel}
                    </span>
                    <div style={{ fontWeight: 600, marginTop: 8 }}>{t.hook}</div>
                    <div className="muted" style={{ marginTop: 4 }}>
                      {t.angle}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Multi-Channel Paid Acquisition Intelligence */}
      {channels.length > 0 ? (
        <section className="audit-3col">
          {channels.map((ch) => {
            const st = getAuditStatusInfo(ch.status);
            return (
              <div
                key={ch.channel}
                className="bento-card"
                style={{ padding: 18, gap: 10 }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <strong>{ch.channel}</strong>
                  <span className={`status-pill ${st.cls}`}>{st.label}</span>
                </div>
                <div className="tabular" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {ch.verified_count ?? '—'}
                </div>
                <div className="muted">{ch.recency_note}</div>
                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 8,
                    borderTop: '1px solid var(--border-soft)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 12,
                  }}
                >
                  <div className="muted">
                    <strong>Formats:</strong> {formatKv(ch.formats)}
                  </div>
                  {ch.advertiser_entities?.length ? (
                    <div className="muted">
                      <strong>Entities:</strong> {ch.advertiser_entities.join(', ')}
                    </div>
                  ) : null}
                  {ch.filtered_namesakes?.length ? (
                    <div className="muted">
                      <strong>Filtered Namesakes:</strong> {ch.filtered_namesakes.join(', ')}
                    </div>
                  ) : null}
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span className="muted">{ch.source_mode}</span>
                    <a href={ch.verification_url} target="_blank" rel="noopener noreferrer">
                      Verify ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ) : null}

      {/* Verified Signal Snapshot */}
      {v ? (
        <section className="bento-card" style={{ gap: 12 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <h2 className="card-title" style={{ fontSize: 16 }}>
              Verified Ad Library Snapshot
            </h2>
            {snapshotMeta ? (
              <span className="muted tabular">{snapshotMeta.snapshot_date}</span>
            ) : null}
          </div>
          {snapshotMeta ? <div className="muted">{snapshotMeta.source}</div> : null}

          <div className="audit-3col">
            {v.linkedin ? (
              <div className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <strong>LinkedIn Snapshot</strong>
                <div className="muted">Page ID: {v.linkedin.page_id || 'N/A'}</div>
                <div className="muted">
                  Search Terms: {v.linkedin.search_terms?.join(', ') || 'None'}
                </div>
                <div className="muted">
                  Keywords: {v.linkedin.keywords?.join(', ') || 'None'}
                </div>
                <div className="muted tabular">
                  Total: {v.linkedin.verified_total_ads ?? '—'} · Exact Domain:{' '}
                  {v.linkedin.exact_domain_ads ?? '—'} · Live 30d:{' '}
                  {v.linkedin.verified_live_30d_ads ?? '—'} · 12m:{' '}
                  {v.linkedin.verified_12m_ads ?? '—'}
                </div>
              </div>
            ) : null}

            {v.google ? (
              <div className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <strong>Google Transparency Snapshot</strong>
                <div className="muted">
                  Status: {v.google.status || '—'} · Count: {v.google.count ?? '—'}
                </div>
                <div className="muted">Advertisers: {formatKv(v.google.advertisers)}</div>
                <div className="muted">Formats: {formatKv(v.google.formats)}</div>
                <div className="muted tabular">
                  First Shown: {v.google.first_shown || '—'} · Last Shown:{' '}
                  {v.google.last_shown || '—'}
                </div>
                {v.google.note ? <div className="muted">{v.google.note}</div> : null}
              </div>
            ) : null}

            {v.meta ? (
              <div className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <strong>Meta Ad Library Snapshot</strong>
                <div className="muted">
                  Status: {v.meta.status || '—'} · Count: {v.meta.count ?? '—'}
                </div>
                <div className="muted">
                  Page: {v.meta.page_name || 'N/A'} ({v.meta.page_id || 'N/A'})
                </div>
                {v.meta.note ? <div className="muted">{v.meta.note}</div> : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* All Sampled LinkedIn Ad Creatives */}
      {samples.length > 0 ? (
        <section className="bento-card" style={{ gap: 12 }}>
          <h2 className="card-title" style={{ fontSize: 16 }}>
            All Sampled LinkedIn Ad Library Creatives ({samples.length})
          </h2>
          <div className="audit-2col">
            {samples.map((sp) => (
              <div key={sp.ad_id} className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span>
                    <strong>{sp.advertiser}</strong> ·{' '}
                    <span className="muted">
                      {sp.ad_format} (#{sp.ad_id})
                    </span>
                  </span>
                  {sp.cta ? <span className="status-pill">{sp.cta}</span> : null}
                </div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{sp.headline || 'Sponsored Update'}</div>
                <div className="muted">
                  &ldquo;{sp.body_excerpt}&rdquo; ·{' '}
                  <a href={sp.detail_url} target="_blank" rel="noopener noreferrer">
                    Ad Detail ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* AI-Generated Outreach Drafts */}
      {p ? (
        <section className="bento-card" style={{ gap: 14 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <h2 className="card-title" style={{ fontSize: 16 }}>
              Outreach Drafts
            </h2>
            {p.draft_status ? <span className="status-pill">{p.draft_status}</span> : null}
          </div>

          <div role="note" className="draft-disclaimer">
            <span className="draft-disclaimer-badge">AI-Generated</span>
            <span>
              These outreach drafts are AI-generated and will be modified when a lead is verified for outreach.
            </span>
          </div>

          <div
            className="sub-box"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <span className="muted" style={{ marginRight: 6 }}>
                Email 1 Subject:
              </span>
              <strong>{p._cleanSubject}</strong>
            </div>
            <CopyTextButton text={p._cleanSubject} label="Copy Subject" />
          </div>

          <div className="audit-2col">
            {[
              ['Email Touch 1', p._cleanE1],
              ['Email Touch 2', p._cleanE2],
              ['Email Touch 3', p._cleanE3],
              ['LinkedIn / X DM', p._cleanDm],
            ].map(([label, text]) => (
              <div key={label} className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{label}</strong>
                  <CopyTextButton text={text} label="Copy" />
                </div>
                <div className="copy-box" style={{ padding: 14, fontSize: 13 }}>
                  {text}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Recommended Adside Workflow */}
      {d ? (
        <section
          className="bento-dark"
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: 12, opacity: 0.75 }}>Suggested Adside Workflow</div>
            <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>{d.adside_plan}</div>
            <div style={{ fontSize: 13, opacity: 0.85, marginTop: 4 }}>{d.adside_rationale}</div>
          </div>
          <div style={{ fontSize: 12, opacity: 0.75 }}>
            AI Agency: $990/mo ($490 annual) · Managed: 10% spend ($2.5K/mo min)
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default function CompanyDossierPage({ params }: PageProps<'/companies/[slug]'>) {
  return (
    <Suspense
      fallback={
        <div className="adside-container">
          <div className="bento-card">
            <div className="card-title">Loading Company Dossier...</div>
          </div>
        </div>
      }
    >
      <CompanyDossierContent slugPromise={params} />
    </Suspense>
  );
}
