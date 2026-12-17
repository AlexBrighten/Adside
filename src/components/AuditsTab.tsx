'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { CompanyAuditReport, EnrichedProspect } from '@/types/adside';
import { getAuditStatusInfo, normalizeDomainKey } from '@/lib/shortlist';
import { safeSlug } from '@/lib/audit-agent/utils';

interface AuditBatchProgress {
  done: number;
  total: number;
  current: string;
  failed: number;
}

interface AuditsTabProps {
  audits: CompanyAuditReport[];
  selectedAuditDomain: string;
  isCustomAudits: boolean;
  shortlistCount: number;
  prospectByDomain: Map<string, EnrichedProspect>;
  isRunningAudit: boolean;
  batchProgress: AuditBatchProgress | null;
  onSelectDomain: (domain: string) => void;
  onImportAuditJson: (text: string) => void;
  onExportAuditsJson: () => void;
  onResetAudits: () => void;
  onOpenDrawer: (order: number) => void;
  onRunAudit: (params: {
    url?: string;
    company?: string;
    linkedinId?: string;
    portfolioBatch?: boolean;
  }) => Promise<void>;
  onRunShortlistBatch: () => Promise<void>;
}

export function AuditsTab({
  audits,
  selectedAuditDomain,
  isCustomAudits,
  shortlistCount,
  prospectByDomain,
  isRunningAudit,
  batchProgress,
  onSelectDomain,
  onImportAuditJson,
  onExportAuditsJson,
  onResetAudits,
  onOpenDrawer,
  onRunAudit,
  onRunShortlistBatch,
}: AuditsTabProps) {
  const [urlInput, setUrlInput] = useState('');
  const [companyInput, setCompanyInput] = useState('');
  const [linkedinIdInput, setLinkedinIdInput] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const resolvedShortlistCount = shortlistCount ?? prospectByDomain.size;

  const q = auditSearch.trim().toLowerCase();
  const visibleAudits = q
    ? audits.filter(
        (a) =>
          a.company_name.toLowerCase().includes(q) ||
          a.domain.toLowerCase().includes(q) ||
          (a.diagnosis?.archetype || '').toLowerCase().includes(q)
      )
    : audits;

  const cur =
    audits.find(
      (a) => normalizeDomainKey(a.domain) === normalizeDomainKey(selectedAuditDomain)
    ) ||
    visibleAudits[0] ||
    audits[0] ||
    null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || isRunningAudit) return;
    await onRunAudit({
      url: urlInput.trim(),
      company: companyInput.trim() || undefined,
      linkedinId: linkedinIdInput.trim() || undefined,
    });
    setUrlInput('');
    setCompanyInput('');
    setLinkedinIdInput('');
  };

  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="bento-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <h2 className="card-title">Live Adside Agent Audits ({audits.length})</h2>
              <span className="scope-badge">Next.js Server Agent · Portfolio &amp; Custom Runs</span>
            </div>
            <div className="muted" style={{ marginTop: 4 }}>
              Live site &amp; GTM container pixel forensics + LinkedIn Ad Library SSR scraping. Google &amp; Meta pull verified snapshots or live counts when <code>META_ACCESS_TOKEN</code> / <code>SERPAPI_API_KEY</code> are set (otherwise showing live HTML/GTM pixel detection + Verify links).
            </div>
          </div>
          <div className="actions">
            <Link href="/audits" className="pill-btn">
              Printable Hub ↗
            </Link>
            <button type="button" onClick={onExportAuditsJson} className="pill-btn">
              Export JSON
            </button>
            <label className="pill-btn" style={{ cursor: 'pointer' }}>
              <span>Import Audit JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => onImportAuditJson(String(reader.result || ''));
                  reader.readAsText(f);
                  e.currentTarget.value = '';
                }}
              />
            </label>
            {isCustomAudits ? (
              <button type="button" onClick={onResetAudits} className="pill-btn">
                Reset Audits
              </button>
            ) : null}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="sub-box"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            padding: '12px 14px',
          }}
        >
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://pointone.com"
            aria-label="Prospect URL"
            className="search-pill"
            style={{ flex: '2 1 200px', background: 'var(--surface)' }}
            disabled={isRunningAudit}
          />
          <input
            type="text"
            value={companyInput}
            onChange={(e) => setCompanyInput(e.target.value)}
            placeholder="Company (optional)"
            aria-label="Company name"
            className="search-pill"
            style={{ flex: '1 1 130px', background: 'var(--surface)' }}
            disabled={isRunningAudit}
          />
          <input
            type="text"
            value={linkedinIdInput}
            onChange={(e) => setLinkedinIdInput(e.target.value)}
            placeholder="LinkedIn ID (opt.)"
            aria-label="LinkedIn Company ID"
            className="search-pill"
            style={{ flex: '1 1 120px', background: 'var(--surface)' }}
            disabled={isRunningAudit}
          />
          <button
            type="submit"
            disabled={isRunningAudit || !urlInput.trim()}
            className="pill-btn pill-btn-ink"
          >
            {isRunningAudit && !batchProgress ? 'Running Audit...' : 'Run Live Audit'}
          </button>
          <button
            type="button"
            disabled={isRunningAudit}
            onClick={onRunShortlistBatch}
            className="pill-btn pill-btn-ink"
          >
            {batchProgress
              ? `Auditing ${batchProgress.done}/${batchProgress.total}...`
              : `Run All Shortlist (${resolvedShortlistCount})`}
          </button>
          <button
            type="button"
            disabled={isRunningAudit}
            onClick={() => onRunAudit({ portfolioBatch: true })}
            className="pill-btn"
          >
            {isRunningAudit && !batchProgress ? 'Working...' : 'Re-run 5 Portfolio'}
          </button>
        </form>

        {batchProgress ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span>
                Running live audits &amp; merging: <strong>{batchProgress.current}</strong>
              </span>
              <span className="mono tabular">
                {batchProgress.done}/{batchProgress.total}
                {batchProgress.failed > 0 ? ` (${batchProgress.failed} errors)` : ''}
              </span>
            </div>
            <div className="pool-track">
              <div
                className="pool-fill"
                style={{
                  width: `${Math.round((batchProgress.done / Math.max(1, batchProgress.total)) * 100)}%`,
                  background: 'var(--primary)',
                }}
              />
            </div>
          </div>
        ) : null}

        {audits.length > 6 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <input
              type="search"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder={`Filter ${audits.length} audits by company, domain, or diagnosis...`}
              className="search-pill"
              style={{ flex: '1 1 240px', padding: '7px 14px', fontSize: 12 }}
            />
            <span className="muted tabular">
              Showing {visibleAudits.length} of {audits.length}
            </span>
          </div>
        ) : null}
      </section>

      <section className={`audit-card-grid ${visibleAudits.length > 10 ? 'is-many' : ''}`}>
        {visibleAudits.map((a) => {
          const isSel = cur && normalizeDomainKey(a.domain) === normalizeDomainKey(cur.domain);
          const matchRow = prospectByDomain.get(normalizeDomainKey(a.domain));
          const liCnt = a.linkedin?.verified_count ?? '—';
          const hasGadsTag =
            (a.site?.google_ads_aw_ids?.length || 0) > 0 ||
            (a.site?.pixels_detected || []).some((p) => p.includes('Google Ads'));
          const hasMetaPx = (a.site?.pixels_detected || []).some((p) =>
            p.includes('Meta Pixel')
          );
          const gDisplay =
            a.google?.verified_count !== null && a.google?.verified_count !== undefined
              ? String(a.google.verified_count)
              : hasGadsTag
                ? 'AW Tag'
                : 'No Tag';
          const mDisplay =
            a.meta?.verified_count !== null && a.meta?.verified_count !== undefined
              ? String(a.meta.verified_count)
              : hasMetaPx
                ? 'Pixel'
                : 'No Pixel';
          return (
            <button
              key={normalizeDomainKey(a.domain)}
              type="button"
              onClick={() => onSelectDomain(a.domain)}
              className={`audit-sel-card ${isSel ? 'active' : ''}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6, width: '100%' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 650, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {a.company_name}
                  </div>
                  <div className="muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {a.domain}
                  </div>
                </div>
                {matchRow ? <span className="audit-badge">#{matchRow._order} Match</span> : null}
              </div>
              <div className="clamp-2 muted" style={{ color: 'var(--text)' }}>
                {a.diagnosis?.archetype || ''}
              </div>
              <div className="audit-mini-metrics">
                <div style={{ minWidth: 0 }}>
                  <div className="muted" style={{ fontSize: 11 }}>LinkedIn</div>
                  <strong className="tabular" style={{ fontSize: 13 }}>{liCnt}</strong>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="muted" style={{ fontSize: 11 }}>Google</div>
                  <strong
                    className="tabular"
                    style={{
                      fontSize: typeof a.google?.verified_count === 'number' ? 13 : 11,
                      color:
                        typeof a.google?.verified_count === 'number'
                          ? 'var(--text)'
                          : hasGadsTag
                            ? 'var(--success)'
                            : 'var(--text-muted)',
                    }}
                  >
                    {gDisplay}
                  </strong>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="muted" style={{ fontSize: 11 }}>Meta</div>
                  <strong
                    className="tabular"
                    style={{
                      fontSize: typeof a.meta?.verified_count === 'number' ? 13 : 11,
                      color:
                        typeof a.meta?.verified_count === 'number'
                          ? 'var(--text)'
                          : hasMetaPx
                            ? 'var(--success)'
                            : 'var(--text-muted)',
                    }}
                  >
                    {mDisplay}
                  </strong>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {!cur ? (
        <section className="bento-card">
          <div className="muted">
            No audit records loaded yet. Run a live audit above, import JSON, or run `npm run audit -- --portfolio-batch`.
          </div>
        </section>
      ) : (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {(() => {
            const s = cur.site;
            const d = cur.diagnosis;
            const matchRow = prospectByDomain.get(normalizeDomainKey(cur.domain));
            const channels = [cur.linkedin, cur.google, cur.meta].filter(Boolean);
            const samples = cur.linkedin?.samples || [];
            const slug = safeSlug(cur.company_name);

            return (
              <>
                <section className="bento-card">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                        <span className="status-pill">
                          {cur.portfolio_track || 'Audit'} · {cur.category || ''}
                        </span>
                        <span className="status-pill">{d.generated_by || 'agent'}</span>
                      </div>
                      <h2 style={{ margin: '8px 0 4px', fontSize: 20 }}>
                        {cur.company_name} — {d.archetype || ''}
                      </h2>
                      <div className="muted">
                        <a
                          href={s.final_url || `https://${cur.domain}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {cur.domain} ↗
                        </a>{' '}
                        · &ldquo;{s.h1 || s.title || cur.company_name}&rdquo; · Audited {cur.generated_at || ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <Link href={`/audits/${slug}`} className="pill-btn">
                        1-Page View ↗
                      </Link>
                      <a
                        href={`/api/audits/${encodeURIComponent(slug)}/markdown`}
                        className="pill-btn"
                      >
                        Download .md
                      </a>
                      {matchRow ? (
                        <button
                          type="button"
                          onClick={() => onOpenDrawer(matchRow._order)}
                          className="pill-btn pill-btn-ink"
                        >
                          Open #{matchRow._order} in Shortlist Drawer →
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div style={{ fontSize: 14, lineHeight: 1.6 }}>{d.summary_verdict}</div>

                  <div className="audit-2col">
                    <div className="sub-box">
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--warning)', marginBottom: 4 }}>
                        Weakest Creative / Format Gap
                      </div>
                      <div style={{ fontSize: 13 }}>{d.weakest_creative_or_format}</div>
                    </div>
                    <div className="sub-box">
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)', marginBottom: 4 }}>
                        Missing High-Intent Channel
                      </div>
                      <div style={{ fontSize: 13 }}>{d.missing_high_intent_channel}</div>
                    </div>
                  </div>

                  <div
                    className="sub-box"
                    style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, fontSize: 12 }}
                  >
                    <span>
                      <strong>Detected Ad Pixels:</strong>{' '}
                      {s.pixels_detected.join(', ') || 'None detected in HTML / GTM'}
                    </span>
                    <span>
                      <strong>Analytics Stack:</strong>{' '}
                      {s.analytics_stack.join(', ') || 'None detected'}
                    </span>
                    {cur.hiring_signal ? (
                      <span>
                        <strong>Hiring Signal:</strong> {cur.hiring_signal}
                      </span>
                    ) : null}
                  </div>
                </section>

                <section className="audit-3col">
                  {channels.map((ch) => {
                    const st = getAuditStatusInfo(ch.status);
                    const hasGadsTag =
                      (s.google_ads_aw_ids?.length || 0) > 0 ||
                      (s.pixels_detected || []).some((p) => p.includes('Google Ads'));
                    const hasMetaPx = (s.pixels_detected || []).some((p) =>
                      p.includes('Meta Pixel')
                    );
                    const fallbackMetric = ch.channel.includes('Google')
                      ? hasGadsTag
                        ? 'AW Tag'
                        : 'No Tag'
                      : ch.channel.includes('Meta')
                        ? hasMetaPx
                          ? 'Pixel'
                          : 'No Pixel'
                        : '—';
                    const isVerifiedNum =
                      ch.verified_count !== null && ch.verified_count !== undefined;
                    const cnt = isVerifiedNum ? ch.verified_count : fallbackMetric;
                    const fmtEntries = Object.entries(ch.formats || {});
                    const fmts = fmtEntries.length
                      ? fmtEntries.map(([k, v]) => `${k}: ${v}`).join(', ')
                      : ch.source_mode || 'No creative breakdown';
                    return (
                      <div key={ch.channel} className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <strong style={{ fontSize: 13 }}>{ch.channel}</strong>
                          <span className={`status-pill ${st.cls}`}>{st.label}</span>
                        </div>
                        <div
                          className="tabular"
                          style={{
                            fontSize: isVerifiedNum ? 26 : 18,
                            fontWeight: 700,
                            lineHeight: 1.15,
                            color: isVerifiedNum
                              ? 'var(--text)'
                              : (ch.channel.includes('Google') && hasGadsTag) ||
                                  (ch.channel.includes('Meta') && hasMetaPx)
                                ? 'var(--success)'
                                : 'var(--text-muted)',
                          }}
                        >
                          {cnt}
                        </div>
                        <div className="muted">{ch.recency_note}</div>
                        <div
                          style={{
                            marginTop: 'auto',
                            paddingTop: 8,
                            borderTop: '1px solid var(--border-soft)',
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                            gap: 6,
                            fontSize: 12,
                          }}
                        >
                          <span className="muted">{fmts}</span>
                          <a href={ch.verification_url} target="_blank" rel="noopener noreferrer">
                            Verify ↗
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </section>

                {samples.length > 0 ? (
                  <section className="bento-card">
                    <h2 className="card-title">Sampled Live LinkedIn Creatives</h2>
                    <div className="audit-2col">
                      {samples.slice(0, 4).map((sp) => (
                        <div key={sp.ad_id} className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span>
                              <strong>{sp.advertiser}</strong> ·{' '}
                              <span className="muted">{sp.ad_format}</span>
                            </span>
                            {sp.cta ? <span className="status-pill">{sp.cta}</span> : null}
                          </div>
                          {sp.headline ? <div style={{ fontWeight: 600, marginTop: 2 }}>{sp.headline}</div> : null}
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

                <section className="bento-card">
                  <h2 className="card-title">Recommended 14-Day Adside Experiments</h2>
                  <div className="audit-3col">
                    {(d.recommended_tests || []).map((t, idx) => (
                      <div key={`${t.channel}-${idx}`} className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span className="scope-badge" style={{ width: 'fit-content' }}>
                          {idx + 1}. {t.channel}
                        </span>
                        <div style={{ fontWeight: 600 }}>{t.hook}</div>
                        <div className="muted">{t.angle}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bento-dark">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ fontSize: 12, opacity: 0.75 }}>Suggested Adside Setup</div>
                      <div style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>{d.adside_plan}</div>
                      <div style={{ fontSize: 13, opacity: 0.85, marginTop: 4 }}>{d.adside_rationale}</div>
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.78 }}>
                      AI Agency: $990/mo ($490 annual) · Managed: 10% spend ($2.5K/mo min)
                    </div>
                  </div>
                </section>
              </>
            );
          })()}
        </section>
      )}
    </main>
  );
}
