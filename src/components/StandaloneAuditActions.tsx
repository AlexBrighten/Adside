'use client';

import React from 'react';
import Link from 'next/link';

interface StandaloneAuditActionsProps {
  slug: string;
}

export function StandaloneAuditActions({ slug }: StandaloneAuditActionsProps) {
  return (
    <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
      <Link href="/audits" className="pill-btn">
        ← All Portfolio Audits
      </Link>
      <Link href="/" className="pill-btn">
        Dashboard
      </Link>
      <a
        href="https://alexjobbrighten.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
        className="pill-btn"
      >
        Portfolio ↗
      </a>
      <a href={`/api/audits/${encodeURIComponent(slug)}/markdown`} className="pill-btn">
        Download .md
      </a>
      <button
        type="button"
        onClick={() => window.print()}
        className="pill-btn pill-btn-ink"
      >
        Print / Save PDF
      </button>
    </div>
  );
}
