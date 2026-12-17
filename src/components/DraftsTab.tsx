'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { EnrichedProspect, TouchType } from '@/types/adside';
import { safeSlug } from '@/lib/audit-agent/utils';
import {
  REVIEW_STATUS_OPTIONS,
  SHORTLIST_SNAPSHOT_DATE,
  formatPostingSource,
  getRowStatus,
  getStatusClass,
  isRowLinkChecked,
} from '@/lib/shortlist';

interface DraftsTabProps {
  enrichedRows: EnrichedProspect[];
  filteredRows: EnrichedProspect[];
  workbenchOrder: number;
  workbenchTouch: TouchType;
  mobileWorkbenchDetail: boolean;
  statusMap: Record<string, string>;
  linkCheckedMap: Record<string, boolean>;
  notesMap: Record<string, string>;
  onSelectOrder: (order: number) => void;
  onSelectTouch: (touch: TouchType) => void;
  onBackMobile: () => void;
  onToggleLinkChecked: (origRank: number) => void;
  onSetStatus: (origRank: number, val: string) => void;
  onSetNotes: (origRank: number, text: string) => void;
  onCopyText: (text: string, label: string) => void;
}

const TOUCHES: Array<[TouchType, string]> = [
  ['email1', 'Email 1'],
  ['email2', 'Email 2'],
  ['email3', 'Email 3'],
  ['dm', 'LinkedIn / X DM'],
];

