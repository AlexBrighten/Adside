import React from 'react';
import type { AdCreativeSample, CompanyAuditReport, RecommendedTest } from '@/types/adside';
import { AdsideContourOverlay, AdsideFlagMark } from './AdsideMark';

interface TraceChip {
  key: string;
  label: string;
  tone: 'ok' | 'warn' | 'muted';
  icon: string;
}

/** Build truthful agent execution trace chips from real audit collector outputs. */
export function AdsideAgentTrace({ report }: { report: CompanyAuditReport }) {
  const s = report.site;
  const pixels = s.pixels_detected || [];
  const hasGadsTag =
    (s.google_ads_aw_ids?.length || 0) > 0 ||
    pixels.some((p) => p.includes('Google Ads'));
  const hasMetaPx = pixels.some((p) => p.includes('Meta Pixel'));

  const liCnt = report.linkedin?.verified_count;
  const gCnt = report.google?.verified_count;
  const mCnt = report.meta?.verified_count;

  const chips: TraceChip[] = [
    {
      key: 'site',
      label:
        s.status_code && s.status_code >= 200 && s.status_code < 400
          ? `Checked Site & GTM (${pixels.length} pixel${pixels.length === 1 ? '' : 's'})`
          : 'Checked Site & GTM',
      tone: s.status_code && s.status_code >= 200 && s.status_code < 400 ? 'ok' : 'warn',
      icon: s.status_code && s.status_code >= 200 && s.status_code < 400 ? '✓' : '!',
    },
    {
      key: 'linkedin',
      label:
        typeof liCnt === 'number'
          ? `LinkedIn Agent · ${liCnt} ads`
          : `LinkedIn Agent · ${report.linkedin?.status === 'none' || report.linkedin?.status === 'none_active' ? '0 ads' : 'checked'}`,
      tone: typeof liCnt === 'number' && liCnt > 0 ? 'ok' : 'muted',
      icon: typeof liCnt === 'number' && liCnt > 0 ? '✓' : '·',
    },
    {
      key: 'google',
      label:
        typeof gCnt === 'number'
          ? `Google Ads Agent · ${gCnt} ads`
          : hasGadsTag
            ? 'Google Ads Agent · AW tag'
            : 'Google Ads Agent · no tag',
      tone: (typeof gCnt === 'number' && gCnt > 0) || hasGadsTag ? 'ok' : 'muted',
      icon: (typeof gCnt === 'number' && gCnt > 0) || hasGadsTag ? '✓' : '·',
    },
    {
      key: 'meta',
      label:
        typeof mCnt === 'number'
          ? `Meta Agent · ${mCnt} ads`
          : hasMetaPx
            ? 'Meta Agent · pixel'
            : 'Meta Agent · no pixel',
      tone: (typeof mCnt === 'number' && mCnt > 0) || hasMetaPx ? 'ok' : 'muted',
      icon: (typeof mCnt === 'number' && mCnt > 0) || hasMetaPx ? '✓' : '·',
    },
  ];

  return (
    <div className="agent-trace-row" aria-label="Adside agent trace">
      {chips.map((chip) => (
        <span key={chip.key} className="agent-trace-chip">
          <span className={`agent-trace-dot ${chip.tone}`} aria-hidden="true">
            {chip.icon}
          </span>
          <span>{chip.label}</span>
        </span>
      ))}
    </div>
  );
}

/** Sampled ad creative card framed with Adside viewfinder corner brackets. */
export function AdsideCreativeSampleCard({
  sample,
  showAdId = false,
}: {
  sample: AdCreativeSample;
  showAdId?: boolean;
}) {
  return (
    <div className="sub-box adside-crop-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span className="adside-crop-tl" aria-hidden="true" />
      <span className="adside-crop-tr" aria-hidden="true" />
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <span>
          <strong>{sample.advertiser}</strong> ·{' '}
          <span className="muted">
            {sample.ad_format}
            {showAdId ? ` (#${sample.ad_id})` : ''}
          </span>
        </span>
        {sample.cta ? <span className="status-pill">{sample.cta}</span> : null}
      </div>
      {sample.headline ? (
        <div style={{ fontWeight: 600 }}>{sample.headline}</div>
      ) : showAdId ? (
        <div style={{ fontWeight: 600 }}>Sponsored Update</div>
      ) : null}
      <div className="muted">
        &ldquo;{sample.body_excerpt}&rdquo; ·{' '}
        <a href={sample.detail_url} target="_blank" rel="noopener noreferrer">
          Ad Detail ↗
        </a>
      </div>
    </div>
  );
}

/** Numbered 01 / 02 / 03 experiment cards inspired by adside.ai workspace suggestions. */
export function AdsideExperimentsSection({
  tests,
  headingLevel = 'h2',
  embedded = false,
}: {
  tests: RecommendedTest[];
  headingLevel?: 'h2' | 'h3';
  embedded?: boolean;
}) {
  const Heading = headingLevel;
  const content = (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Heading className="card-title" style={headingLevel === 'h3' ? { margin: 0 } : undefined}>
          Recommended 14-Day Adside Experiments
        </Heading>
        <span className="suggested-kicker tabular">SUGGESTED · {tests.length}</span>
      </div>
      <div className="audit-3col">
        {tests.map((t, idx) => (
          <div key={`${t.channel}-${idx}`} className="sub-box" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span className="step-num-badge">{String(idx + 1).padStart(2, '0')}</span>
              <span style={{ fontSize: 12, fontWeight: 650, color: 'var(--text)' }}>{t.channel}</span>
            </div>
            <div style={{ fontWeight: 600 }}>{t.hook}</div>
            <div className="muted">{t.angle}</div>
          </div>
        ))}
      </div>
    </>
  );

  if (embedded) {
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{content}</div>;
  }

  return (
    <section className="bento-card" style={{ gap: 14 }}>
      {content}
    </section>
  );
}

/** Signature Bordeaux (#390507) + Soft Pink (#FFD5F3) setup card from adside.ai pricing. */
export function AdsideSetupBordeauxCard({
  label = 'Suggested Adside Setup',
  plan,
  rationale,
}: {
  label?: string;
  plan: string;
  rationale: string;
}) {
  return (
    <section className="bento-bordeaux">
      <AdsideContourOverlay opacity={0.12} />
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <AdsideFlagMark size={16} />
          <span style={{ fontSize: 12, fontWeight: 600, color: '#ffd5f3' }}>{label}</span>
        </div>
        <span className="adside-sticker adside-sticker-pink">Self-Driving Ads</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <div style={{ fontSize: 19, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.015em' }}>
            {plan}
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255, 213, 243, 0.88)', marginTop: 5, lineHeight: 1.55 }}>
            {rationale}
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <div className="tabular" style={{ fontSize: 12, color: 'rgba(255, 213, 243, 0.82)' }}>
            AI Agency: $990/mo ($490 annual) · Managed: 10% spend ($2.5K/mo min)
          </div>
          <a
            href="https://www.adside.ai/pricing"
            target="_blank"
            rel="noopener noreferrer"
            className="adside-arrow-cta no-print"
          >
            <span>See Plans</span>
            <span className="adside-arrow-dot" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
