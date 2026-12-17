'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { CompanyAuditReport, EnrichedProspect, PlanMode, TouchType } from '@/types/adside';
import { safeSlug } from '@/lib/audit-agent/utils';
import { AdsideContourOverlay } from './AdsideMark';
import {
  SHORTLIST_SNAPSHOT_DATE,
  formatDeltaK,
  formatMoneyK,
  formatPostingSource,
  getModeledPricing,
  getRowStatus,
  getTierColor,
  isRowLinkChecked,
  normalizeDomainKey,
} from '@/lib/shortlist';

interface OverviewTabProps {
  enrichedRows: EnrichedProspect[];
  filteredRows: EnrichedProspect[];
  planMode: PlanMode;
  monthlySpendK: number;
  offsetPct: number;
  statusMap: Record<string, string>;
  linkCheckedMap: Record<string, boolean>;
  auditByDomain: Map<string, CompanyAuditReport>;
  onChangePlanMode: (mode: PlanMode) => void;
  onChangeMonthlySpendK: (val: number) => void;
  onChangeOffsetPct: (pct: number) => void;
  onOpenDrawer: (order: number) => void;
  onCopyText: (text: string, label: string) => void;
}

const SAMPLE_TOUCHES: Array<[TouchType, string]> = [
  ['email1', 'Email 1'],
  ['email2', 'Email 2'],
  ['email3', 'Email 3'],
  ['dm', 'LinkedIn / X DM'],
];