export function DraftsTab({
  enrichedRows,
  filteredRows,
  workbenchOrder,
  workbenchTouch,
  mobileWorkbenchDetail,
  statusMap,
  linkCheckedMap,
  notesMap,
  onSelectOrder,
  onSelectTouch,
  onBackMobile,
  onToggleLinkChecked,
  onSetStatus,
  onSetNotes,
  onCopyText,
}: DraftsTabProps) {
  const [queueSearch, setQueueSearch] = useState('');

  const q = queueSearch.trim().toLowerCase();
  const baseQueue = filteredRows.length ? filteredRows : enrichedRows;
  const queue = baseQueue.filter((r) => !q || r._searchBlob.includes(q));
  const selected =
    queue.find((r) => r._order === workbenchOrder) ||
    enrichedRows.find((r) => r._order === workbenchOrder) ||
    queue[0] ||
    null;

  const selectedChecked = selected ? isRowLinkChecked(selected, linkCheckedMap) : false;
  const selectedSource = selected ? formatPostingSource(selected) : null;

  const currentIdx = selected ? queue.findIndex((item) => item._order === selected._order) : -1;
  const nextRow = currentIdx >= 0 && currentIdx + 1 < queue.length ? queue[currentIdx + 1] : null;

  const bodyText = selected
    ? workbenchTouch === 'email1'
      ? selected._cleanE1
      : workbenchTouch === 'email2'
        ? selected._cleanE2
        : workbenchTouch === 'email3'
          ? selected._cleanE3
          : selected._cleanDm
    : '';

  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section role="note" aria-label="Draft review disclaimer" className="draft-disclaimer">
        <span className="draft-disclaimer-badge">AI-Generated</span>
        <span>
          These outreach drafts are AI-generated and will be modified when a lead is verified for outreach.
        </span>
      </section>

      <div className="grid-12" style={{ alignItems: 'start' }}>
        <section
          className={`bento-card span-4 ${mobileWorkbenchDetail ? 'max-lg:hidden' : ''}`}
          style={{ padding: 0, gap: 0, overflow: 'hidden' }}
        >
          <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="card-title">Draft Queue</h2>
              <span className="muted tabular">{queue.length}</span>
            </div>
            <input
              type="search"
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              className="search-pill"
              style={{ padding: '7px 14px', fontSize: 12, flex: '0 0 auto' }}
              placeholder="Filter queue..."
            />
          </div>

          <div className="queue-list">
            {queue.length > 0 ? (
              queue.map((r) => {
                const status = getRowStatus(r, statusMap);
                const active = selected?._order === r._order;
                return (
                  <button
                    key={r._order}
                    type="button"
                    onClick={() => onSelectOrder(r._order)}
                    className={`wb-row ${active ? 'active' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <div className={`avatar ${r._startFirst ? 'avatar-ink' : ''}`}>{r._initials}</div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.company_name}
                        </div>
                        <div className="muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r._team}p · {r.decision_maker_name}
                        </div>
                      </div>
                    </div>
                    <span className={`status-pill ${getStatusClass(status)}`} style={{ flexShrink: 0 }}>
                      {status.replace(' (Cleaned)', '').replace(' by Adside', '')}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="muted" style={{ padding: 20 }}>
                No matching accounts.
              </div>
            )}
          </div>
        </section>

        <section
          className={`bento-card span-8 ${!mobileWorkbenchDetail ? 'max-lg:hidden' : ''}`}
          style={{ padding: 0, gap: 0, overflow: 'hidden' }}
        >
          {!selected ? (
            <div className="muted" style={{ padding: 28 }}>
              Select a company to view drafts.
            </div>
          ) : (
            <div>
              <div className="wb-pad" style={{ borderBottom: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <button
                      type="button"
                      onClick={onBackMobile}
                      className="pill-btn pill-btn-sm mobile-only"
                    >
                      ← Queue
                    </button>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ margin: 0, fontSize: 18 }}>
                        {selected.company_name}{' '}
                        <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>
                          ({selected._team} ppl · est. {SHORTLIST_SNAPSHOT_DATE})
                        </span>
                      </h3>
                      <div className="muted">
                        {selected.decision_maker_name} · {selected.decision_maker_role}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <Link
                      href={`/companies/${encodeURIComponent(safeSlug(selected.company_name))}`}
                      className="pill-btn pill-btn-sm"
                    >
                      Company Page ↗
                    </Link>
                    <select
                      value={getRowStatus(selected, statusMap)}
                      onChange={(e) => onSetStatus(selected._origRank, e.target.value)}
                      className={`status-pill ${getStatusClass(getRowStatus(selected, statusMap))}`}
                    >
                      {REVIEW_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!nextRow}
                      onClick={() => nextRow && onSelectOrder(nextRow._order)}
                      className="pill-btn pill-btn-sm pill-btn-ink"
                    >
                      Next →
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
                  <span className="pill-btn pill-btn-sm" style={{ cursor: 'default' }}>
                    {selected.posted_salary}
                  </span>
                  <a
                    href={selected.source_evidence_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pill-btn pill-btn-sm"
                  >
                    {selectedSource?.sourceLabel} ({selectedSource?.dateLabel}) ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => onToggleLinkChecked(selected._origRank)}
                    className="pill-btn pill-btn-sm"
                    style={{
                      borderColor: selectedChecked ? 'var(--success)' : 'var(--warning)',
                      color: selectedChecked ? 'var(--success)' : 'var(--warning)',
                    }}
                  >
                    {selectedChecked ? '✓ Link Verified' : 'Verify Link'}
                  </button>
                  {selected.decision_maker_profile_url ? (
                    <a
                      href={selected.decision_maker_profile_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pill-btn pill-btn-sm"
                    >
                      Profile ↗
                    </a>
                  ) : (
                    <span className="pill-btn pill-btn-sm" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>
                      Missing profile URL
                    </span>
                  )}
                </div>
              </div>

              <div className="wb-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {TOUCHES.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectTouch(id)}
                      className={`pill-btn pill-btn-sm ${workbenchTouch === id ? 'pill-btn-ink' : ''}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {workbenchTouch !== 'dm' ? (
                  <div
                    className="sub-box"
                    style={{
                      padding: '10px 14px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                      <span style={{ color: 'var(--text-muted)', marginRight: 6 }}>Subject:</span>
                      <strong>{selected._cleanSubject}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCopyText(selected._cleanSubject, 'Subject copied')}
                      className="pill-btn pill-btn-sm"
                      style={{ flexShrink: 0 }}
                    >
                      Copy
                    </button>
                  </div>
                ) : null}

                <div className="copy-box">{bodyText}</div>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => onCopyText(bodyText, 'Draft copied')}
                    className="pill-btn pill-btn-ink"
                  >
                    Copy Draft
                  </button>
                  <span className="muted tabular">{bodyText.length} chars · AI-generated draft · refined upon verification</span>
                </div>

                <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-soft)' }}>
                  <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }} htmlFor="wb-notes">
                    Notes
                  </label>
                  <textarea
                    id="wb-notes"
                    rows={2}
                    className="adside-textarea"
                    value={notesMap[String(selected._origRank)] || ''}
                    onChange={(e) => onSetNotes(selected._origRank, e.target.value)}
                    placeholder="Add verification findings or edits..."
                  />
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
