'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { CompanyAuditReport, EnrichedProspect } from '@/types/adside';
import { getAuditStatusInfo, normalizeDomainKey } from '@/lib/shortlist';
import { safeSlug } from '@/lib/audit-agent/utils';

interface AuditsTabProps {
  audits: CompanyAuditReport[];
  selectedAuditDomain: string;
  prospectByDomain: Map<string, EnrichedProspect>;
  onSelectDomain: (domain: string) => void;
  onOpenDrawer: (order: number) => void;
}

export function AuditsTab({
  audits,
  selectedAuditDomain,
  prospectByDomain,
  onSelectDomain,
  onOpenDrawer,
}: AuditsTabProps) {
  const listRef = useRef<HTMLElement | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);

  const cur =
    audits.find(
      (a) => normalizeDomainKey(a.domain) === normalizeDomainKey(selectedAuditDomain)
    ) ||
    audits[0] ||
    null;

  const activeDomain = cur?.domain;

  useEffect(() => {
    if (detailRef.current) {
      detailRef.current.scrollTop = 0;
    }
    const list = listRef.current;
    if (!list || !activeDomain) return;
    const activeEl = list.querySelector<HTMLElement>('.audit-sel-card.active');
    if (!activeEl) return;
    const top = activeEl.offsetTop;
    const bottom = top + activeEl.offsetHeight;
    if (top < list.scrollTop || bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = Math.max(0, top - 12);
    }
  }, [activeDomain]);

  if (!audits.length || !cur) {
    return (
      <main style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className="bento-card">
          <div className="muted">
            No audit records loaded yet. Run `npm run audit -- --portfolio-batch` to generate audits.
          </div>
        </section>
      </main>
    );
  }

  const s = cur.site;
  const d = cur.diagnosis;
  const matchRow = prospectByDomain.get(normalizeDomainKey(cur.domain));
  const channels = [cur.linkedin, cur.google, cur.meta].filter(Boolean);
  const samples = cur.linkedin?.samples || [];
  const slug = safeSlug(cur.company_name);

  return (
    <main className="audit-split-layout">
      <aside ref={listRef} className="audit-split-list" aria-label="Audited companies">
        {audits.map((a) => {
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
      </aside>

      <section ref={detailRef} className="audit-split-detail" aria-label="Selected audit details">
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
              <Link href={`/companies/${encodeURIComponent(slug)}`} className="pill-btn">
                Company Page ↗
              </Link>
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
      </section>
    </main>
  );
}
