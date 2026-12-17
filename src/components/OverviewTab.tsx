'use client';

import React from 'react';
import type { CompanyAuditReport, EnrichedProspect, PlanMode } from '@/types/adside';
import {
  formatDeltaK,
  formatMoneyK,
  getModeledPricing,
  getRowStatus,
  getTierColor,
} from '@/lib/shortlist';

interface OverviewTabProps {
  enrichedRows: EnrichedProspect[];
  filteredRows: EnrichedProspect[];
  overviewGroup: 'p1' | 'lean';
  planMode: PlanMode;
  monthlySpendK: number;
  offsetPct: number;
  statusMap: Record<string, string>;
  linkCheckedMap: Record<string, boolean>;
  auditByDomain: Map<string, CompanyAuditReport>;
  onChangeOverviewGroup: (group: 'p1' | 'lean') => void;
  onChangePlanMode: (mode: PlanMode) => void;
  onChangeMonthlySpendK: (val: number) => void;
  onChangeOffsetPct: (pct: number) => void;
  onOpenDrawer: (order: number) => void;
  onGoToPipeline: () => void;
  onGoToAnalytics: () => void;
  onGoToDrafts: () => void;
}

export function OverviewTab({
  enrichedRows,
  filteredRows,
  overviewGroup,
  planMode,
  monthlySpendK,
  offsetPct,
  statusMap,
  linkCheckedMap,
  auditByDomain,
  onChangeOverviewGroup,
  onChangePlanMode,
  onChangeMonthlySpendK,
  onChangeOffsetPct,
  onOpenDrawer,
  onGoToPipeline,
  onGoToAnalytics,
  onGoToDrafts,
}: OverviewTabProps) {
  const groupRows =
    overviewGroup === 'p1'
      ? enrichedRows.filter((r) => r._tierOrder === 1)
      : enrichedRows.filter((r) => r._team <= 60 && r._salaryDisclosed).slice(0, 8);

  const salMinSum = groupRows.reduce((s, r) => s + (r._salaryMin || 0), 0);
  const salMaxSum = groupRows.reduce((s, r) => s + (r._salaryMax || 0), 0);
  const maxCap = Math.max(250, ...groupRows.map((r) => r._salaryMax || 0));

  const p1Rows = enrichedRows.filter((r) => r._tierOrder === 1);
  const startHereRows = [
    ...p1Rows,
    ...enrichedRows.filter((r) => r._tierOrder === 2).slice(0, 2),
  ];
  const filteredSet = new Set(filteredRows.map((f) => f._order));

  const { monthlyFee, annualFeeK } = getModeledPricing(planMode, monthlySpendK);
  const salRows = filteredRows.filter((r) => r._salaryDisclosed && r._salaryMid !== null);
  const avgMid = salRows.length
    ? salRows.reduce((s, r) => s + (r._salaryMid || 0), 0) / salRows.length
    : 0;
  const avgDelta = salRows.length ? avgMid * (offsetPct / 100) - annualFeeK : 0;

  const activeList = enrichedRows.filter((r) => r._team < 200);
  const checkedCount = activeList.filter((r) => Boolean(linkCheckedMap[String(r._origRank)])).length;
  const approvedCount = activeList.filter((r) => getRowStatus(r, statusMap) === 'Approved by Adside').length;
  const pct = activeList.length ? Math.round((checkedCount / activeList.length) * 100) : 0;

  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-12">
        <section className="bento-card span-5" style={{ padding: '18px 20px', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <div className="muted">Disclosed Compensation Pool</div>
              <div className="tabular" style={{ fontSize: 26, fontWeight: 650, letterSpacing: '-0.02em', marginTop: 2 }}>
                {groupRows.length ? `${formatMoneyK(salMinSum)}–${formatMoneyK(salMaxSum)}` : '—'}
              </div>
              <div className="muted tabular" style={{ marginTop: 2 }}>
                {groupRows.length} roles · Avg{' '}
                {formatMoneyK(salMinSum / Math.max(1, groupRows.length))}–
                {formatMoneyK(salMaxSum / Math.max(1, groupRows.length))}/yr
              </div>
            </div>
            <div className="seg-toggle">
              <button
                type="button"
                onClick={() => onChangeOverviewGroup('p1')}
                className={`seg-btn ${overviewGroup === 'p1' ? 'active' : ''}`}
                style={{ padding: '4px 10px' }}
              >
                Check First ({p1Rows.length})
              </button>
              <button
                type="button"
                onClick={() => onChangeOverviewGroup('lean')}
                className={`seg-btn ${overviewGroup === 'lean' ? 'active' : ''}`}
                style={{ padding: '4px 10px' }}
              >
                Lean ≤60
              </button>
            </div>
          </div>

          <div className="pool-list">
            {groupRows.map((r) => {
              const barPct = Math.max(12, Math.round(((r._salaryMax || 0) / maxCap) * 100));
              const color = r._startFirst ? '#f95a37' : getTierColor(r._tierOrder);
              return (
                <button
                  key={r._order}
                  type="button"
                  onClick={() => onOpenDrawer(r._order)}
                  className="pool-row"
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: 'var(--text)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {r.company_name}
                    </span>
                    <span className="tabular" style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 }}>
                      {r._team}p
                    </span>
                  </span>
                  <span className="pool-track">
                    <span className="pool-fill" style={{ display: 'block', width: `${barPct}%`, background: color }} />
                  </span>
                  <span className="tabular" style={{ textAlign: 'right', fontSize: 12, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap' }}>
                    ${r._salaryMax}K
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bento-card span-7" style={{ padding: '18px 20px', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <h2 className="card-title">Start Here Queue</h2>
              <div className="muted">≤60 staff · Paid ads &amp; lean growth · Posted salary</div>
            </div>
            <button type="button" onClick={onGoToPipeline} className="pill-btn pill-btn-sm">
              Open Board →
            </button>
          </div>

          <div className="clean-list-2col">
            {startHereRows.map((r) => {
              const domKey = r.domain.trim().toLowerCase().replace(/^www\./, '');
              const hasAudit = auditByDomain.has(domKey);
              return (
                <button
                  key={r._order}
                  type="button"
                  onClick={() => onOpenDrawer(r._order)}
                  className="list-row"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <div className={`avatar ${r._startFirst ? 'avatar-ink' : ''}`}>{r._initials}</div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <strong style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.company_name}
                        </strong>
                        <span className="tabular" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {r._team}p
                        </span>
                        {hasAudit ? <span className="audit-badge">Audit</span> : null}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {r.hiring_role_or_adside_use_case}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div className="tabular" style={{ fontSize: 12, fontWeight: 600 }}>
                      {r.posted_salary.replace('/yr', '')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid-12">
        <section className="bento-card span-4" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <div className="muted">{enrichedRows.length}-Company Cohort Map</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
                <span className="hero-num tabular">{activeList.length}</span>
                <span className="muted">active · {enrichedRows.length - activeList.length} excluded</span>
              </div>
            </div>
            <span className="muted">Click dot</span>
          </div>

          <div className="dot-matrix">
            {enrichedRows.map((r) => {
              const dimmed = !filteredSet.has(r._order);
              return (
                <button
                  key={r._order}
                  type="button"
                  title={`#${r._order} ${r.company_name} (${r._team} ppl) · ${r.posted_salary}`}
                  onClick={() => onOpenDrawer(r._order)}
                  className="cohort-dot"
                  style={{
                    background: getTierColor(r._tierOrder),
                    opacity: dimmed ? 0.25 : 1,
                  }}
                />
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12, color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 999, background: 'var(--c-p1)' }} />
              Check First ({enrichedRows.filter((r) => r._tierOrder === 1).length})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 999, background: 'var(--c-p2)' }} />
              Lean ≤60 ({enrichedRows.filter((r) => r._tierOrder === 2).length})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 999, background: 'var(--c-p3)' }} />
              Mid-Size ({enrichedRows.filter((r) => r._tierOrder === 3).length})
            </span>
            {enrichedRows.some((r) => r._tierOrder === 4) ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: 'var(--c-ex)' }} />
                200+ ({enrichedRows.filter((r) => r._tierOrder === 4).length})
              </span>
            ) : null}
          </div>
        </section>

        <section className="bento-card span-4" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <div className="muted">Pricing Sensitivity</div>
              <div
                className="hero-num tabular"
                style={{
                  marginTop: 4,
                  color: avgDelta >= 0 ? 'var(--success)' : 'var(--warning)',
                }}
              >
                {salRows.length ? formatDeltaK(avgDelta) : '—'}
              </div>
              <div className="muted tabular" style={{ marginTop: 4 }}>
                Avg role offset vs ${monthlyFee.toLocaleString()}/mo ({formatMoneyK(annualFeeK)}/yr)
              </div>
            </div>
            <button type="button" onClick={onGoToAnalytics} className="pill-btn pill-btn-sm">
              Details
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Tier</span>
              <select
                value={planMode}
                onChange={(e) => onChangePlanMode(e.target.value as PlanMode)}
                className="select-pill"
                style={{ padding: '5px 12px', flex: 1, minWidth: 0, maxWidth: '100%' }}
              >
                <option value="managed">Managed (10% spend, $2.5K min)</option>
                <option value="agency_monthly">AI Agency ($990/mo)</option>
                <option value="agency_annual">AI Agency ($490/mo annual)</option>
              </select>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-muted)' }}>Monthly Ad Spend</span>
                <strong className="mono tabular">${monthlySpendK}K/mo</strong>
              </div>
              <input
                type="range"
                min={10}
                max={200}
                step={5}
                value={monthlySpendK}
                disabled={planMode !== 'managed'}
                onChange={(e) => onChangeMonthlySpendK(Number(e.target.value))}
                style={{
                  width: '100%',
                  accentColor: 'var(--ink)',
                  opacity: planMode === 'managed' ? 1 : 0.4,
                }}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Role Offset</span>
              <div className="seg-toggle">
                {[50, 75, 100].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onChangeOffsetPct(v)}
                    className={`seg-btn ${offsetPct === v ? 'active' : ''}`}
                  >
                    {v}%
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="bento-dark span-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <div style={{ fontSize: 12, opacity: 0.75 }}>Job Links Spot-Checked</div>
              <div className="hero-num tabular" style={{ marginTop: 4, fontSize: 40 }}>
                {pct}%
              </div>
            </div>
            <span
              className="tabular"
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                border: '1px solid rgba(255,255,255,0.28)',
              }}
            >
              {approvedCount} approved
            </span>
          </div>

          <div className="tick-strip">
            {activeList.map((r) => (
              <div
                key={r._order}
                title={r.company_name}
                className="tick"
                style={{
                  background: linkCheckedMap[String(r._origRank)]
                    ? 'var(--success)'
                    : 'rgba(255,255,255,0.22)',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span className="tabular" style={{ fontSize: 12, opacity: 0.8 }}>
              {checkedCount} of {activeList.length} active links verified
            </span>
            <button
              type="button"
              onClick={onGoToDrafts}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                border: 'none',
                background: '#ffffff',
                color: '#111318',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Review Drafts
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
