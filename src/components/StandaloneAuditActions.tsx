'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { copyToClipboard } from '@/lib/clipboard';

interface StandaloneAuditActionsProps {
  slug: string;
}

export function StandaloneAuditActions({ slug }: StandaloneAuditActionsProps) {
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
    timerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  const encodedSlug = encodeURIComponent(slug);

  return (
    <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
      <Link href="/audits" className="pill-btn">
        ← All Portfolio Audits
      </Link>
      <Link href={`/companies/${encodedSlug}`} className="pill-btn">
        Full Company Page ↗
      </Link>
      <Link href="/" className="pill-btn">
        Dashboard
      </Link>
      <button
        type="button"
        onClick={copyShareUrl}
        className="pill-btn"
        style={copied ? { borderColor: 'var(--success)', color: 'var(--success)' } : undefined}
      >
        {copied ? '✓ Link Copied' : 'Copy Share Link'}
      </button>
      <a href={`/api/audits/${encodedSlug}/markdown`} className="pill-btn">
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
