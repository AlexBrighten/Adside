'use client';

import React, { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';

interface CopyTextButtonProps {
  text: string;
  label?: string;
}

export function CopyTextButton({ text, label = 'Copy' }: CopyTextButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    await copyToClipboard(text);
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="pill-btn pill-btn-sm"
      style={copied ? { borderColor: 'var(--success)', color: 'var(--success)' } : undefined}
    >
      {copied ? '✓ Copied' : label}
    </button>
  );
}
