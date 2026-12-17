'use client';

import React, { useMemo, useState } from 'react';
import type {
  CompanyAuditReport,
  EnrichedProspect,
  PipelineView,
  SortMode,
} from '@/types/adside';
import {
  REVIEW_STATUS_OPTIONS,
  getRowStatus,
  getStatusClass,
  getTierColor,
  normalizeDomainKey,
} from '@/lib/shortlist';

interface PipelineTabProps {
  enrichedRows: EnrichedProspect[];
  filteredRows: EnrichedProspect[];
  pipelineView: PipelineView;
  search: string;
  tier: string;
  paidRole: string;
  postedSal: string;
  statusFilter: string;
  techFilter: string;
  maxTeam: number;
  sort: SortMode;
  statusMap: Record<string, string>;
  linkCheckedMap: Record<string, boolean>;
  auditByDomain: Map<string, CompanyAuditReport>;
  onChangeView: (view: PipelineView) => void;
  onChangeSearch: (q: string) => void;
  onChangeTier: (tier: string) => void;
  onChangePaidRole: (val: string) => void;
  onChangePostedSal: (val: string) => void;
  onChangeStatusFilter: (val: string) => void;
  onChangeTechFilter: (val: string) => void;
  onChangeMaxTeam: (val: number) => void;
  onChangeSort: (sort: SortMode) => void;
  onResetShortlist: () => void;
  onOpenDrawer: (order: number) => void;
  onToggleLinkChecked: (origRank: number) => void;
  onSetStatus: (origRank: number, val: string) => void;
}

