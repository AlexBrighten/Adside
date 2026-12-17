'use client';

import React from 'react';
import Link from 'next/link';
import type {
  CompanyAuditReport,
  EnrichedProspect,
  PlanMode,
  TouchType,
} from '@/types/adside';
import { safeSlug } from '@/lib/audit-agent/utils';
import {
  REVIEW_STATUS_OPTIONS,
  SHORTLIST_SNAPSHOT_DATE,
  formatDeltaK,
  formatMoneyK,
  formatPostingSource,
  getModeledDeltaK,
  getModeledPricing,
  getRowStatus,
  getStatusClass,
  isRowLinkChecked,
} from '@/lib/shortlist';

interface ProspectDrawerProps {
  row: EnrichedProspect | null;
  prevRow: EnrichedProspect | null;
  nextRow: EnrichedProspect | null;
  drawerTouch: TouchType;
  planMode: PlanMode;
  monthlySpendK: number;
  offsetPct: number;
  statusMap: Record<string, string>;
  linkCheckedMap: Record<string, boolean>;
  notesMap: Record<string, string>;
  audit: CompanyAuditReport | null;
  isRunningAudit: boolean;
  onClose: () => void;
  onSelectOrder: (order: number) => void;
  onSelectTouch: (touch: TouchType) => void;
  onToggleLinkChecked: (origRank: number) => void;
  onSetStatus: (origRank: number, val: string) => void;
  onSetNotes: (origRank: number, text: string) => void;
  onCopyText: (text: string, label: string) => void;
  onOpenInDrafts: (order: number, touch: TouchType) => void;
  onOpenAudit: (domain: string) => void;
  onRunAuditForProspect: (url: string, company: string) => Promise<void>;
}

const TOUCHES: Array<[TouchType, string]> = [
  ['email1', 'Email 1'],
  ['email2', 'Email 2'],
  ['email3', 'Email 3'],
  ['dm', 'DM'],
];

