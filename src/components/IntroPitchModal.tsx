'use client';

import React, { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import { ALEX_CALL_MAILTO, ALEX_EMAIL } from '@/lib/contact';
import { AdsideContourOverlay, AdsideSquircle } from './AdsideMark';
import { usePitchModal } from './PitchModalProvider';

const QUICK_REPLY_TEXT =
  "Hey Alex — saw the unprompted Adside site you built. Let's do a 15-min call to talk about the 90-day remote Growth Intern role.";

const GOOFY_CHIPS = [
  'Remote from India (US-hours friendly)',
  'Unprompted builds: dangerously many',
  'PDF resumes sent here: 0',
  'Hunger level: 110%',
  'Goal: 15m call -> 90d Remote Intern',
];

export function IntroPitchModal() {
  const { isOpen, closeModal } = usePitchModal();
  const [copiedReply, setCopiedReply] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  const handleCopyQuickReply = async () => {
    await copyToClipboard(QUICK_REPLY_TEXT);
    setCopiedReply(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedReply(false), 2400);
  };

  return (
    <div
      className="pitch-modal-backdrop no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <section
        className="pitch-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pitch-modal-title"
      >
        <div className="pitch-modal-head">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <AdsideSquircle size={28} />
            <span className="adside-sticker adside-sticker-sky">
              UNPROMPTED BUILD ALERT
            </span>
            <span className="muted tabular">Alex Job Brighten · CS &rsquo;26 · India (Remote)</span>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="pill-btn pill-btn-sm"
            aria-label="Close intro pop-up"
          >
            ✕
          </button>
        </div>

        <div className="pitch-modal-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 id="pitch-modal-title" className="pitch-modal-title">
              I built an entire outbound &amp; ad-audit app for you.{' '}
              <span className="adside-sel">
                <span className="adside-sel-dot adside-sel-dot-tl" aria-hidden="true" />
                Nobody asked me to.
                <span className="adside-sel-dot adside-sel-dot-br" aria-hidden="true" />
              </span>
            </h2>
            <p className="pitch-modal-lead">
              Instead of sliding a dusty PDF resume into your inbox and praying to the ATS gods, I
              blacked out on caffeine, studied Adside&rsquo;s ICP and pricing, and built you a
              working GTM command center—30 target startups (20 priority filtered),
              salary-vs-Adside math, 4-touch drafts, and a live ad-library + GTM pixel audit agent.
            </p>
          </div>

          <div className="bento-bordeaux pitch-ask-card">
            <AdsideContourOverlay opacity={0.14} />
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="adside-sticker adside-sticker-pink">THE ACTUAL AGENDA</span>
              <span style={{ fontSize: 12, opacity: 0.85 }}>
                100% transparent, 0% cold-email stealth
              </span>
            </div>

            <div className="pitch-ask-grid">
              <div className="pitch-ask-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="adside-sticker adside-sticker-pink">01</span>
                  <strong style={{ fontSize: 14, color: '#ffffff' }}>
                    15-Min Call · CEO + Head of Growth
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'rgba(255, 213, 243, 0.9)' }}>
                  Give me 15 minutes—no 40-slide deck. Roast my audits, tell me what&rsquo;s
                  actually bottlenecking Adside&rsquo;s growth pipeline, and see if I&rsquo;m worth
                  unleashing.
                </p>
              </div>

              <div className="pitch-ask-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="adside-sticker adside-sticker-pink">02</span>
                  <strong style={{ fontSize: 14, color: '#ffffff' }}>
                    90-Day Remote Growth Intern Role
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'rgba(255, 213, 243, 0.9)' }}>
                  Turn me loose remotely from India for 90 days (zero visa drama, happy to overlap
                  US hours). I&rsquo;ll ship outbound tooling, competitive ad intel, and weird
                  growth experiments faster than a normal applicant can say &ldquo;synergy.&rdquo;
                </p>
              </div>
            </div>
          </div>

          <div className="sub-box pitch-bio-box">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: 13 }}>
                Wait, who even is this guy? (Brief + slightly unhinged bio)
              </strong>
              <span className="scope-badge">Serial Unprompted Site Builder</span>
            </div>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--text)' }}>
              I&rsquo;m <strong>Alex Job Brighten</strong> (CS &rsquo;26), shipping remotely out
              of India. My primary character flaw is spotting a fast-moving startup, locking in for
              48 hours, and shipping an entire custom site for them before they even know I exist.
              I am <strong>dangerously hungry for opportunities</strong>, allergic to waiting around
              for &ldquo;entry-level&rdquo; job portals, and basically operate like a caffeinated
              golden retriever with Next.js, TypeScript, and a terrifying urge to prove ROI (yes,
              happily overlapping your timezone).
            </p>
            <div className="pitch-chips">
              {GOOFY_CHIPS.map((chip) => (
                <span key={chip} className="agent-trace-chip" style={{ fontSize: 11.5 }}>
                  <span className="agent-trace-dot ok" aria-hidden="true">✓</span>
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <div className="pitch-modal-foot">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <a
                href={ALEX_CALL_MAILTO}
                className="pitch-modal-cta"
              >
                <span>Mail me for a 15-min call</span>
                <span className="pitch-modal-cta-dot" aria-hidden="true">→</span>
              </a>

              <button
                type="button"
                onClick={closeModal}
                className="pill-btn pill-btn-ink"
              >
                Inspect the site →
              </button>

              <button
                type="button"
                onClick={handleCopyQuickReply}
                className="pill-btn"
                style={
                  copiedReply
                    ? { borderColor: 'var(--success)', color: 'var(--success)' }
                    : undefined
                }
              >
                {copiedReply
                  ? '✓ Copied! Paste in X / LinkedIn'
                  : 'Copy "Let\'s do 15 mins" reply'}
              </button>
            </div>

            <div className="adside-footer-links" style={{ fontSize: 12 }}>
              <a href={ALEX_CALL_MAILTO}>
                {ALEX_EMAIL} ↗
              </a>
              <a href="https://alexjobbrighten.vercel.app/" target="_blank" rel="noopener noreferrer">
                More unprompted builds ↗
              </a>
              <a href="https://x.com/alex_brighten" target="_blank" rel="noopener noreferrer">
                X (@alex_brighten) ↗
              </a>
              <a href="https://linkedin.com/in/alexjob3606" target="_blank" rel="noopener noreferrer">
                LinkedIn ↗
              </a>
              <a href="https://github.com/AlexBrighten" target="_blank" rel="noopener noreferrer">
                GitHub ↗
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
