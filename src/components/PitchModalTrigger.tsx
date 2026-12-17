'use client';

import React from 'react';
import { usePitchModal } from './PitchModalProvider';

interface PitchModalTriggerProps {
  variant?: 'header' | 'footer';
}

export function PitchModalTrigger({ variant = 'header' }: PitchModalTriggerProps) {
  const { openModal } = usePitchModal();

  if (variant === 'footer') {
    return (
      <button
        type="button"
        onClick={openModal}
        className="pill-btn pill-btn-sm"
      >
        Why I built this (15m call?)
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={openModal}
      className="adside-sticker adside-sticker-pink"
      style={{
        cursor: 'pointer',
        textTransform: 'none',
        letterSpacing: '0.01em',
        fontSize: 11,
        fontWeight: 650,
        padding: '3px 9px',
      }}
      title="Open Alex's unprompted pitch (15-min call + 90-day Growth Intern)"
    >
      Why I built this
    </button>
  );
}
