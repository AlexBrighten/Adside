'use client';

import React from 'react';
import Link from 'next/link';
import type { PresetId, TabId, ThemeMode } from '@/types/adside';

interface HeaderBarProps {
  activeTab: TabId;
  activePreset: PresetId;
  theme: ThemeMode;
  filteredCount: number;
  totalCount: number;
  activeCount: number;
  p1Count: number;
  leanCount: number;
  largeCount: number;
  isCustomData: boolean;
  onSelectTab: (tab: TabId) => void;
  onSelectPreset: (preset: Exclude<PresetId, ''>) => void;
  onToggleTheme: () => void;
  onImportCsv: (file: File) => void;
  onExportCsv: () => void;
  onResetCsv: () => void;
}

const TAB_ITEMS: Array<{ id: TabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'drafts', label: 'Drafts' },
  { id: 'analytics', label: 'Pricing & Signals' },
  { id: 'audits', label: 'AI Audits' },
];

const PAGE_TITLES: Record<TabId, [string, string]> = {
  overview: [
    'Shortlist Overview',
    'Smaller paid-acquisition teams with posted salaries first (Harper, PointOne, Composio).',
  ],
  pipeline: [
    'Pipeline & Accounts',
    'Organize prospects by priority tier or inspect a clean 5-column table.',
  ],
  drafts: [
    'Draft Review',
    'Cleaned outreach drafts for Adside’s team—verify job links before using.',
  ],
  analytics: [
    'Pricing & Signals',
    'Interactive 10%-of-spend fee modeling and salary vs. team-size breakdown.',
  ],
  audits: [
    'Live AI Audits',
    'Adside agent workflow: site/GTM pixel forensics + LinkedIn, Google & Meta ad gap audits.',
  ],
};

export function HeaderBar({
  activeTab,
  activePreset,
  theme,
  filteredCount,
  totalCount,
  activeCount,
  p1Count,
  leanCount,
  largeCount,
  isCustomData,
  onSelectTab,
  onSelectPreset,
  onToggleTheme,
  onImportCsv,
  onExportCsv,
  onResetCsv,
}: HeaderBarProps) {
  const [title, subtitle] = PAGE_TITLES[activeTab] || PAGE_TITLES.overview;

  const presets: Array<{ id: Exclude<PresetId, ''>; label: string }> = [
    { id: 'shortlist', label: `Active (${activeCount})` },
    { id: 'check_first', label: `Check First (${p1Count})` },
    { id: 'lean_salary', label: `Lean ≤60 (${leanCount})` },
    { id: 'dropped_large', label: `Excluded 200+ (${largeCount})` },
    { id: 'all_30', label: `All (${totalCount})` },
  ];

  return (
    <header style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="topbar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div>
            <div className="brand-title">
              <span>Adside Shortlist</span>
              <span style={{ color: 'var(--border)' }}>·</span>
              <a
                href="https://alexjobbrighten.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="brand-portfolio-link"
              >
                by Alex Job Brighten ↗
              </a>
            </div>
            <div className="brand-sub tabular">
              {filteredCount} shown · {largeCount} large (200+) excluded by default
            </div>
          </div>
        </div>

        <nav className="pill-nav" role="tablist" aria-label="Dashboard sections">
          {TAB_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeTab === item.id}
              onClick={() => onSelectTab(item.id)}
              className={`tab-btn ${activeTab === item.id ? 'active' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="actions">
          <button type="button" onClick={onToggleTheme} className="pill-btn">
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
          <Link href="/audits" className="pill-btn">
            Audit Hub
          </Link>
          <label className="pill-btn" style={{ cursor: 'pointer' }}>
            <span>Import CSV</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportCsv(file);
                e.currentTarget.value = '';
              }}
            />
          </label>
          <button type="button" onClick={onExportCsv} className="pill-btn pill-btn-ink">
            Export Shortlist
          </button>
          {isCustomData ? (
            <button type="button" onClick={onResetCsv} className="pill-btn">
              Reset
            </button>
          ) : null}
        </div>
      </div>

      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {activeTab !== 'overview' && activeTab !== 'audits' ? (
          <div className="preset-row">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPreset(p.id)}
                className={`pill-btn pill-btn-sm preset-btn ${
                  activePreset === p.id ? 'pill-btn-ink' : ''
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </header>
  );
}
