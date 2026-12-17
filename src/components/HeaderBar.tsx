'use client';

import React from 'react';
import Link from 'next/link';
import type { PresetId, TabId } from '@/types/adside';

interface HeaderBarProps {
  activeTab: TabId;
  activePreset: PresetId;
  totalCount: number;
  activeCount: number;
  p1Count: number;
  leanCount: number;
  largeCount: number;
  onSelectTab: (tab: TabId) => void;
  onSelectPreset: (preset: Exclude<PresetId, ''>) => void;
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
  totalCount,
  activeCount,
  p1Count,
  leanCount,
  largeCount,
  onSelectTab,
  onSelectPreset,
}: HeaderBarProps) {
  const [title, subtitle] = PAGE_TITLES[activeTab] || PAGE_TITLES.overview;

  const presets: Array<{ id: Exclude<PresetId, ''>; label: string }> = [
    { id: 'shortlist', label: `Active (${activeCount})` },
    { id: 'check_first', label: `Check First (${p1Count})` },
    { id: 'lean_salary', label: `Lean ≤60 (${leanCount})` },
    ...(largeCount > 0
      ? [
          { id: 'dropped_large' as const, label: `Excluded 200+ (${largeCount})` },
          { id: 'all_30' as const, label: `All (${totalCount})` },
        ]
      : []),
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
          <Link href="/companies" className="tab-btn">
            Companies
          </Link>
        </nav>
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