export function PipelineTab({
  enrichedRows,
  filteredRows,
  pipelineView,
  search,
  tier,
  paidRole,
  postedSal,
  statusFilter,
  techFilter,
  maxTeam,
  sort,
  statusMap,
  linkCheckedMap,
  auditByDomain,
  onChangeView,
  onChangeSearch,
  onChangeTier,
  onChangePaidRole,
  onChangePostedSal,
  onChangeStatusFilter,
  onChangeTechFilter,
  onChangeMaxTeam,
  onChangeSort,
  onResetShortlist,
  onOpenDrawer,
  onToggleLinkChecked,
  onSetStatus,
}: PipelineTabProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const tierOptions = useMemo(
    () => Array.from(new Set(enrichedRows.map((r) => r._tier))),
    [enrichedRows]
  );

  const topTech = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of enrichedRows) {
      for (const t of r._techList) {
        counts[t] = (counts[t] || 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
  }, [enrichedRows]);

  const activeFilterCount = [
    tier !== 'all',
    paidRole !== 'all',
    postedSal !== 'all',
    statusFilter !== 'all',
    techFilter !== 'all',
    maxTeam !== 199,
  ].filter(Boolean).length;

  const activeCount = enrichedRows.filter((r) => r._team < 200).length;

  const columns = useMemo(() => {
    const cols = [
      { tierOrder: 1, title: 'CHECK FIRST', sub: '≤60 staff · Paid Ads + Salary', accent: 'var(--c-p1)' },
      { tierOrder: 2, title: 'LEAN GROWTH', sub: '≤60 staff · Posted Salary', accent: 'var(--c-p2)' },
      { tierOrder: 3, title: 'MID-SIZE / SIGNALS', sub: '65–160 staff or no salary', accent: 'var(--c-p3)' },
    ];
    if (filteredRows.some((r) => r._tierOrder === 4)) {
      cols.push({ tierOrder: 4, title: 'EXCLUDED (200+)', sub: 'Large teams (350–500 ppl)', accent: 'var(--danger)' });
    }
    return cols;
  }, [filteredRows]);

  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="toolbar-card">
        <div className="toolbar-row">
          <div className="toolbar-search-group">
            <input
              type="search"
              value={search}
              onChange={(e) => onChangeSearch(e.target.value)}
              className="search-pill"
              placeholder="Search company, role, decision maker, tech..."
            />
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="pill-btn"
            >
              <span>{activeFilterCount ? `Filters (${activeFilterCount})` : 'Filters'}</span>
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <select
              value={sort}
              onChange={(e) => onChangeSort(e.target.value as SortMode)}
              className="select-pill"
            >
              <option value="priority-asc">Order: Check First</option>
              <option value="team-asc">Team: Smallest</option>
              <option value="salary-desc">Salary: Highest</option>
              <option value="net-desc">Net Delta: Highest</option>
              <option value="name-asc">Name: A–Z</option>
            </select>
            <div className="seg-toggle">
              <button
                type="button"
                onClick={() => onChangeView('board')}
                className={`seg-btn ${pipelineView === 'board' ? 'active' : ''}`}
              >
                Board
              </button>
              <button
                type="button"
                onClick={() => onChangeView('table')}
                className={`seg-btn ${pipelineView === 'table' ? 'active' : ''}`}
              >
                Table
              </button>
            </div>
          </div>
        </div>

        {filtersOpen ? (
          <div className="filter-popover">
            <div className="filter-grid">
              <div>
                <label style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 4 }} htmlFor="filter-tier">
                  Priority Tier
                </label>
                <select
                  id="filter-tier"
                  value={tier}
                  onChange={(e) => onChangeTier(e.target.value)}
                  className="select-pill"
                  style={{ width: '100%', borderRadius: 12 }}
                >
                  <option value="all">All Tiers</option>
                  {tierOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 4 }} htmlFor="filter-paid-role">
                  Paid Ads Role
                </label>
                <select
                  id="filter-paid-role"
                  value={paidRole}
                  onChange={(e) => onChangePaidRole(e.target.value)}
                  className="select-pill"
                  style={{ width: '100%', borderRadius: 12 }}
                >
                  <option value="all">All Roles</option>
                  <option value="yes">Paid Ads / Acq Only</option>
                  <option value="no">Broad Growth / Non-Hiring</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 4 }} htmlFor="filter-posted-sal">
                  Posted Salary
                </label>
                <select
                  id="filter-posted-sal"
                  value={postedSal}
                  onChange={(e) => onChangePostedSal(e.target.value)}
                  className="select-pill"
                  style={{ width: '100%', borderRadius: 12 }}
                >
                  <option value="all">All</option>
                  <option value="yes">Posted Salary Only</option>
                  <option value="no">Undisclosed / Ad Signal</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 4 }} htmlFor="filter-status">
                  Review Status
                </label>
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(e) => onChangeStatusFilter(e.target.value)}
                  className="select-pill"
                  style={{ width: '100%', borderRadius: 12 }}
                >
                  <option value="all">All Statuses</option>
                  {REVIEW_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Max Team Size</span>
                  <strong className="mono tabular">
                    {maxTeam >= 500 ? 'All (≤ 500)' : `≤ ${maxTeam} ppl`}
                  </strong>
                </div>
                <input
                  type="range"
                  min={15}
                  max={500}
                  step={5}
                  value={maxTeam}
                  onChange={(e) => onChangeMaxTeam(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--ink)', marginTop: 6 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 4 }}>Tech:</span>
                {topTech.map(([name, cnt]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onChangeTechFilter(techFilter === name ? 'all' : name)}
                    className={`pill-btn pill-btn-sm ${techFilter === name ? 'pill-btn-ink' : ''}`}
                  >
                    {name} ({cnt})
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onResetShortlist}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--link)',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Reset Shortlist ({activeCount})
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section>
        {filteredRows.length === 0 ? (
          <div className="bento-card" style={{ textAlign: 'center', padding: 42 }}>
            <div style={{ fontWeight: 600 }}>No companies match your current filters</div>
            <div className="muted">Reset to the active shortlist or widen your max team size slider.</div>
            <div>
              <button type="button" onClick={onResetShortlist} className="pill-btn pill-btn-ink">
                Reset Shortlist ({activeCount})
              </button>
            </div>
          </div>
        ) : pipelineView === 'board' ? (
          <div className={`kanban-grid ${columns.length === 4 ? 'cols-4' : ''}`}>
            {columns.map((col) => {
              const items = filteredRows.filter((r) => r._tierOrder === col.tierOrder);
              return (
                <div key={col.tierOrder} className="kanban-col">
                  <div style={{ padding: '0 4px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.03em' }}>
                      {col.title}{' '}
                      <span style={{ fontWeight: 400, color: 'var(--text-muted)' }} className="tabular">
                        ({items.length})
                      </span>
                    </div>
                    <div className="muted">{col.sub}</div>
                  </div>

                  {items.length > 0 ? (
                    items.map((r) => {
                      const status = getRowStatus(r, statusMap);
                      const checked = Boolean(linkCheckedMap[String(r._origRank)]);
                      const hasAudit = auditByDomain.has(normalizeDomainKey(r.domain));
                      const shortSalary = r._salaryDisclosed
                        ? r.posted_salary.replace('/yr', '')
                        : /^Active Paid Spend/i.test(r.posted_salary)
                          ? 'Active Spend'
                          : 'Undisclosed';
                      const extraSalaryNote =
                        !r._salaryDisclosed && r.posted_salary !== shortSalary ? r.posted_salary : '';
                      return (
                        <article
                          key={r._order}
                          onClick={() => onOpenDrawer(r._order)}
                          className="kanban-card"
                        >
                          <div className="kanban-strip" style={{ background: col.accent }} />
                          <div className="kanban-body">
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: '4px 10px',
                              }}
                            >
                              <div style={{ flex: '1 1 120px', minWidth: 0 }}>
                                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                                  <strong style={{ fontSize: 14, overflowWrap: 'anywhere' }}>
                                    {r.company_name}
                                  </strong>
                                  {r._startFirst ? (
                                    <span
                                      style={{
                                        padding: '1px 7px',
                                        borderRadius: 999,
                                        fontSize: 12,
                                        fontWeight: 500,
                                        border: '1px solid var(--success)',
                                        color: 'var(--success)',
                                      }}
                                    >
                                      First
                                    </span>
                                  ) : null}
                                  {hasAudit ? <span className="audit-badge">AI Audit</span> : null}
                                </div>
                                <div
                                  className="muted tabular"
                                  style={{
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {r._team} ppl · {r.domain}
                                </div>
                              </div>
                              <strong
                                className="tabular"
                                title={r.posted_salary}
                                style={{
                                  fontSize: 12,
                                  textAlign: 'right',
                                  flexShrink: 0,
                                  whiteSpace: 'nowrap',
                                  color: r._salaryDisclosed ? 'var(--text)' : 'var(--text-muted)',
                                }}
                              >
                                {shortSalary}
                              </strong>
                            </div>

                            {extraSalaryNote ? (
                              <div
                                className="muted"
                                style={{
                                  fontSize: 11,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                                title={extraSalaryNote}
                              >
                                {extraSalaryNote}
                              </div>
                            ) : null}

                            <div className="clamp-2" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {r.hiring_role_or_adside_use_case}
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 8,
                                paddingTop: 8,
                                borderTop: '1px solid var(--border-soft)',
                                fontSize: 12,
                              }}
                            >
                              <span
                                style={{
                                  color: 'var(--text-muted)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {r.decision_maker_name}
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                <span
                                  style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: 999,
                                    background: checked ? 'var(--success)' : 'var(--warning)',
                                  }}
                                />
                                <span className={`status-pill ${getStatusClass(status)}`}>
                                  {status.replace(' (Cleaned)', '').replace(' by Adside', '')}
                                </span>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  ) : (
                    <div className="muted" style={{ textAlign: 'center', padding: 24 }}>
                      No cards in column
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="table-card">
            <div className="table-wrap">
              <table className="adside-table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Role &amp; Signal</th>
                    <th>Posted Salary</th>
                    <th>Decision Maker</th>
                    <th style={{ width: 175 }}>Review Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((r) => {
                    const status = getRowStatus(r, statusMap);
                    const checked = Boolean(linkCheckedMap[String(r._origRank)]);
                    const hasAudit = auditByDomain.has(normalizeDomainKey(r.domain));
                    return (
                      <tr key={r._order} onClick={() => onOpenDrawer(r._order)}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div className={`avatar ${r._startFirst ? 'avatar-ink' : ''}`}>
                              {r._initials}
                            </div>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 600, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                                <span>{r.company_name}</span>
                                {hasAudit ? <span className="audit-badge">AI Audit</span> : null}
                              </div>
                              <div className="muted tabular">
                                {r._team} ppl · {r.domain}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ maxWidth: 300 }}>
                          <div className="clamp-2" style={{ fontWeight: 500 }}>
                            {r.hiring_role_or_adside_use_case}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                            <span style={{ color: 'var(--text-muted)' }}>{r._triggerGroup}</span>
                            <a
                              href={r.source_evidence_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                            >
                              Job URL ↗
                            </a>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLinkChecked(r._origRank);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: 12,
                                color: checked ? 'var(--success)' : 'var(--warning)',
                              }}
                            >
                              {checked ? '✓ Checked' : 'Unverified'}
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="tabular" style={{ fontWeight: 600 }}>
                            {r.posted_salary}
                          </div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4, color: 'var(--text-muted)' }}>
                            <span style={{ width: 8, height: 8, borderRadius: 999, background: getTierColor(r._tierOrder) }} />
                            <span>
                              {r._tierOrder === 1
                                ? 'Check First'
                                : r._tierOrder === 2
                                  ? 'Lean ≤60'
                                  : r._tierOrder === 3
                                    ? 'Mid-Size'
                                    : 'Excluded 200+'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{r.decision_maker_name}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{r.decision_maker_role}</div>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <select
                            value={status}
                            onChange={(e) => onSetStatus(r._origRank, e.target.value)}
                            className={`status-pill ${getStatusClass(status)}`}
                            style={{ width: '100%' }}
                          >
                            {REVIEW_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
