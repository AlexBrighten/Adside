'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { copyToClipboard } from '@/lib/clipboard';

interface CompanyActionsBarProps {
  slug: string;
  companyName: string;
  hasAudit: boolean;
}

export function CompanyActionsBar({
  slug,
  companyName,
  hasAudit,
}: CompanyActionsBarProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copyShareUrl = async () => {
    await copyToClipboard(window.location.href);
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${companyName} — Adside Company Dossier`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await copyShareUrl();
  };

  const encodedSlug = encodeURIComponent(slug);

  return (
    <div
      className="no-print"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Link href="/companies" className="pill-btn">
          ← All Companies
        </Link>
        <Link href="/" className="pill-btn">
          Dashboard
        </Link>
        {hasAudit ? (
          <Link href={`/audits/${encodedSlug}`} className="pill-btn">
            1-Page Audit ↗
          </Link>
        ) : null}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          onClick={copyShareUrl}
          className="pill-btn"
          style={copied ? { borderColor: 'var(--success)', color: 'var(--success)' } : undefined}
        >
          {copied ? '✓ Share Link Copied' : 'Copy Share Link'}
        </button>
        <button type="button" onClick={handleNativeShare} className="pill-btn">
          Share ↗
        </button>
        <a href={`/api/companies/${encodedSlug}/export?format=md`} className="pill-btn">
          Export .md
        </a>
        <a href={`/api/companies/${encodedSlug}/export?format=html`} className="pill-btn">
          Export .html
        </a>
        <a href={`/api/companies/${encodedSlug}/export?format=json`} className="pill-btn">
          Export .json
        </a>
        <button
          type="button"
          onClick={() => window.print()}
          className="pill-btn pill-btn-ink"
        >
          Print / Save PDF
        </button>
      </div>
    </div>
  );
}