export function ProspectDrawer({
  row,
  prevRow,
  nextRow,
  drawerTouch,
  planMode,
  monthlySpendK,
  offsetPct,
  statusMap,
  linkCheckedMap,
  notesMap,
  audit,
  isRunningAudit,
  onClose,
  onSelectOrder,
  onSelectTouch,
  onToggleLinkChecked,
  onSetStatus,
  onSetNotes,
  onCopyText,
  onOpenInDrafts,
  onOpenAudit,
  onRunAuditForProspect,
}: ProspectDrawerProps) {
  if (!row) return null;

  const status = getRowStatus(row, statusMap);
  const checked = isRowLinkChecked(row, linkCheckedMap);
  const srcInfo = formatPostingSource(row);
  const delta = getModeledDeltaK(row, planMode, monthlySpendK, offsetPct);
  const { annualFeeK } = getModeledPricing(planMode, monthlySpendK);
  const subjectText = row._cleanSubject;
  const bodyText =
    drawerTouch === 'email1'
      ? row._cleanE1
      : drawerTouch === 'email2'
        ? row._cleanE2
        : drawerTouch === 'email3'
          ? row._cleanE3
          : row._cleanDm;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer" aria-label={`${row.company_name} details`}>
        <div className="drawer-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <button
              type="button"
              onClick={onClose}
              className="pill-btn pill-btn-sm"
              style={{ flexShrink: 0 }}
              aria-label="Close drawer"
            >
              ✕
            </button>
            <h2 style={{ margin: 0, fontSize: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {row.company_name}
            </h2>
            <span className="muted tabular" style={{ flexShrink: 0 }}>
              {row._team} ppl
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
            <Link
              href={`/companies/${encodeURIComponent(safeSlug(row.company_name))}`}
              className="pill-btn pill-btn-sm"
            >
              Company Page ↗
            </Link>
            <button
              type="button"
              disabled={!prevRow}
              onClick={() => prevRow && onSelectOrder(prevRow._order)}
              className="pill-btn pill-btn-sm"
              aria-label="Previous prospect"
            >
              ←
            </button>
            <button
              type="button"
              disabled={!nextRow}
              onClick={() => nextRow && onSelectOrder(nextRow._order)}
              className="pill-btn pill-btn-sm"
              aria-label="Next prospect"
            >
              →
            </button>
          </div>
        </div>

        <div className="drawer-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <div style={{ fontSize: 12 }}>
                <a
                  href={`https://${row.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontWeight: 600 }}
                >
                  {row.domain} ↗
                </a>
                <span style={{ color: 'var(--text-muted)' }}> · {row.stage_or_batch}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                <span className="pill-btn pill-btn-sm" style={{ cursor: 'default' }}>
                  {row._tier}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleLinkChecked(row._origRank)}
                  className="pill-btn pill-btn-sm"
                  style={{
                    borderColor: checked ? 'var(--success)' : 'var(--warning)',
                    color: checked ? 'var(--success)' : 'var(--warning)',
                  }}
                >
                  {checked ? '✓ Link Verified' : 'Verify Link'}
                </button>
              </div>
            </div>

            <select
              value={status}
              onChange={(e) => onSetStatus(row._origRank, e.target.value)}
              className={`status-pill ${getStatusClass(status)}`}
            >
              {REVIEW_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="two-col" style={{ fontSize: 12 }}>
            <div className="sub-box">
              <div className="muted">Role &amp; Evidence</div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{row.hiring_role_or_adside_use_case}</div>
              <div className="muted" style={{ marginTop: 2 }}>
                {row.evidence_link_audit || `${srcInfo.sourceLabel} · ${srcInfo.dateLabel}`}
              </div>
              <div className="muted" style={{ marginTop: 2 }}>
                Headcount: {row._team} staff (YC/LinkedIn est., {SHORTLIST_SNAPSHOT_DATE})
              </div>
              <a
                href={row.source_evidence_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-block', marginTop: 6 }}
              >
                Open {srcInfo.sourceLabel} Posting ↗
              </a>
            </div>
            <div className="sub-box">
              <div className="muted">Comp &amp; Pricing</div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{row.posted_salary}</div>
              {delta !== null ? (
                <div
                  className="tabular"
                  style={{
                    marginTop: 2,
                    fontWeight: 600,
                    color: delta >= 0 ? 'var(--success)' : 'var(--warning)',
                  }}
                >
                  {formatDeltaK(delta)} ({offsetPct}% vs {formatMoneyK(annualFeeK)}/yr)
                </div>
              ) : (
                <div className="muted tabular" style={{ marginTop: 2 }}>
                  Modeled fee: {formatMoneyK(annualFeeK)}/yr
                </div>
              )}
              <div className="muted clamp-2" style={{ marginTop: 4 }}>
                {row.pricing_scope_caveat || row.adside_offer_fit}
              </div>
            </div>
          </div>

          <div
            className="sub-box"
            style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 12 }}
          >
            <div>
              <div className="muted">Decision Maker</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{row.decision_maker_name}</div>
              <div className="muted">{row.decision_maker_role}</div>
            </div>
            {row.decision_maker_profile_url ? (
              <a
                href={row.decision_maker_profile_url}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn pill-btn-sm"
              >
                Open Profile ↗
              </a>
            ) : (
              <span className="pill-btn pill-btn-sm" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>
                Missing profile URL
              </span>
            )}
          </div>

          {audit ? (
            <div className="audit-drawer-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 13 }}>Live Agent Ad Audit</strong>
                  <span className="scope-badge">{audit.diagnosis?.archetype || 'Audited'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAudit(audit.domain)}
                  className="pill-btn pill-btn-sm pill-btn-ink"
                >
                  View Full Audit →
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span className="pill-btn pill-btn-sm" style={{ cursor: 'default' }}>
                  LinkedIn: <strong>{audit.linkedin?.verified_count ?? '—'}</strong>
                </span>
                <span className="pill-btn pill-btn-sm" style={{ cursor: 'default' }}>
                  Google:{' '}
                  <strong>
                    {audit.google?.verified_count ??
                      ((audit.site?.google_ads_aw_ids?.length || 0) > 0 ||
                      (audit.site?.pixels_detected || []).some((p) => p.includes('Google Ads'))
                        ? 'AW Tag'
                        : 'No Tag')}
                  </strong>
                </span>
                <span className="pill-btn pill-btn-sm" style={{ cursor: 'default' }}>
                  Meta:{' '}
                  <strong>
                    {audit.meta?.verified_count ??
                      ((audit.site?.pixels_detected || []).some((p) => p.includes('Meta Pixel'))
                        ? 'Pixel'
                        : 'No Pixel')}
                  </strong>
                </span>
                <span className="pill-btn pill-btn-sm" style={{ cursor: 'default' }}>
                  Pixels: <strong>{audit.site?.pixels_detected?.join(', ') || 'None'}</strong>
                </span>
              </div>
              <div style={{ color: 'var(--text)' }}>
                <strong>Missing / Gap:</strong> {audit.diagnosis?.missing_high_intent_channel || ''}
              </div>
            </div>
          ) : (
            <div className="sub-box" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <div>
                <strong>No Live Ad Audit Yet</strong>
                <div className="muted">Scan {row.domain} for GTM pixels &amp; LinkedIn/Google/Meta gaps.</div>
              </div>
              <button
                type="button"
                disabled={isRunningAudit}
                onClick={() => onRunAuditForProspect(`https://${row.domain}`, row.company_name)}
                className="pill-btn pill-btn-sm pill-btn-ink"
              >
                {isRunningAudit ? 'Auditing...' : 'Run Live Audit →'}
              </button>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 14 }}>Sample Drafts</h3>
              <button
                type="button"
                onClick={() => onOpenInDrafts(row._order, drawerTouch)}
                style={{ background: 'none', border: 'none', color: 'var(--link)', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}
              >
                Open in Drafts →
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
              {TOUCHES.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTouch(id)}
                  className={`pill-btn pill-btn-sm ${drawerTouch === id ? 'pill-btn-ink' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {drawerTouch !== 'dm' ? (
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
                  <strong>{subjectText}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => onCopyText(subjectText, 'Subject copied')}
                  className="pill-btn pill-btn-sm"
                  style={{ flexShrink: 0 }}
                >
                  Copy
                </button>
              </div>
            ) : null}

            <div className="copy-box">{bodyText}</div>
            <div>
              <button
                type="button"
                onClick={() => onCopyText(bodyText, 'Draft copied')}
                className="pill-btn pill-btn-ink"
              >
                Copy Draft
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }} htmlFor="drawer-notes">
              Notes
            </label>
            <textarea
              id="drawer-notes"
              rows={2}
              className="adside-textarea"
              value={notesMap[String(row._origRank)] || ''}
              onChange={(e) => onSetNotes(row._origRank, e.target.value)}
              placeholder="Add verification findings or edits..."
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
