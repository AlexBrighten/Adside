'use client';

import React from 'react';
import Link from 'next/link';
import type { PresetId, TabId } from '@/types/adside';
import { ALEX_CALL_MAILTO } from '@/lib/contact';
import { AdsideSquircle } from './AdsideMark';
import { PitchModalTrigger } from './PitchModalTrigger';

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

const PAGE_TITLES: Record<TabId, { lead: string; accent: string; subtitle: string }> = {
  overview: {
    lead: 'Shortlist',
    accent: 'Overview',
    subtitle: 'Smaller paid-acquisition teams with posted salaries first (Harper, PointOne, Composio).',
  },
  pipeline: {
    lead: 'Pipeline &',
    accent: 'Accounts',
    subtitle: 'Organize prospects by priority tier or inspect a clean 5-column table.',
  },
  drafts: {
    lead: 'Draft',
    accent: 'Review',
    subtitle: 'Cleaned outreach drafts for Adside’s team—verify job links before using.',
  },
  analytics: {
    lead: 'Pricing &',
    accent: 'Signals',
    subtitle: 'Interactive 10%-of-spend fee modeling and salary vs. team-size breakdown.',
  },
  audits: {
    lead: 'Live',
    accent: 'AI Audits',
    subtitle: 'Adside agent workflow: site/GTM pixel forensics + LinkedIn, Google & Meta ad gap audits.',
  },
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
  const pageHead = PAGE_TITLES[activeTab] || PAGE_TITLES.overview;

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
          <div className="brand-mark brand-mark-plain">
            <AdsideSquircle size={38} />
          </div>
          <div>
            <div className="brand-title">
              <span>Adside Shortlist</span>
              <a
                href="https://www.adside.ai/"
                target="_blank"
                rel="noopener noreferrer"
                className="adside-site-pill"
              >
                adside.ai ↗
              </a>
              <span className="brand-sep" style={{ color: 'var(--border)' }} aria-hidden="true">·</span>
              <a
                href="https://alexjobbrighten.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="brand-portfolio-link"
              >
                by Alex Job Brighten ↗
              </a>
              <PitchModalTrigger variant="header" />
              <a
                href={ALEX_CALL_MAILTO}
                className="adside-site-pill"
                title="Email Alex to schedule a 15-min call"
              >
                Mail me (15m call) ↗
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
          <h1>
            {pageHead.lead}{' '}
            <span className="adside-sel">
              <span className="adside-sel-dot adside-sel-dot-tl" aria-hidden="true" />
              {pageHead.accent}
              <span className="adside-sel-dot adside-sel-dot-br" aria-hidden="true" />
            </span>
          </h1>
          <p>{pageHead.subtitle}</p>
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