export function OverviewTab({
  enrichedRows,
  filteredRows,
  planMode,
  monthlySpendK,
  offsetPct,
  statusMap,
  linkCheckedMap,
  auditByDomain,
  onChangePlanMode,
  onChangeMonthlySpendK,
  onChangeOffsetPct,
  onOpenDrawer,
  onCopyText,
}: OverviewTabProps) {
  const p1Rows = enrichedRows.filter((r) => r._tierOrder === 1);
  const groupRows = p1Rows.slice(0, 6);

  const salMinSum = groupRows.reduce((s, r) => s + (r._salaryMin || 0), 0);
  const salMaxSum = groupRows.reduce((s, r) => s + (r._salaryMax || 0), 0);
  const maxCap = Math.max(250, ...groupRows.map((r) => r._salaryMax || 0));

  const startHereRows = [
    ...p1Rows,
    ...enrichedRows.filter((r) => r._tierOrder === 2),
  ].slice(0, 8);
  const filteredSet = new Set(filteredRows.map((f) => f._order));

  const sampleCandidates = startHereRows.slice(0, 3);
  const [sampleOrder, setSampleOrder] = useState<number>(sampleCandidates[0]?._order || 1);
  const [sampleTouch, setSampleTouch] = useState<TouchType>('email1');
  const sampleRow =
    sampleCandidates.find((r) => r._order === sampleOrder) ||
    sampleCandidates[0] ||
    enrichedRows[0] ||
    null;
  const sampleSource = sampleRow ? formatPostingSource(sampleRow) : null;
  const sampleAudit = sampleRow
    ? auditByDomain.get(normalizeDomainKey(sampleRow.domain)) || null
    : null;
  const sampleBodyText = sampleRow
    ? sampleTouch === 'email1'
      ? sampleRow._cleanE1
      : sampleTouch === 'email2'
        ? sampleRow._cleanE2
        : sampleTouch === 'email3'
          ? sampleRow._cleanE3
          : sampleRow._cleanDm
    : '';

  const { monthlyFee, annualFeeK } = getModeledPricing(planMode, monthlySpendK);
  const salRows = filteredRows.filter((r) => r._salaryDisclosed && r._salaryMid !== null);
  const avgMid = salRows.length
    ? salRows.reduce((s, r) => s + (r._salaryMid || 0), 0) / salRows.length
    : 0;
  const avgDelta = salRows.length ? avgMid * (offsetPct / 100) - annualFeeK : 0;

  const activeList = enrichedRows.filter((r) => r._team < 200);
  const checkedCount = activeList.filter((r) => isRowLinkChecked(r, linkCheckedMap)).length;
  const readyCount = activeList.filter(
    (r) => isRowLinkChecked(r, linkCheckedMap) && Boolean(r.decision_maker_profile_url?.trim())
  ).length;
  const approvedCount = activeList.filter((r) => getRowStatus(r, statusMap) === 'Approved by Adside').length;
  const pct = activeList.length ? Math.round((checkedCount / activeList.length) * 100) : 0;

  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-12">
        <section className="bento-card span-5" style={{ padding: '18px 20px', gap: 12 }}>
          <div>
            <div className="muted">Disclosed Compensation Pool</div>
            <div className="tabular" style={{ fontSize: 26, fontWeight: 650, letterSpacing: '-0.02em', marginTop: 2 }}>
              {groupRows.length ? `${formatMoneyK(salMinSum)}–${formatMoneyK(salMaxSum)}` : '—'}
            </div>
            <div className="muted tabular" style={{ marginTop: 2 }}>
              {p1Rows.length > groupRows.length
                ? `Top ${groupRows.length} of ${p1Rows.length} roles`
                : `${groupRows.length} roles`}{' '}
              · Avg{' '}
              {formatMoneyK(salMinSum / Math.max(1, groupRows.length))}–
              {formatMoneyK(salMaxSum / Math.max(1, groupRows.length))}/yr
            </div>
          </div>

          <div className="pool-list">
            {groupRows.map((r) => {
              const barPct = Math.max(12, Math.round(((r._salaryMax || 0) / maxCap) * 100));
              const color = r._startFirst ? '#f95a37' : getTierColor(r._tierOrder);
              const src = formatPostingSource(r);
              return (
                <button
                  key={r._order}
                  type="button"
                  title={`${r.company_name}: ${r.posted_salary} (${src.sourceLabel}, ${src.dateLabel}) · ${r._team} staff (YC/LinkedIn est. ${SHORTLIST_SNAPSHOT_DATE})`}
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
                    <span className="tabular" style={{ fontSize: 11.5, color: 'var(--text-muted)', flexShrink: 0 }}>
                      {r._team}p · {src.sourceLabel}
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

          <div className="muted" style={{ borderTop: '1px solid var(--border-soft)', paddingTop: 10, fontSize: 11.5 }}>
            Salaries: dated Ashby &amp; YC Jobs listings · Headcount: YC / LinkedIn est. ({SHORTLIST_SNAPSHOT_DATE})
          </div>
        </section>

        <section className="bento-card span-7" style={{ padding: '18px 20px', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <h2 className="card-title">Start Here Queue</h2>
              <div className="muted">
                Top {startHereRows.length} · ≤60 staff (YC/LinkedIn est., {SHORTLIST_SNAPSHOT_DATE}) · Dated job-posting salaries
              </div>
            </div>
            <Link href="/pipeline" className="pill-btn pill-btn-sm">
              Open Board →
            </Link>
          </div>

          <div className="clean-list-2col">
            {startHereRows.map((r) => {
              const domKey = normalizeDomainKey(r.domain);
              const hasAudit = auditByDomain.has(domKey);
              const src = formatPostingSource(r);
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
                    <div className="tabular" style={{ fontSize: 11, color: src.verified ? 'var(--text-muted)' : 'var(--warning)' }}>
                      {src.sourceLabel} · {src.dateLabel}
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
              const src = formatPostingSource(r);
              return (
                <button
                  key={r._order}
                  type="button"
                  title={`#${r._order} ${r.company_name} (${r._team} ppl, YC/LinkedIn est. ${SHORTLIST_SNAPSHOT_DATE}) · ${r.posted_salary} (${src.sourceLabel}, ${src.dateLabel})`}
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
            <div className="muted" style={{ fontSize: 11.5 }}>
              Headcount &amp; hiring signals snapped {SHORTLIST_SNAPSHOT_DATE} (YC directory, Ashby, LinkedIn).
            </div>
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
            <Link href="/pricing" className="pill-btn pill-btn-sm">
              Details
            </Link>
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
            <div className="muted" style={{ fontSize: 11.5 }}>
              Benchmarked vs. dated Ashby &amp; YC salary bands (snapshot {SHORTLIST_SNAPSHOT_DATE}).
            </div>
          </div>
        </section>

        <section className="bento-dark span-4">
          <AdsideContourOverlay opacity={0.11} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <div style={{ fontSize: 12, opacity: 0.78 }}>Verified Job Links</div>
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
              {approvedCount > 0 ? `${approvedCount} approved` : `${readyCount} outreach-ready`}
            </span>
          </div>

          <div className="tick-strip">
            {activeList.map((r) => {
              const isChecked = isRowLinkChecked(r, linkCheckedMap);
              return (
                <div
                  key={r._order}
                  title={`${r.company_name} · ${isChecked ? 'Link verified' : 'Needs link check'}`}
                  className="tick"
                  style={{
                    background: isChecked
                      ? 'var(--success)'
                      : 'rgba(255,255,255,0.22)',
                  }}
                />
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span className="tabular" style={{ fontSize: 12, opacity: 0.8 }}>
              {checkedCount} of {activeList.length} active postings verified
            </span>
            <Link href="/drafts" className="adside-arrow-cta">
              <span>Review Drafts</span>
              <span className="adside-arrow-dot" aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </div>

      {sampleRow ? (
        <section className="bento-card" style={{ gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <span className="adside-sticker adside-sticker-sky">SAMPLE OUTREACH PROOF</span>
                <span className="muted">Live from Drafts Workbench · Click to swap top targets</span>
              </div>
              <h2 className="card-title" style={{ fontSize: 18, marginTop: 8 }}>
                Outreach Draft Preview — {sampleRow.company_name} ({sampleRow.decision_maker_name})
              </h2>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {sampleCandidates.map((c) => (
                <button
                  key={c._order}
                  type="button"
                  onClick={() => setSampleOrder(c._order)}
                  className={`pill-btn pill-btn-sm ${sampleRow._order === c._order ? 'pill-btn-ink' : ''}`}
                >
                  #{c._order} {c.company_name}
                </button>
              ))}
            </div>
          </div>

          <div
            className="sub-box"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 14px' }}>
              <span>
                <strong>To:</strong> {sampleRow.decision_maker_name} ({sampleRow.decision_maker_role})
              </span>
              <span>
                <strong>Team:</strong> {sampleRow._team} staff (YC/LinkedIn est., {SHORTLIST_SNAPSHOT_DATE})
              </span>
              <span>
                <strong>Role &amp; Comp:</strong> {sampleRow.hiring_role_or_adside_use_case} ·{' '}
                {sampleRow.posted_salary}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <a
                href={sampleRow.source_evidence_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontWeight: 600 }}
              >
                {sampleSource?.sourceLabel} ({sampleSource?.dateLabel}) ↗
              </a>
              {sampleAudit ? (
                <Link
                  href={`/audits/${encodeURIComponent(safeSlug(sampleRow.company_name))}`}
                  style={{ fontWeight: 600 }}
                >
                  1-Page AI Audit ↗
                </Link>
              ) : null}
              <Link
                href={`/companies/${encodeURIComponent(safeSlug(sampleRow.company_name))}`}
                style={{ fontWeight: 600 }}
              >
                Company Dossier ↗
              </Link>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {SAMPLE_TOUCHES.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSampleTouch(id)}
                  className={`pill-btn pill-btn-sm ${sampleTouch === id ? 'pill-btn-ink' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                onClick={() => onCopyText(sampleBodyText, `Copied ${sampleRow.company_name} draft`)}
                className="pill-btn pill-btn-sm"
              >
                Copy Draft
              </button>
              <button
                type="button"
                onClick={() => onOpenDrawer(sampleRow._order)}
                className="pill-btn pill-btn-sm"
              >
                Inspect Dossier
              </button>
              <Link
                href={`/drafts?order=${sampleRow._order}&touch=${sampleTouch}`}
                className="pill-btn pill-btn-sm pill-btn-ink"
              >
                Review All {activeList.length} Drafts →
              </Link>
            </div>
          </div>

          {sampleTouch !== 'dm' ? (
            <div
              className="sub-box"
              style={{
                padding: '10px 14px',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
              }}
            >
              <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                <span style={{ color: 'var(--text-muted)', marginRight: 6 }}>Subject:</span>
                <strong>{sampleRow._cleanSubject}</strong>
              </div>
              <button
                type="button"
                onClick={() => onCopyText(sampleRow._cleanSubject, 'Subject copied')}
                className="pill-btn pill-btn-sm"
                style={{ flexShrink: 0 }}
              >
                Copy Subject
              </button>
            </div>
          ) : null}

          <div className="copy-box">{sampleBodyText}</div>
        </section>
      ) : null}
    </main>
  );
}
