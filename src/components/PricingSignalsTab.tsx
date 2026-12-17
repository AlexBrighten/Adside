'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { EnrichedProspect, PlanMode } from '@/types/adside';
import {
  formatDeltaK,
  formatMoneyK,
  getModeledDeltaK,
  getModeledPricing,
  getTierColor,
} from '@/lib/shortlist';

interface PricingSignalsTabProps {
  filteredRows: EnrichedProspect[];
  planMode: PlanMode;
  monthlySpendK: number;
  offsetPct: number;
  onChangePlanMode: (mode: PlanMode) => void;
  onChangeMonthlySpendK: (val: number) => void;
  onChangeOffsetPct: (pct: number) => void;
  onOpenDrawer: (order: number) => void;
  onFilterByTech: (tech: string) => void;
}

const JITTER_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, -8],
  [8, 0],
  [0, 8],
  [-8, 0],
  [7, -7],
  [7, 7],
  [-7, 7],
  [-7, -7],
  [11, -5],
  [-11, 5],
  [0, -13],
  [13, 0],
];

export function PricingSignalsTab({
  filteredRows,
  planMode,
  monthlySpendK,
  offsetPct,
  onChangePlanMode,
  onChangeMonthlySpendK,
  onChangeOffsetPct,
  onOpenDrawer,
  onFilterByTech,
}: PricingSignalsTabProps) {
  const [isNarrow, setIsNarrow] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState<{
    row: EnrichedProspect;
    left: number;
    top: number;
  } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkWidth = () => setIsNarrow(window.innerWidth <= 640);
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  const { monthlyFee, annualFeeK, planLabel } = getModeledPricing(planMode, monthlySpendK);

  const salRows = useMemo(
    () => filteredRows.filter((r) => r._salaryDisclosed && r._salaryMid !== null),
    [filteredRows]
  );

  const scopeCallout = useMemo(() => {
    const deltas = salRows
      .map((r) => getModeledDeltaK(r, planMode, monthlySpendK, offsetPct))
      .filter((d): d is number => d !== null);

    if (!deltas.length) {
      return { kind: 'empty' as const, text: 'No disclosed-salary roles in current filter.' };
    }

    const posDeltas = deltas.filter((d) => d >= 0).sort((a, b) => a - b);
    const maxDelta = Math.max(...deltas);

    if (posDeltas.length > 0) {
      const n = posDeltas.length;
      const typLo = posDeltas[Math.floor(n * 0.5)];
      const typHi = posDeltas[Math.min(n - 1, Math.floor(n * 0.9))];
      const rangeStr =
        Math.round(typLo) === Math.round(typHi)
          ? formatDeltaK(typLo)
          : `${formatDeltaK(typLo).replace('/yr', '')}–${formatMoneyK(typHi)}/yr`;
      const framing =
        offsetPct < 100
          ? 'Models execution ops only (avoids claiming 100% strategic replacement).'
          : '100% upper-bound benchmark (strategic ownership still stays human).';
      return {
        kind: 'positive' as const,
        framing,
        summary: `${n}/${deltas.length} net-positive (${rangeStr}, peak ${formatDeltaK(maxDelta)})`,
      };
    }

    return {
      kind: 'negative' as const,
      prefix: `At $${monthlySpendK}K/mo spend and ${offsetPct}% scope:`,
      summary: `0/${deltas.length} roles net-positive (peak ${formatDeltaK(maxDelta)})`,
    };
  }, [salRows, planMode, monthlySpendK, offsetPct]);

  const scatterLayout = useMemo(() => {
    const W = isNarrow ? 340 : 640;
    const H = isNarrow ? 250 : 290;
    const padL = isNarrow ? 42 : 52;
    const padR = isNarrow ? 14 : 24;
    const padT = 20;
    const padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const minLog = Math.log10(5);
    const maxLog = Math.log10(600);
    const salMinAxis = 40;
    const salMaxAxis = 260;

    const xPos = (team: number) =>
      padL + ((Math.log10(Math.max(5, Math.min(600, team || 5))) - minLog) / (maxLog - minLog)) * plotW;
    const yPos = (sal: number) =>
      padT +
      plotH -
      ((Math.max(salMinAxis, Math.min(salMaxAxis, sal || salMinAxis)) - salMinAxis) /
        (salMaxAxis - salMinAxis)) *
        plotH;

    const placed: Array<{ cx: number; cy: number }> = [];
    const points = salRows.map((r) => {
      const baseRadius = r._startFirst ? 8 : 6;
      const rawX = xPos(r._team);
      const rawY = yPos(r._salaryMax || salMinAxis);
      let cx = rawX;
      let cy = rawY;
      for (const [dx, dy] of JITTER_OFFSETS) {
        const nx = Math.max(padL + baseRadius, Math.min(W - padR - baseRadius, rawX + dx));
        const ny = Math.max(padT + baseRadius, Math.min(padT + plotH - baseRadius, rawY + dy));
        if (!placed.some((p) => Math.hypot(nx - p.cx, ny - p.cy) < 15.5)) {
          cx = nx;
          cy = ny;
          break;
        }
      }
      placed.push({ cx, cy });
      return { row: r, cx, cy, baseRadius, color: getTierColor(r._tierOrder) };
    });

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotH,
      feeLineY: yPos(Math.min(salMaxAxis, annualFeeK)),
      zone60X: xPos(60),
      xPos,
      yPos,
      points,
    };
  }, [isNarrow, salRows, annualFeeK]);

  const topTech = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of filteredRows) {
      for (const t of r._techList) {
        counts[t] = (counts[t] || 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [filteredRows]);

  const maxTech = Math.max(1, ...topTech.map(([, c]) => c));
  const techColors = ['var(--c-p1)', 'var(--c-p2)', 'var(--c-p3)', 'var(--primary)'];

  const sortedSal = useMemo(
    () =>
      salRows
        .slice()
        .sort(
          (a, b) =>
            a._tierOrder - b._tierOrder ||
            (getModeledDeltaK(b, planMode, monthlySpendK, offsetPct) || 0) -
              (getModeledDeltaK(a, planMode, monthlySpendK, offsetPct) || 0)
        ),
    [salRows, planMode, monthlySpendK, offsetPct]
  );

  const maxScale = Math.max(260, annualFeeK, ...sortedSal.map((r) => r._salaryMax || 0));

  const handleShowTip = (row: EnrichedProspect, targetEl: SVGGElement) => {
    const stageEl = stageRef.current;
    const dotEl = targetEl.querySelector('.scatter-dot');
    if (!stageEl || !dotEl) return;
    const stageRect = stageEl.getBoundingClientRect();
    const dotRect = dotEl.getBoundingClientRect();
    const dotX = dotRect.left - stageRect.left + dotRect.width / 2;
    const dotY = dotRect.top - stageRect.top + dotRect.height / 2;
    const tipW = 236;
    const tipH = 104;
    const gap = 12;
    const left =
      dotX > stageRect.width * 0.56
        ? Math.max(8, dotX - tipW - gap)
        : Math.min(Math.max(8, stageRect.width - tipW - 8), dotX + gap);
    const top = Math.max(8, Math.min(Math.max(8, stageRect.height - tipH - 8), dotY - tipH / 2));
    setHoveredPoint({ row, left: Math.round(left), top: Math.round(top) });
  };

  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section className="bento-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <h2 className="card-title">Pricing &amp; Scope Sensitivity</h2>
            <div className="muted">
              Managed Service is 10% of monthly ad spend with a $2,500/mo floor; AI Agency is $990/mo ($490/mo annual).
            </div>
          </div>
          <div
            className="mono tabular"
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 12,
            }}
          >
            ${monthlyFee.toLocaleString()}/mo · {formatMoneyK(annualFeeK)}/yr
          </div>
        </div>

        <div className="grid-12" style={{ gap: 16, fontSize: 12, alignItems: 'stretch' }}>
          <div className="span-5 scope-panel">
            <div>
              <label style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }} htmlFor="an-plan-select">
                Adside Plan
              </label>
              <select
                id="an-plan-select"
                value={planMode}
                onChange={(e) => onChangePlanMode(e.target.value as PlanMode)}
                className="select-pill"
                style={{ width: '100%', borderRadius: 12, background: 'var(--surface)' }}
              >
                <option value="managed">Managed Service (10% spend, $2,500/mo min)</option>
                <option value="agency_monthly">AI Agency ($990/mo per brand)</option>
                <option value="agency_annual">AI Agency Annual ($490/mo per brand)</option>
              </select>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-muted)' }}>Assumed Monthly Ad Spend</span>
                <strong className="mono tabular">${monthlySpendK}K/mo</strong>
              </div>
              <input
                type="range"
                min={10}
                max={200}
                step={5}
                value={monthlySpendK}
                disabled={planMode !== 'managed'}
                onChange={(e) => onChangeMonthlySpendK(Number(e.target.value))}
                style={{
                  width: '100%',
                  accentColor: 'var(--primary)',
                  opacity: planMode === 'managed' ? 1 : 0.4,
                }}
              />
            </div>
          </div>

          <div className="span-7 scope-spotlight">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Role Scope Covered</span>
                <span className="scope-badge">Augment vs. Replace</span>
              </div>
              <strong className="mono tabular" style={{ fontSize: 16, color: 'var(--primary)' }}>
                {offsetPct}%
              </strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                type="range"
                min={25}
                max={100}
                step={25}
                value={offsetPct}
                onChange={(e) => onChangeOffsetPct(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--primary)' }}
              />
              <div className="scope-step-grid">
                {[25, 50, 75, 100].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => onChangeOffsetPct(step)}
                    className={`scope-step-btn tabular ${offsetPct === step ? 'active' : ''}`}
                  >
                    {step}%
                  </button>
                ))}
              </div>
            </div>

            <div className="scope-callout">
              {scopeCallout.kind === 'empty' ? (
                scopeCallout.text
              ) : scopeCallout.kind === 'positive' ? (
                <>
                  {scopeCallout.framing}{' '}
                  <strong className="tabular" style={{ color: 'var(--success)', fontWeight: 600 }}>
                    {scopeCallout.summary}
                  </strong>
                </>
              ) : (
                <>
                  {scopeCallout.prefix}{' '}
                  <strong className="tabular" style={{ color: 'var(--warning)', fontWeight: 600 }}>
                    {scopeCallout.summary}
                  </strong>
                  .
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid-12">
        <section className="bento-card span-7">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <h2 className="card-title">Posted Max Salary vs. Team Size</h2>
              <div className="muted">Shaded zone ≤60 staff · Hover any dot for details; click to inspect.</div>
            </div>
            <div className="legend-row">
              <span className="legend-item">
                <span className="legend-dot" style={{ background: 'var(--c-p1)' }} />
                Priority 1
              </span>
              <span className="legend-item">
                <span className="legend-dot" style={{ background: 'var(--c-p2)' }} />
                Priority 2
              </span>
              <span className="legend-item">
                <span className="legend-dot" style={{ background: 'var(--c-p3)' }} />
                Priority 3
              </span>
            </div>
          </div>

          <div ref={stageRef} style={{ position: 'relative', minWidth: 0, maxWidth: '100%' }}>
            <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
              {salRows.length > 0 ? (
                <svg
                  viewBox={`0 0 ${scatterLayout.W} ${scatterLayout.H}`}
                  style={{ width: '100%', display: 'block', height: 'auto', userSelect: 'none' }}
                >
                  <rect
                    x={scatterLayout.padL}
                    y={scatterLayout.padT}
                    width={scatterLayout.zone60X - scatterLayout.padL}
                    height={scatterLayout.plotH}
                    fill="var(--surface-2)"
                    rx={8}
                  />
                  <text
                    x={scatterLayout.zone60X - 6}
                    y={scatterLayout.padT + 14}
                    textAnchor="end"
                    fontSize={12}
                    fill="var(--text-muted)"
                  >
                    ≤60 staff
                  </text>
                  {[60, 100, 140, 180, 220, 260].map((y) => {
                    const py = scatterLayout.yPos(y);
                    return (
                      <g key={y}>
                        <line
                          x1={scatterLayout.padL}
                          y1={py}
                          x2={scatterLayout.W - scatterLayout.padR}
                          y2={py}
                          stroke="var(--border-soft)"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={scatterLayout.padL - 8}
                          y={py + 4}
                          textAnchor="end"
                          fontSize={12}
                          fill="var(--text-muted)"
                        >
                          ${y}K
                        </text>
                      </g>
                    );
                  })}
                  {[6, 15, 35, 60, 120, 250, 500].map((x) => (
                    <text
                      key={x}
                      x={scatterLayout.xPos(x)}
                      y={scatterLayout.H - scatterLayout.padB + 18}
                      textAnchor="middle"
                      fontSize={12}
                      fill="var(--text-muted)"
                    >
                      {x}
                    </text>
                  ))}
                  <line
                    x1={scatterLayout.padL}
                    y1={scatterLayout.feeLineY}
                    x2={scatterLayout.W - scatterLayout.padR}
                    y2={scatterLayout.feeLineY}
                    stroke="var(--warning)"
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                  />
                  <text
                    x={scatterLayout.W - scatterLayout.padR - 4}
                    y={scatterLayout.feeLineY - 6}
                    textAnchor="end"
                    fontSize={12}
                    fill="var(--warning)"
                  >
                    Fee {formatMoneyK(annualFeeK)}/yr
                  </text>
                  {scatterLayout.points.map(({ row, cx, cy, baseRadius, color }) => (
                    <g
                      key={row._order}
                      className="scatter-pt"
                      tabIndex={0}
                      role="button"
                      aria-label={`${row.company_name}, ${row._team} team, ${row.posted_salary}`}
                      onMouseEnter={(e) => handleShowTip(row, e.currentTarget)}
                      onFocus={(e) => handleShowTip(row, e.currentTarget)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      onBlur={() => setHoveredPoint(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenDrawer(row._order);
                        }
                      }}
                      onClick={() => onOpenDrawer(row._order)}
                    >
                      <circle cx={Number(cx.toFixed(1))} cy={Number(cy.toFixed(1))} r={13} fill="transparent" />
                      {row._startFirst ? (
                        <circle
                          cx={Number(cx.toFixed(1))}
                          cy={Number(cy.toFixed(1))}
                          r={11.5}
                          fill="none"
                          stroke={color}
                          strokeOpacity={0.35}
                          strokeWidth={1.5}
                          pointerEvents="none"
                        />
                      ) : null}
                      <circle
                        className="scatter-dot"
                        cx={Number(cx.toFixed(1))}
                        cy={Number(cy.toFixed(1))}
                        r={baseRadius}
                        fill={color}
                        fillOpacity={0.92}
                        stroke="var(--surface)"
                        strokeWidth={1.5}
                      />
                    </g>
                  ))}
                </svg>
              ) : (
                <p className="muted">No disclosed-salary roles in current filter.</p>
              )}
            </div>

            {hoveredPoint ? (
              <div
                role="tooltip"
                className="scatter-tooltip"
                style={{ left: hoveredPoint.left, top: hoveredPoint.top }}
              >
                {(() => {
                  const row = hoveredPoint.row;
                  const delta = getModeledDeltaK(row, planMode, monthlySpendK, offsetPct);
                  const badge = row._startFirst ? 'Check First' : `Priority ${row._tierOrder}`;
                  return (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {row.company_name}
                        </strong>
                        <span
                          style={{
                            flexShrink: 0,
                            padding: '1px 8px',
                            borderRadius: 999,
                            border: '1px solid var(--border)',
                            background: 'var(--surface-2)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {badge}
                        </span>
                      </div>
                      <div className="mono tabular muted">
                        {row._team} staff · {row.posted_salary}
                      </div>
                      <div className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {row.hiring_role_or_adside_use_case}
                      </div>
                      <div
                        style={{
                          marginTop: 2,
                          paddingTop: 5,
                          borderTop: '1px solid var(--border-soft)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <strong
                          className="tabular"
                          style={{ color: (delta ?? 0) >= 0 ? 'var(--success)' : 'var(--warning)' }}
                        >
                          {formatDeltaK(delta)} ({offsetPct}% scope)
                        </strong>
                        <span className="muted">Click</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : null}
          </div>
        </section>

        <section className="bento-card span-5">
          <div>
            <h2 className="card-title">Top Detected Tech Stack</h2>
            <div className="muted">Click any bar to filter Pipeline.</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {topTech.map(([name, cnt], idx) => (
              <button
                key={name}
                type="button"
                onClick={() => onFilterByTech(name)}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500 }}>{name}</span>
                  <span className="mono tabular muted">{cnt}</span>
                </div>
                <div style={{ width: '100%', height: 7, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      borderRadius: 999,
                      width: `${Math.round((cnt / maxTech) * 100)}%`,
                      background: techColors[idx % techColors.length],
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="bento-card">
        <div>
          <h2 className="card-title">Modeled Salary Offset vs. Adside Fee by Company</h2>
          <div className="muted">
            {offsetPct}% of posted midpoint salary vs. {planLabel} at ${monthlySpendK}K/mo ({formatMoneyK(annualFeeK)}/yr).
          </div>
        </div>
        <div style={{ overflowX: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {sortedSal.length > 0 ? (
            sortedSal.map((r) => {
              const offsetK = (r._salaryMid || 0) * (offsetPct / 100);
              const delta = offsetK - annualFeeK;
              return (
                <button
                  key={r._order}
                  type="button"
                  onClick={() => onOpenDrawer(r._order)}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: 9, borderRadius: 12, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, fontSize: 12, marginBottom: 5 }}>
                    <span style={{ fontWeight: 600 }}>
                      {r.company_name}{' '}
                      <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>
                        ({r._team}p · {r.posted_salary})
                      </span>
                    </span>
                    <strong className="tabular" style={{ color: delta >= 0 ? 'var(--success)' : 'var(--warning)' }}>
                      {formatDeltaK(delta)} net
                    </strong>
                  </div>
                  <div style={{ width: '100%', height: 7, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        borderRadius: 999,
                        width: `${Math.round((offsetK / maxScale) * 100)}%`,
                        background: 'var(--c-p2)',
                      }}
                    />
                  </div>
                </button>
              );
            })
          ) : (
            <p className="muted">No disclosed-salary roles in current filter.</p>
          )}
        </div>
      </section>
    </main>
  );
}
